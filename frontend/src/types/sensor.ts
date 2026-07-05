// Matches the backend SensorReading.to_dict() shape exactly
export interface SensorData {
  id: string;
  deviceId: string;
  timestamp: string;
  pm25: number;
  mq135Analog: number;    // Gas sensor voltage 0–3.3 V
  mq135Digital: boolean;  // Gas threshold triggered
  temperature: number;    // °C
  soundDetected: string | null;  // ML class or null
  noiseDb: number | null;        // dBSPL estimate from microphone RMS
  audioConfidence: number | null; // 0.0–1.0
}

// The 10 ML classes the backend uses (matches CLASSES array in app.py)
export type AudioLabel =
  | 'air_conditioner'
  | 'car_horn'
  | 'children_playing'
  | 'dog_bark'
  | 'drilling'
  | 'engine_idling'
  | 'gun_shot'
  | 'jackhammer'
  | 'siren'
  | 'street_music'
  | null;

// Matches Device.to_dict() from backend
export interface Device {
  id: string;
  name: string;
  location: string;
  assignedZone: string;
  status: 'online' | 'offline';
  lastSeen: string;
  type: string;
}

// Matches Alert.to_dict() from backend
export interface Alert {
  id: string;
  deviceId: string;
  type: 'pm25' | 'mq135' | 'audio';
  severity: 'moderate' | 'high' | 'critical';
  message: string;
  timestamp: string;
  acknowledged: boolean;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'operator';
  assignedZones?: string[];
}

export interface ThresholdConfig {
  noiseDb: number;
  pm25: number;
  hornAfterHours: boolean;
  hornStartHour: number;
  hornEndHour: number;
}

export type SeverityLevel = 'safe' | 'moderate' | 'high' | 'critical';

export interface AQIBreakpoint {
  min: number;
  max: number;
  aqi_min: number;
  aqi_max: number;
}
