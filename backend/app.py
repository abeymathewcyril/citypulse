"""
Flask + SocketIO + SQLAlchemy backend for ESP32 Urban Sensor Dashboard

Endpoints consumed by AuthContext:
  POST /api/auth/login        { email, password }       → { token, user }
  POST /api/auth/signup       { email, password, name } → { token, user }
  GET  /api/auth/me            (Bearer token)             → { user }

Endpoints consumed by SensorContext:
  GET  /api/devices                                      → Device[]
  GET  /api/devices/<id>/reading                         → SensorData
  GET  /api/devices/<id>/history?hours=24                → SensorData[]
  GET  /api/alerts                                       → Alert[]
  POST /api/alerts/<id>/acknowledge                      → { ok }

WebSocket (Socket.IO) events emitted to clients:
  "sensor_update"     { deviceId, ...SensorData }
  "audio_detection"   { deviceId, detected, timestamp }
  "alert"             { ...Alert }
  "connection_status" { connected: bool }
"""

import socket
import threading
import struct
import time
import uuid
import json
import base64
from datetime import datetime, timedelta
from functools import wraps

from sqlalchemy import text

import numpy as np
import librosa

from flask import Flask, request, jsonify, render_template
from flask_socketio import SocketIO, emit
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_mail import Mail, Message

# ─────────────────────────────────────────────
# APP & DB SETUP
# ─────────────────────────────────────────────
app = Flask(__name__)
app.config["SECRET_KEY"] = "change-me-in-production"
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///urban_sensor.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

# SAFE PLACEHOLDERS - Credentials stripped for security
app.config['SECRET_KEY'] = 'YOUR_SECRET_KEY_HERE'
app.config['MAIL_SERVER'] = 'smtp.example.com'
app.config['MAIL_PORT'] = 465
app.config['MAIL_USERNAME'] = 'your-email@example.com'
app.config['MAIL_PASSWORD'] = 'YOUR_MAIL_PASSWORD_HERE'
app.config['MAIL_USE_TLS'] = False
app.config['MAIL_USE_SSL'] = True

mail = Mail(app)

CORS(app, resources={r"/api/*": {"origins": "*"}})
db = SQLAlchemy(app)
socketio = SocketIO(app, cors_allowed_origins="*", async_mode="threading")

# ─────────────────────────────────────────────
# ML MODEL
# ─────────────────────────────────────────────
try:
    from tensorflow.keras.models import load_model
    model = load_model("ubmodel.h5")
    MODEL_LOADED = True
    print("[ML] Model loaded successfully.")
except Exception as e:
    print(f"[WARN] Could not load model: {e}. Audio classification disabled.")
    model = None
    MODEL_LOADED = False

CLASSES = [
    "air_conditioner", "car_horn", "children_playing", "dog_bark",
    "drilling", "engine_idling", "gun_shot", "jackhammer",
    "siren", "street_music",
]
MODEL_SR           = 22050
DURATION           = 2
STREAM_SR          = 16000
CHUNK              = 256
SAMPLES_PER_WINDOW = STREAM_SR * DURATION
AUDIO_PACKET_SIZE  = CHUNK * 2   # 512 bytes
SENSOR_PACKET_SIZE = 16          # float pm25, float mq135, bool mq135d, float temp

DEVICE_ID = "esp32-node-01"

# ─────────────────────────────────────────────
# MODELS
# ─────────────────────────────────────────────
class User(db.Model):
    __tablename__ = "users"

    id             = db.Column(db.String(64),  primary_key=True,
                               default=lambda: f"user-{uuid.uuid4().hex[:8]}")
    email          = db.Column(db.String(255), unique=True, nullable=False)
    password_hash  = db.Column(db.String(255), nullable=False)   # plain for demo; use bcrypt in prod
    name           = db.Column(db.String(255), nullable=False)
    role           = db.Column(db.String(32),  nullable=False, default="operator")
    assigned_zones = db.Column(db.Text, default="[]")            # JSON list

    def to_dict(self):
        return {
            "id":            self.id,
            "email":         self.email,
            "name":          self.name,
            "role":          self.role,
            "assignedZones": json.loads(self.assigned_zones),
        }


class Device(db.Model):
    __tablename__ = "devices"

    id            = db.Column(db.String(64),  primary_key=True)
    name          = db.Column(db.String(255), nullable=False)
    location      = db.Column(db.String(255), default="")
    status        = db.Column(db.String(32),  default="online")
    last_seen     = db.Column(db.DateTime,    default=datetime.utcnow)
    type          = db.Column(db.String(64),  default="urban_sensor")
    assigned_zone = db.Column(db.String(64),  default="")

    readings = db.relationship("SensorReading", backref="device", lazy="dynamic",
                               cascade="all, delete-orphan")
    alerts   = db.relationship("Alert", backref="device", lazy="dynamic",
                               cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id":           self.id,
            "name":         self.name,
            "location":     self.location,
            "status":       self.status,
            "lastSeen":     self.last_seen.isoformat() if self.last_seen else None,
            "type":         self.type,
            "assignedZone": self.assigned_zone,
        }


class SensorReading(db.Model):
    __tablename__ = "sensor_readings"

    id               = db.Column(db.String(64), primary_key=True,
                                default=lambda: f"r-{uuid.uuid4().hex[:8]}")
    device_id        = db.Column(db.String(64), db.ForeignKey("devices.id"),
                                nullable=False, index=True)
    timestamp        = db.Column(db.DateTime,   default=datetime.utcnow, index=True)
    pm25             = db.Column(db.Float,      nullable=False)
    mq135_analog     = db.Column(db.Float,      nullable=False)
    mq135_digital    = db.Column(db.Boolean,    nullable=False)
    temperature      = db.Column(db.Float,      nullable=False)
    sound_detected   = db.Column(db.String(64), nullable=True)
    noise_db         = db.Column(db.Float,      nullable=True)
    audio_confidence = db.Column(db.Float,      nullable=True)

    def to_dict(self):
        return {
            "id":              self.id,
            "deviceId":        self.device_id,
            "timestamp":       self.timestamp.isoformat(),
            "pm25":            self.pm25,
            "mq135Analog":     self.mq135_analog,
            "mq135Digital":    self.mq135_digital,
            "temperature":     self.temperature,
            "soundDetected":   self.sound_detected,
            "noiseDb":         self.noise_db,
            "audioConfidence": self.audio_confidence,
        }


class Alert(db.Model):
    __tablename__ = "alerts"

    id           = db.Column(db.String(64), primary_key=True,
                              default=lambda: f"alert-{uuid.uuid4().hex[:8]}")
    device_id    = db.Column(db.String(64), db.ForeignKey("devices.id"),
                              nullable=False, index=True)
    type         = db.Column(db.String(64), nullable=False)
    severity     = db.Column(db.String(32), nullable=False)
    message      = db.Column(db.Text,       nullable=False)
    timestamp    = db.Column(db.DateTime,   default=datetime.utcnow, index=True)
    acknowledged = db.Column(db.Boolean,    default=False)

    def to_dict(self):
        return {
            "id":           self.id,
            "deviceId":     self.device_id,
            "type":         self.type,
            "severity":     self.severity,
            "message":      self.message,
            "timestamp":    self.timestamp.isoformat(),
            "acknowledged": self.acknowledged,
        }

# ─────────────────────────────────────────────
# DB INIT & SEED
# ─────────────────────────────────────────────
def init_db():
    db.create_all()

    if not User.query.filter_by(email="demo@example.com").first():
        db.session.add(User(
            id="user-005",
            email="demo@example.com",
            password_hash="demo123",
            name="Demo User",
            role="admin",
            assigned_zones=json.dumps(["zone-a"]),
        ))

    if not Device.query.get(DEVICE_ID):
        db.session.add(Device(
            id=DEVICE_ID,
            name="ESP32 Urban Node 01",
            location="Zone A – Street Level",
            status="online",
            last_seen=datetime.utcnow(),
            type="urban_sensor",
            assigned_zone="zone-a",
        ))

    db.session.commit()

    # Migrate: add new columns if they don't exist yet
    with db.engine.connect() as conn:
        for col, typ in [("noise_db", "REAL"), ("audio_confidence", "REAL")]:
            try:
                conn.execute(text(f"ALTER TABLE sensor_readings ADD COLUMN {col} {typ}"))
                conn.commit()
            except Exception:
                pass  # Column already exists

    print("[DB] Initialised and seeded.")

# ─────────────────────────────────────────────
# AUTH HELPERS
# ─────────────────────────────────────────────
def make_token(user_id: str) -> str:
    payload = json.dumps({"userId": user_id, "exp": time.time() + 86400})
    return base64.b64encode(payload.encode()).decode()

def user_from_token(token: str):
    try:
        payload = json.loads(base64.b64decode(token).decode())
        if payload["exp"] < time.time():
            return None
        return db.session.get(User, payload["userId"])
    except Exception:
        return None

def require_auth(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        auth  = request.headers.get("Authorization", "")
        token = auth.replace("Bearer ", "").strip()
        user  = user_from_token(token)
        if not user:
            return jsonify({"error": "Unauthorized"}), 401
        request.current_user = user
        return f(*args, **kwargs)
    return wrapper


@app.route('/sendalert', methods=['GET'])
def sendalert():
    try:
        msg = Message(
            'Alert | CityPulse',
            sender='CityPulse <your-email@example.com>',
            recipients=['amrithavs62005@gmail.com']
        )

        msg.html = render_template(
            'alert.html',
            message="Noise level exceeded safe threshold in your area.",
            action_url="http://citypulse.com/dashboard"
        )

        mail.send(msg)

        return jsonify({"message": "Alert sent successfully!"}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ─────────────────────────────────────────────
# AUTH ENDPOINTS
# ─────────────────────────────────────────────
@app.route("/api/auth/login", methods=["POST"])
def login():
    body     = request.get_json(force=True) or {}
    email    = body.get("email", "").lower().strip()
    password = body.get("password", "")

    user = User.query.filter_by(email=email).first()
    if not user or user.password_hash != password:
        return jsonify({"error": "Invalid credentials"}), 401

    return jsonify({"token": make_token(user.id), "user": user.to_dict()})


@app.route("/api/auth/signup", methods=["POST"])
def signup():
    body     = request.get_json(force=True) or {}
    email    = body.get("email", "").lower().strip()
    password = body.get("password", "")
    name     = body.get("name", "New User")

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email already registered"}), 409

    new_user = User(email=email, password_hash=password, name=name)
    db.session.add(new_user)
    db.session.commit()

    return jsonify({"token": make_token(new_user.id), "user": new_user.to_dict()}), 201


@app.route("/api/auth/me", methods=["GET"])
@require_auth
def me():
    return jsonify(request.current_user.to_dict())

# ─────────────────────────────────────────────
# DEVICE ENDPOINTS
# ─────────────────────────────────────────────
@app.route("/api/devices", methods=["GET"])
@require_auth
def get_devices():
    return jsonify([d.to_dict() for d in Device.query.all()])


@app.route("/api/devices/<device_id>/reading", methods=["GET"])
@require_auth
def get_reading(device_id):
    reading = (
        SensorReading.query
        .filter_by(device_id=device_id)
        .order_by(SensorReading.timestamp.desc())
        .first()
    )
    if not reading:
        return jsonify({"error": "No data yet"}), 404
    return jsonify(reading.to_dict())


@app.route("/api/devices/<device_id>/history", methods=["GET"])
@require_auth
def get_history(device_id):
    hours  = int(request.args.get("hours", 24))
    cutoff = datetime.utcnow() - timedelta(hours=hours)

    readings = (
        SensorReading.query
        .filter(
            SensorReading.device_id == device_id,
            SensorReading.timestamp >= cutoff,
        )
        .order_by(SensorReading.timestamp.asc())
        .all()
    )
    return jsonify([r.to_dict() for r in readings])

# ─────────────────────────────────────────────
# ALERT ENDPOINTS
# ─────────────────────────────────────────────
@app.route("/api/alerts", methods=["GET"])
@require_auth
def get_alerts():
    alerts = Alert.query.order_by(Alert.timestamp.desc()).limit(200).all()
    return jsonify([a.to_dict() for a in alerts])


@app.route("/api/alerts/<alert_id>/acknowledge", methods=["POST"])
@require_auth
def ack_alert(alert_id):
    alert = db.session.get(Alert, alert_id)
    if not alert:
        return jsonify({"error": "Alert not found"}), 404
    alert.acknowledged = True
    db.session.commit()
    return jsonify({"ok": True})

# ─────────────────────────────────────────────
# SENSOR DATA HELPERS
# ─────────────────────────────────────────────
def build_and_save_reading(pm25, mq135_analog, mq135_digital, temperature,
                           detection=None, noise_db=None, audio_confidence=None):
    """Persist a sensor reading, fire threshold alerts, return serialised dict."""
    now = datetime.utcnow()

    reading = SensorReading(
        device_id        = DEVICE_ID,
        timestamp        = now,
        pm25             = round(float(pm25), 2),
        mq135_analog     = round(float(mq135_analog), 2),
        mq135_digital    = bool(mq135_digital),
        temperature      = round(float(temperature), 2),
        sound_detected   = detection,
        noise_db         = round(float(noise_db), 1) if noise_db is not None else None,
        audio_confidence = round(float(audio_confidence), 3) if audio_confidence is not None else None,
    )
    db.session.add(reading)

    # Update device last_seen
    device = db.session.get(Device, DEVICE_ID)
    if device:
        device.last_seen = now
        device.status    = "online"

    # Threshold alerts
    new_alerts = []
    if pm25 > 35:
        new_alerts.append(Alert(
            device_id = DEVICE_ID,
            type      = "pm25",
            severity  = "high" if pm25 > 55 else "moderate",
            message   = f"PM2.5 elevated: {pm25:.1f} µg/m³",
            timestamp = now,
        ))
    if mq135_digital:
        new_alerts.append(Alert(
            device_id = DEVICE_ID,
            type      = "mq135",
            severity  = "high",
            message   = "MQ135 digital threshold exceeded – gas detected",
            timestamp = now,
        ))
    if detection in ("gun_shot", "siren"):
        new_alerts.append(Alert(
            device_id = DEVICE_ID,
            type      = "audio",
            severity  = "critical",
            message   = f"Critical sound detected: {detection}",
            timestamp = now,
        ))

    for a in new_alerts:
        db.session.add(a)

    db.session.commit()

    for a in new_alerts:
        socketio.emit("alert", a.to_dict())

    return reading.to_dict()


def extract_mfcc(audio):
    mfcc = librosa.feature.mfcc(y=audio, sr=MODEL_SR, n_mfcc=40)
    return np.mean(mfcc.T, axis=0)

# ─────────────────────────────────────────────
# UDP LISTENER THREAD
# ─────────────────────────────────────────────
audio_buffer         = np.array([], dtype=np.float32)
rolling_noise_db     = 40.0   # Running EMA estimate of dBSPL (calibration offset = 90)
last_audio_label     = None
last_audio_confidence = None

# Calibration offset: 90 dB maps RMS=1.0 → 90 dBSPL (adjust per hardware)
NOISE_CAL_OFFSET = 90.0

def udp_listener():
    global audio_buffer, rolling_noise_db, last_audio_label, last_audio_confidence

    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    sock.bind(("0.0.0.0", 5005))
    print("[UDP] Listening on :5005")
    socketio.emit("connection_status", {"connected": True})

    last_sensor: dict = {}

    while True:
        try:
            data, _ = sock.recvfrom(1024)
            pkt = len(data)

            # ── AUDIO PACKET ─────────────────────────────────────────────────
            if pkt == AUDIO_PACKET_SIZE:
                samples      = np.frombuffer(data, dtype=np.int16).astype(np.float32) / 32768.0
                audio_buffer = np.concatenate((audio_buffer, samples))

                # Update rolling noise estimate on every chunk
                chunk_rms = float(np.sqrt(np.mean(samples ** 2)))
                chunk_db  = 20.0 * np.log10(max(chunk_rms, 1e-10)) + NOISE_CAL_OFFSET
                rolling_noise_db = rolling_noise_db * 0.9 + chunk_db * 0.1

                if len(audio_buffer) >= SAMPLES_PER_WINDOW:
                    window       = audio_buffer[-SAMPLES_PER_WINDOW:]
                    audio_buffer = np.array([], dtype=np.float32)

                    # Noise dB from full 2-second window
                    win_rms    = float(np.sqrt(np.mean(window ** 2)))
                    window_db  = round(20.0 * np.log10(max(win_rms, 1e-10)) + NOISE_CAL_OFFSET, 1)

                    detected   = None
                    confidence = None
                    if MODEL_LOADED:
                        resampled = librosa.resample(window, orig_sr=STREAM_SR, target_sr=MODEL_SR)
                        feats     = extract_mfcc(resampled).reshape(1, -1)
                        pred      = model.predict(feats, verbose=0)
                        detected  = CLASSES[int(np.argmax(pred))]
                        confidence = float(np.max(pred))
                        last_audio_label      = detected
                        last_audio_confidence = confidence
                        print(f"[ML] Sound: {detected} ({confidence:.2f})  Noise: {window_db:.1f} dB")

                    socketio.emit("audio_detection", {
                        "deviceId":   DEVICE_ID,
                        "detected":   detected,
                        "confidence": confidence,
                        "noiseDb":    window_db,
                        "timestamp":  datetime.utcnow().isoformat(),
                    })

                    if last_sensor:
                        with app.app_context():
                            reading = build_and_save_reading(
                                last_sensor["pm25"],
                                last_sensor["mq135_analog"],
                                last_sensor["mq135_digital"],
                                last_sensor["temperature"],
                                detection=detected,
                                noise_db=window_db,
                                audio_confidence=confidence,
                            )
                        socketio.emit("sensor_update", reading)

            # ── SENSOR PACKET ────────────────────────────────────────────────
            elif pkt == SENSOR_PACKET_SIZE:
                pm25, mq135_analog, mq135_digital, temperature = struct.unpack("ff?f", data)

                last_sensor = {
                    "pm25":          pm25,
                    "mq135_analog":  mq135_analog,
                    "mq135_digital": mq135_digital,
                    "temperature":   temperature,
                }
                print(f"[SENSOR] PM2.5={pm25:.2f}µg/m³  Gas={mq135_analog:.2f}V "
                      f"({'ALERT' if mq135_digital else 'ok'})  "
                      f"Temp={temperature:.2f}°C  Noise≈{rolling_noise_db:.1f}dB")

                with app.app_context():
                    reading = build_and_save_reading(
                        pm25, mq135_analog, mq135_digital, temperature,
                        detection=last_audio_label,
                        noise_db=rolling_noise_db,
                        audio_confidence=last_audio_confidence,
                    )
                socketio.emit("sensor_update", reading)

            else:
                print(f"[UDP] Unknown packet size: {pkt}")

        except Exception as e:
            print(f"[UDP ERROR] {e}")
            time.sleep(1)

# ─────────────────────────────────────────────
# SOCKET.IO EVENTS
# ─────────────────────────────────────────────
@socketio.on("connect")
def on_connect():
    with app.app_context():
        latest = (
            SensorReading.query
            .filter_by(device_id=DEVICE_ID)
            .order_by(SensorReading.timestamp.desc())
            .first()
        )
        emit("connection_status", {"connected": True})
        if latest:
            emit("sensor_update", latest.to_dict())

# ─────────────────────────────────────────────
# ENTRYPOINT
# ─────────────────────────────────────────────
if __name__ == "__main__":
    with app.app_context():
        init_db()

    udp_thread = threading.Thread(target=udp_listener, daemon=True)
    udp_thread.start()

    socketio.run(app, host="0.0.0.0", port=5000, debug=False)