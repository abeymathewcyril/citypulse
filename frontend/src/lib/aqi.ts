import { SeverityLevel, AQIBreakpoint } from '@/types/sensor';

// PM2.5 breakpoints (µg/m³)
const pm25Breakpoints: AQIBreakpoint[] = [
  { min: 0, max: 12, aqi_min: 0, aqi_max: 50 },
  { min: 12.1, max: 35.4, aqi_min: 51, aqi_max: 100 },
  { min: 35.5, max: 55.4, aqi_min: 101, aqi_max: 150 },
  { min: 55.5, max: 150.4, aqi_min: 151, aqi_max: 200 },
  { min: 150.5, max: 250.4, aqi_min: 201, aqi_max: 300 },
  { min: 250.5, max: 500.4, aqi_min: 301, aqi_max: 500 },
];

function calculatePollutantAQI(concentration: number, breakpoints: AQIBreakpoint[]): number {
  for (const bp of breakpoints) {
    if (concentration >= bp.min && concentration <= bp.max) {
      return Math.round(
        ((bp.aqi_max - bp.aqi_min) / (bp.max - bp.min)) * (concentration - bp.min) + bp.aqi_min
      );
    }
  }
  return 500; // Hazardous
}

export function calculateAQI(pm25: number): number {
  return calculatePollutantAQI(pm25, pm25Breakpoints);
}

export function getAQICategory(aqi: number): { label: string; severity: SeverityLevel; description: string } {
  if (aqi <= 50) {
    return { label: 'Good', severity: 'safe', description: 'Air quality is satisfactory' };
  } else if (aqi <= 100) {
    return { label: 'Moderate', severity: 'moderate', description: 'Acceptable air quality' };
  } else if (aqi <= 150) {
    return { label: 'Unhealthy for Sensitive', severity: 'high', description: 'Sensitive groups may experience effects' };
  } else if (aqi <= 200) {
    return { label: 'Unhealthy', severity: 'critical', description: 'Everyone may experience health effects' };
  } else if (aqi <= 300) {
    return { label: 'Very Unhealthy', severity: 'critical', description: 'Health alert: serious effects' };
  }
  return { label: 'Hazardous', severity: 'critical', description: 'Emergency conditions' };
}

export function getNoiseSeverity(db: number): SeverityLevel {
  if (db < 55) return 'safe';
  if (db < 70) return 'moderate';
  if (db < 85) return 'high';
  return 'critical';
}

export function getGasVoltageSeverity(voltage: number): SeverityLevel {
  // MQ135 analog voltage 0–3.3V; higher voltage = more gas
  if (voltage < 1.0) return 'safe';
  if (voltage < 1.8) return 'moderate';
  if (voltage < 2.5) return 'high';
  return 'critical';
}

// Maps the 10 backend ML audio classes to display info
export function getAudioLabelDisplay(label: string | null): { name: string; icon: string; color: string } {
  const labels: Record<string, { name: string; icon: string; color: string }> = {
    air_conditioner:  { name: 'Air Conditioner', icon: '❄️',  color: 'noise-ambient' },
    car_horn:         { name: 'Car Horn',         icon: '📯',  color: 'noise-traffic' },
    children_playing: { name: 'Children Playing', icon: '🧒',  color: 'noise-human' },
    dog_bark:         { name: 'Dog Bark',         icon: '🐕',  color: 'noise-animal' },
    drilling:         { name: 'Drilling',         icon: '🔩',  color: 'noise-construction' },
    engine_idling:    { name: 'Engine Idling',    icon: '🚗',  color: 'noise-traffic' },
    gun_shot:         { name: 'Gun Shot',         icon: '🔫',  color: 'noise-siren' },
    jackhammer:       { name: 'Jackhammer',       icon: '🏗️', color: 'noise-construction' },
    siren:            { name: 'Siren',            icon: '🚨',  color: 'noise-siren' },
    street_music:     { name: 'Street Music',     icon: '🎵',  color: 'noise-ambient' },
  };
  if (!label) return { name: 'No Detection', icon: '🔇', color: 'noise-ambient' };
  return labels[label] ?? { name: label, icon: '❓', color: 'noise-ambient' };
}
