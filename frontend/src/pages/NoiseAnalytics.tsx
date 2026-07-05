import { useMemo, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { NoiseChart } from '@/components/charts/NoiseChart';
import { AudioEventsChart } from '@/components/charts/AudioEventsChart';
import { AudioEventBadge } from '@/components/AudioEventBadge';
import { StatusBadge } from '@/components/StatusBadge';
import { useSensors } from '@/contexts/SensorContext';
import { getNoiseSeverity } from '@/lib/aqi';
import { Volume2, Clock, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';

export default function NoiseAnalytics() {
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

    const noiseValues = readings
      .map(r => r.noiseDb)
      .filter((v): v is number => v != null);

    const currentNoise = noiseValues.length
      ? noiseValues.reduce((s, v) => s + v, 0) / noiseValues.length
      : null;

    // Peak and min from historical data
    const historicalNoise = historicalData
      .map(d => d.noiseDb)
      .filter((v): v is number => v != null);
    const maxNoise = historicalNoise.length ? Math.max(...historicalNoise) : null;
    const minNoise = historicalNoise.length ? Math.min(...historicalNoise) : null;

    // Recent audio events
    const recentEvents = historicalData
      .filter(d => d.soundDetected != null)
      .slice(-20)
      .map(d => ({
        time:       format(new Date(d.timestamp), 'HH:mm:ss'),
        label:      d.soundDetected!,
        confidence: d.audioConfidence ?? 0,
        noise:      d.noiseDb,
      }));

    return {
      current: currentNoise != null ? Math.round(currentNoise * 10) / 10 : null,
      max:     maxNoise    != null ? Math.round(maxNoise    * 10) / 10 : null,
      min:     minNoise    != null ? Math.round(minNoise    * 10) / 10 : null,
      recentEvents,
    };
  }, [selectedDevice, currentReadings, historicalData]);

  return (
    <DashboardLayout
      title="Noise Analytics"
      subtitle="Real-time noise monitoring and audio classification"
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
      {/* Current Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Current Level</p>
                <div className="flex items-baseline gap-2">
                  <span className="metric-value text-foreground">
                    {currentStats?.current ?? '--'}
                  </span>
                  <span className="text-sm text-muted-foreground">dB</span>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <Volume2 className="h-6 w-6 text-primary" />
                {currentStats?.current != null && (
                  <StatusBadge severity={getNoiseSeverity(currentStats.current)} />
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">24h Peak</p>
                <div className="flex items-baseline gap-2">
                  <span className="metric-value text-status-high">{currentStats?.max ?? '--'}</span>
                  <span className="text-sm text-muted-foreground">dB</span>
                </div>
              </div>
              <TrendingUp className="h-6 w-6 text-status-high" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">24h Minimum</p>
                <div className="flex items-baseline gap-2">
                  <span className="metric-value text-status-safe">{currentStats?.min ?? '--'}</span>
                  <span className="text-sm text-muted-foreground">dB</span>
                </div>
              </div>
              <TrendingUp className="h-6 w-6 text-status-safe rotate-180" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Noise Level Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <NoiseChart data={historicalData} height={300} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Audio Event Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <AudioEventsChart data={historicalData} height={300} />
          </CardContent>
        </Card>
      </div>

      {/* Event Timeline */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base font-semibold">Recent Audio Events</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {(!currentStats?.recentEvents || currentStats.recentEvents.length === 0) ? (
            <div className="text-center py-8 text-muted-foreground">
              <Volume2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No audio events detected yet</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {currentStats.recentEvents.map((event, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border border-border"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-mono text-muted-foreground w-20">
                      {event.time}
                    </span>
                    <AudioEventBadge
                      label={event.label}
                      confidence={event.confidence}
                      size="sm"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    {event.noise != null && (
                      <>
                        <span className="font-mono text-sm">{event.noise.toFixed(1)} dB</span>
                        <StatusBadge
                          severity={getNoiseSeverity(event.noise)}
                          showDot={false}
                        />
                      </>
                    )}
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
