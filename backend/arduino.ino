#include <DallasTemperature.h>
#include <OneWire.h>
#include <WiFi.h>
#include <WiFiUdp.h>

// ================= WIFI =================
const char *ssid = "VZ_Labs";
const char *password = "Notcloaked@2428";

const char *receiverIP = "192.168.29.151";
const int receiverPort = 5005;

WiFiUDP udp;

// ================= AUDIO =================
#define MIC_PIN 34
#define SAMPLE_RATE 16000
#define BUFFER_SIZE 256

int16_t pcmBuffer[BUFFER_SIZE];
unsigned long lastMicros = 0;
const unsigned long sampleInterval = 1000000 / SAMPLE_RATE;
float dc = 2048;

// ================= SENSORS =================
#define PM25_ANALOG_PIN 35
#define PM25_LED_PIN 2

// Sharp timing (microseconds)
const int samplingTime = 280;
const int deltaTime = 40;
const int sleepTime = 9680;

float pmVoc = 0.9; // You MUST calibrate this
#define MQ135_A_PIN 32
#define MQ135_D_PIN 33
#define ONE_WIRE_BUS 4

OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature tempSensor(&oneWire);

unsigned long lastSensorMillis = 0;
const unsigned long sensorInterval = 1000; // 1 second

// Structure to send sensor data
struct SensorPacket {
  float pm25;
  float mq135_analog;
  bool mq135_digital;
  float temperature;
};

void setup() {
  Serial.begin(115200);

  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);

  pinMode(MQ135_D_PIN, INPUT);

  pinMode(PM25_LED_PIN, OUTPUT);
  digitalWrite(PM25_LED_PIN, HIGH); // LED off initially

  tempSensor.begin();

  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
  }

  udp.begin(receiverPort);
}

void loop() {

  // ================= AUDIO STREAM =================
  static int index = 0;
  unsigned long now = micros();

  if (now - lastMicros >= sampleInterval) {
    lastMicros += sampleInterval;

    int sample = analogRead(MIC_PIN);

    dc = dc * 0.999 + sample * 0.001;
    int centered = sample - dc;

    pcmBuffer[index++] = centered << 4;

    if (index >= BUFFER_SIZE) {
      udp.beginPacket(receiverIP, receiverPort);
      udp.write((uint8_t *)pcmBuffer, sizeof(pcmBuffer));
      udp.endPacket();
      index = 0;
    }
  }

  // ================= SENSOR TRANSMISSION =================
  if (millis() - lastSensorMillis >= sensorInterval) {
    lastSensorMillis = millis();

    SensorPacket packet;

    // ===== PM2.5 Pulse Measurement =====
    digitalWrite(PM25_LED_PIN, LOW); // Turn on IR LED
    delayMicroseconds(samplingTime);

    int pmRaw = analogRead(PM25_ANALOG_PIN);

    delayMicroseconds(deltaTime);
    digitalWrite(PM25_LED_PIN, HIGH); // Turn off LED
    delayMicroseconds(sleepTime);

    // Convert ADC → voltage (ESP32 12-bit, 3.3V)
    float pmVoltage = (pmRaw / 4095.0) * 3.3;

    // Convert voltage → dust density
    float dustDensity = (pmVoltage - pmVoc) * 200.0;

    if (dustDensity < 0)
      dustDensity = 0;

    packet.pm25 = dustDensity;

    // MQ135
    int mqRaw = analogRead(MQ135_A_PIN);
    packet.mq135_analog = (mqRaw / 4095.0) * 3.3;
    packet.mq135_digital = digitalRead(MQ135_D_PIN);

    // Temperature
    tempSensor.requestTemperatures();
    packet.temperature = tempSensor.getTempCByIndex(0);

    // Send sensor packet
    udp.beginPacket(receiverIP, receiverPort);
    udp.write((uint8_t *)&packet, sizeof(packet));
    udp.endPacket();
  }
}