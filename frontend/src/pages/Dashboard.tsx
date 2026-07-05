import { useMemo } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { MetricCard } from '@/components/MetricCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/StatusBadge';
import { AudioEventBadge } from '@/components/AudioEventBadge';
import { NoiseChart } from '@/components/charts/NoiseChart';
import { AQIChart } from '@/components/charts/AQIChart';
import { useSensors } from '@/contexts/SensorContext';
import { calculateAQI, getAQICategory, getNoiseSeverity, getGasVoltageSeverity, getAudioLabelDisplay } from '@/lib/aqi';
import { Volume2, Wind, Cpu, AlertTriangle, Thermometer, Gauge } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';

export default function Dashboard() {
  const { devices, currentReadings, alerts, getDeviceHistory } = useSensors();

  function handleClick() {
  fetch('http://localhost:5000/sendalert')
    .then(response => response.json())
    .then(data => {
      // alert(data.message || "Alert sent!");
    })
    .catch(error => {
      console.error('Error:', error);
      // alert("Failed to send alert");
    });
}

  const aggregatedData = useMemo(() => {
    const readings = Array.from(currentReadings.values());
    if (readings.length === 0) return null;

    const validNoise = readings.filter(r => r.noiseDb != null);
    const avgNoise = validNoise.length
      ? validNoise.reduce((sum, r) => sum + (r.noiseDb ?? 0), 0) / validNoise.length
      : null;
    const pm25Readings = readings.filter(r => r.pm25 > 0);
    const avgPM25 = pm25Readings.length
      ? pm25Readings.reduce((sum, r) => sum + r.pm25, 0) / pm25Readings.length
      : 0;
    const avgGas  = readings.reduce((sum, r) => sum + r.mq135Analog, 0) / readings.length;
    const avgTemp = readings.reduce((sum, r) => sum + r.temperature, 0) / readings.length;

    // Dominant audio label from current readings
    const labelCounts: Record<string, number> = {};
    readings.forEach(r => {
      if (r.soundDetected) {
        labelCounts[r.soundDetected] = (labelCounts[r.soundDetected] || 0) + 1;
      }
    });
    const dominantEntry = Object.entries(labelCounts).sort((a, b) => b[1] - a[1])[0];
    const latestReading = readings[readings.length - 1];

    return {
      noise: avgNoise != null ? Math.round(avgNoise * 10) / 10 : null,
      pm25: Math.round(avgPM25 * 10) / 10,
      gas: Math.round(avgGas * 100) / 100,
      aqi: calculateAQI(avgPM25),
      temperature: Math.round(avgTemp * 10) / 10,
      dominantAudio: dominantEntry ? dominantEntry[0] : null,
      audioConfidence: latestReading?.audioConfidence ?? 0,
    };
  }, [currentReadings]);

  const onlineDevices = devices.filter(d => d.status === 'online').length;
  const unacknowledgedAlerts = alerts.filter(a => !a.acknowledged);

  // Historical data for charts (first online device)
  const combinedHistory = useMemo(() => {
    const firstOnlineDevice = devices.find(d => d.status === 'online');
    return firstOnlineDevice ? getDeviceHistory(firstOnlineDevice.id) : [];
  }, [devices, getDeviceHistory]);

  const aqiInfo = aggregatedData ? getAQICategory(aggregatedData.aqi) : null;

  return (
    <DashboardLayout
      title="Dashboard"
      subtitle={`Last updated: ${format(new Date(), 'MMM d, yyyy HH:mm:ss')}`}
    >
      {/* Main Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <MetricCard
          title="Noise Level"
          value={aggregatedData?.noise ?? '--'}
          unit="dB"
          severity={aggregatedData?.noise != null ? getNoiseSeverity(aggregatedData.noise) : 'safe'}
          icon={Volume2}
          subtitle="Avg. across all sensors"
        />
        <MetricCard
          title="Air Quality Index"
          value={aggregatedData?.aqi ?? '--'}
          severity={aqiInfo?.severity || 'safe'}
          icon={Wind}
          subtitle={aqiInfo?.label || 'Calculating...'}
        />
        <MetricCard
          title="Active Devices"
          value={`${onlineDevices}/${devices.length}`}
          severity={onlineDevices === devices.length ? 'safe' : onlineDevices > 0 ? 'moderate' : 'critical'}
          icon={Cpu}
          subtitle="Connected sensors"
        />
        <div onClick={handleClick}>
          <MetricCard
          title="Active Alerts"
          value={unacknowledgedAlerts.length}
          severity={unacknowledgedAlerts.length === 0 ? 'safe' : unacknowledgedAlerts.length < 3 ? 'moderate' : 'critical'}
          icon={AlertTriangle}
          
          subtitle="Requires attention"
        />
        </div>
        
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Dominant Sound</p>
                <AudioEventBadge
                  label={aggregatedData?.dominantAudio ?? null}
                  confidence={aggregatedData?.audioConfidence ?? 0}
                  size="lg"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Temperature</p>
                <div className="flex items-baseline gap-2">
                  <span className="metric-value text-foreground">{aggregatedData?.temperature ?? '--'}</span>
                  <span className="text-sm text-muted-foreground">°C</span>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-primary/10">
                <Thermometer className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Gas Sensor</p>
                <div className="flex items-baseline gap-2">
                  <span className="metric-value text-foreground">
                    {aggregatedData?.gas != null ? aggregatedData.gas.toFixed(2) : '--'}
                  </span>
                  <span className="text-sm text-muted-foreground">V</span>
                </div>
                {aggregatedData?.gas != null && (
                  <StatusBadge severity={getGasVoltageSeverity(aggregatedData.gas)} />
                )}
              </div>
              <div className="p-3 rounded-lg bg-chart-2/10">
                <Gauge className="h-6 w-6 text-chart-2" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Noise Levels (Last 6 Hours)</CardTitle>
              <Link to="/noise">
                <Button variant="ghost" size="sm">View Details</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <NoiseChart data={combinedHistory} height={250} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Air Quality (Last 6 Hours)</CardTitle>
              <Link to="/air-quality">
                <Button variant="ghost" size="sm">View Details</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <AQIChart data={combinedHistory} height={250} />
          </CardContent>
        </Card>
      </div>

      {/* Recent Alerts */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold">Recent Alerts</CardTitle>
            <Link to="/alerts">
              <Button variant="ghost" size="sm">View All</Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {unacknowledgedAlerts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No active alerts</p>
            </div>
          ) : (
            <div className="space-y-3">
              {unacknowledgedAlerts.slice(0, 4).map(alert => (
                <div
                  key={alert.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border border-border"
                >
                  <div className="flex items-center gap-3">
                    <StatusBadge severity={alert.severity} showDot />
                    <div>
                      <p className="font-medium text-foreground">{alert.message}</p>
                      <p className="text-xs text-muted-foreground">
                        {devices.find(d => d.id === alert.deviceId)?.name ?? alert.deviceId}
                        {' • '}
                        {format(new Date(alert.timestamp), 'HH:mm:ss')}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
