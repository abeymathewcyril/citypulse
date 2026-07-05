import { Device, SensorData, Alert, AudioLabel, User, ThresholdConfig } from '@/types/sensor';

export const mockDevices: Device[] = [
  {
    id: 'ESP32-001',
    name: 'Downtown Sensor A',
    location: 'Main Street & 5th Ave',
    assignedZone: 'zone-a',
    status: 'online',
    lastSeen: new Date().toISOString(),
    type: 'urban_sensor',
  },
  {
    id: 'ESP32-002',
    name: 'Industrial Park B',
    location: 'Factory District',
    assignedZone: 'zone-b',
    status: 'online',
    lastSeen: new Date().toISOString(),
    type: 'urban_sensor',
  },
];

const audioLabels: NonNullable<AudioLabel>[] = [
  'air_conditioner',
  'car_horn',
  'children_playing',
  'dog_bark',
  'engine_idling',
  'street_music',
];

export function generateSensorReading(deviceId: string): SensorData {
  const baseNoise = deviceId.includes('002') ? 60 : 45;
  const noiseVariation = Math.random() * 25 - 10;

  return {
    id:              `r-${Math.random().toString(36).slice(2, 8)}`,
    deviceId,
    timestamp:       new Date().toISOString(),
    pm25:            Math.round((15 + Math.random() * 40) * 10) / 10,
    mq135Analog:     Math.round((0.5 + Math.random() * 1.5) * 100) / 100,
    mq135Digital:    Math.random() < 0.05,
    temperature:     Math.round((18 + Math.random() * 12) * 10) / 10,
    soundDetected:   audioLabels[Math.floor(Math.random() * audioLabels.length)],
    noiseDb:         Math.round((baseNoise + noiseVariation) * 10) / 10,
    audioConfidence: Math.round((0.6 + Math.random() * 0.4) * 100) / 100,
  };
}

export function generateHistoricalData(deviceId: string, hours: number = 24): SensorData[] {
  const data: SensorData[] = [];
  const now = Date.now();

  for (let i = hours * 12; i >= 0; i--) {
    const timestamp = new Date(now - i * 5 * 60 * 1000);
    const reading = generateSensorReading(deviceId);
    reading.timestamp = timestamp.toISOString();

    const hour = timestamp.getHours();
    if (reading.noiseDb != null) {
      if (hour >= 7 && hour <= 9) {
        reading.noiseDb += 10;
        reading.pm25 += 15;
      } else if (hour >= 17 && hour <= 19) {
        reading.noiseDb += 12;
        reading.pm25 += 20;
      } else if (hour >= 23 || hour <= 5) {
        reading.noiseDb = Math.max(0, reading.noiseDb - 15);
        reading.pm25 = Math.max(0, reading.pm25 - 10);
      }
    }

    data.push(reading);
  }

  return data;
}

export const mockAlerts: Alert[] = [
  {
    id:           'alert-001',
    deviceId:     'ESP32-002',
    type:         'pm25',
    severity:     'high',
    message:      'PM2.5 elevated: 45.0 µg/m³',
    timestamp:    new Date(Date.now() - 300000).toISOString(),
    acknowledged: false,
  },
  {
    id:           'alert-002',
    deviceId:     'ESP32-002',
    type:         'mq135',
    severity:     'high',
    message:      'MQ135 digital threshold exceeded – gas detected',
    timestamp:    new Date(Date.now() - 900000).toISOString(),
    acknowledged: false,
  },
  {
    id:           'alert-003',
    deviceId:     'ESP32-001',
    type:         'audio',
    severity:     'critical',
    message:      'Critical sound detected: siren',
    timestamp:    new Date(Date.now() - 3600000).toISOString(),
    acknowledged: true,
  },
];

export const mockUsers: User[] = [
  {
    id:    'user-001',
    email: 'admin@CityPulse.com',
    name:  'Admin User',
    role:  'admin',
  },
  {
    id:             'user-002',
    email:          'operator@CityPulse.com',
    name:           'John Operator',
    role:           'operator',
    assignedZones:  ['zone-a', 'zone-c'],
  },
];

export const defaultThresholds: ThresholdConfig = {
  noiseDb:        80,
  pm25:           35,
  hornAfterHours: true,
  hornStartHour:  22,
  hornEndHour:    6,
};

export const zones = [
  'Zone A - Downtown',
  'Zone B - Industrial',
  'Zone C - Residential',
  'Zone D - Highway',
];
