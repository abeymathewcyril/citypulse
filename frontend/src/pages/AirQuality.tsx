import { useMemo, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AQIChart } from '@/components/charts/AQIChart';
import { StatusBadge } from '@/components/StatusBadge';
import { Progress } from '@/components/ui/progress';
import { useSensors } from '@/contexts/SensorContext';
import { calculateAQI, getAQICategory, getGasVoltageSeverity } from '@/lib/aqi';
import { Wind, Thermometer, Gauge, Info, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

const WHO_GUIDELINES = {
  pm25: { daily: 15, unit: 'µg/m³' },
};

// MQ135 analog max is 3.3V
const GAS_MAX_V = 3.3;

export default function AirQuality() {
  const { devices, currentReadings, getDeviceHistory } = useSensors();
  const [selectedDevice, setSelectedDevice] = useState<string>('all');

  const onlineDevices = devices.filter(d => d.status === 'online');

  const historicalData = useMemo(() => {
    if (selectedDevice === 'all') {
      const allData = onlineDevices.flatMap(d => getDeviceHistory(d.id));
      return allData.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    }
    return getDeviceHistory(selectedDevice);
  }, [selectedDevice, onlineDevices, getDeviceHistory]);

  const currentStats = useMemo(() => {
    const readings = selectedDevice === 'all'
      ? Array.from(currentReadings.values())
      : currentReadings.get(selectedDevice) ? [currentReadings.get(selectedDevice)!] : [];

    if (readings.length === 0) return null;

    const pm25Readings = readings.filter(r => r.pm25 > 0);
    const gasReadings  = readings.filter(r => r.mq135Analog > 0);

    const avgPM25  = pm25Readings.length ? pm25Readings.reduce((sum, r) => sum + r.pm25, 0) / pm25Readings.length : null;
    const avgGas   = gasReadings.length  ? gasReadings.reduce((sum, r) => sum + r.mq135Analog, 0) / gasReadings.length : null;
    const avgTemp  = readings.reduce((sum, r) => sum + r.temperature, 0) / readings.length;
    const gasAlert = readings.some(r => r.mq135Digital);

    const aqi     = avgPM25 != null ? calculateAQI(avgPM25) : null;
    const aqiInfo = aqi     != null ? getAQICategory(aqi)   : null;

    return {
      pm25:        avgPM25 != null ? Math.round(avgPM25 * 10) / 10 : null,
      gas:         avgGas  != null ? Math.round(avgGas  * 100) / 100 : null,
      temperature: Math.round(avgTemp * 10) / 10,
      gasAlert,
      aqi,
      aqiInfo,
    };
  }, [selectedDevice, currentReadings]);

  return (
    <DashboardLayout
      title="Air Quality"
      subtitle="Real-time air pollution monitoring and AQI analysis"
      actions={
        <Select value={selectedDevice} onValueChange={setSelectedDevice}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Select device" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Devices</SelectItem>
            {onlineDevices.map(device => (
              <SelectItem key={device.id} value={device.id}>
                {device.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    >
      {/* AQI Overview */}
      <Card className="mb-8">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <div className={cn(
                'w-24 h-24 rounded-2xl flex flex-col items-center justify-center',
                currentStats?.aqiInfo?.severity === 'safe'     && 'bg-status-safe-bg',
                currentStats?.aqiInfo?.severity === 'moderate' && 'bg-status-moderate-bg',
                currentStats?.aqiInfo?.severity === 'high'     && 'bg-status-high-bg',
                currentStats?.aqiInfo?.severity === 'critical' && 'bg-status-critical-bg',
              )}>
                <span className={cn(
                  'text-4xl font-bold',
                  currentStats?.aqiInfo?.severity === 'safe'     && 'text-status-safe',
                  currentStats?.aqiInfo?.severity === 'moderate' && 'text-status-moderate',
                  currentStats?.aqiInfo?.severity === 'high'     && 'text-status-high',
                  currentStats?.aqiInfo?.severity === 'critical' && 'text-status-critical',
                )}>
                  {currentStats?.aqi ?? '--'}
                </span>
                <span className="text-xs text-muted-foreground">AQI</span>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground">
                  {currentStats?.aqiInfo?.label ?? 'Loading...'}
                </h2>
                <p className="text-muted-foreground">
                  {currentStats?.aqiInfo?.description ?? 'Calculating air quality index...'}
                </p>
              </div>
            </div>
            <StatusBadge
              severity={currentStats?.aqiInfo?.severity ?? 'safe'}
              label={currentStats?.aqiInfo?.label}
            />
          </div>
        </CardContent>
      </Card>

      {/* Pollutant / Sensor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        {/* PM2.5 */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-muted-foreground">PM2.5</p>
              <Wind className="h-4 w-4 text-chart-1" />
            </div>
            <div className="flex items-baseline gap-2 mb-3">
              <span className="metric-value text-foreground">{currentStats?.pm25 ?? '--'}</span>
              <span className="text-sm text-muted-foreground">µg/m³</span>
            </div>
            <Progress
              value={Math.min((currentStats?.pm25 ?? 0) / WHO_GUIDELINES.pm25.daily * 100, 100)}
              className="h-2"
            />
            <p className="text-xs text-muted-foreground mt-2">
              WHO daily limit: {WHO_GUIDELINES.pm25.daily} µg/m³
            </p>
          </CardContent>
        </Card>

        {/* MQ135 Gas (Analog) */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-muted-foreground">Gas Sensor (MQ135)</p>
              <Gauge className="h-4 w-4 text-chart-3" />
            </div>
            <div className="flex items-baseline gap-2 mb-3">
              <span className="metric-value text-foreground">
                {currentStats?.gas != null ? currentStats.gas.toFixed(2) : '--'}
              </span>
              <span className="text-sm text-muted-foreground">V</span>
            </div>
            <Progress
              value={Math.min((currentStats?.gas ?? 0) / GAS_MAX_V * 100, 100)}
              className="h-2"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Analog output 0–3.3 V · higher = more gas
            </p>
            {currentStats?.gas != null && (
              <div className="mt-2">
                <StatusBadge severity={getGasVoltageSeverity(currentStats.gas)} />
              </div>
            )}
          </CardContent>
        </Card>

        {/* MQ135 Digital Alert */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-muted-foreground">Gas Threshold Alert</p>
              <AlertTriangle className="h-4 w-4 text-chart-4" />
            </div>
            <div className="flex items-center gap-3 mt-2">
              <span className={cn(
                'text-2xl font-bold',
                currentStats?.gasAlert ? 'text-status-critical' : 'text-status-safe'
              )}>
                {currentStats == null ? '--' : currentStats.gasAlert ? 'ALERT' : 'Normal'}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              Digital output — triggers when gas exceeds onboard threshold
            </p>
            {currentStats != null && (
              <div className="mt-2">
                <StatusBadge severity={currentStats.gasAlert ? 'critical' : 'safe'} />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Temperature */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Temperature</p>
                <div className="flex items-baseline gap-2">
                  <span className="metric-value text-foreground">{currentStats?.temperature ?? '--'}</span>
                  <span className="text-sm text-muted-foreground">°C</span>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-chart-5/10">
                <Thermometer className="h-6 w-6 text-chart-5" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Historical Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">PM2.5 Level Over Time</CardTitle>
          <CardDescription>24-hour trend of particulate matter concentration</CardDescription>
        </CardHeader>
        <CardContent>
          <AQIChart data={historicalData} height={350} />
        </CardContent>
      </Card>

      {/* Guidelines Info */}
      <Card className="mt-6">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-primary" />
            <CardTitle className="text-base font-semibold">Sensor Reference</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-3 rounded-lg bg-secondary/50">
              <p className="font-medium text-foreground">PM2.5 (Sharp GP2Y1010AU0F)</p>
              <p className="text-muted-foreground">WHO annual: 5 µg/m³ | 24h: 15 µg/m³</p>
            </div>
            <div className="p-3 rounded-lg bg-secondary/50">
              <p className="font-medium text-foreground">MQ135 Gas Sensor</p>
              <p className="text-muted-foreground">Sensitive to CO₂, NH₃, benzene, alcohol. Analog 0–3.3 V + digital threshold.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
