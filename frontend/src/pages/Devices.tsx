import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useSensors } from '@/contexts/SensorContext';
import { Cpu, MapPin, Clock, Wifi, WifiOff, Settings } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

export default function Devices() {
  const { devices, currentReadings } = useSensors();

  const onlineCount = devices.filter(d => d.status === 'online').length;

  return (
    <DashboardLayout
      title="Device Management"
      subtitle={`${onlineCount} of ${devices.length} devices online`}
      actions={
        <Button>
          <Cpu className="h-4 w-4 mr-2" />
          Add Device
        </Button>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Devices</p>
                <p className="metric-value text-foreground">{devices.length}</p>
              </div>
              <Cpu className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Online</p>
                <p className="metric-value text-status-safe">{onlineCount}</p>
              </div>
              <Wifi className="h-8 w-8 text-status-safe" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Offline</p>
                <p className="metric-value text-status-critical">{devices.length - onlineCount}</p>
              </div>
              <WifiOff className="h-8 w-8 text-status-critical" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Device Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {devices.map(device => {
          const reading = currentReadings.get(device.id);
          
          return (
            <Card 
              key={device.id} 
              className={cn(
                'transition-all duration-200 hover:-translate-y-1',
                device.status === 'offline' && 'opacity-75'
              )}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      'w-10 h-10 rounded-lg flex items-center justify-center',
                      device.status === 'online' ? 'bg-status-safe-bg' : 'bg-status-critical-bg'
                    )}>
                      <Cpu className={cn(
                        'h-5 w-5',
                        device.status === 'online' ? 'text-status-safe' : 'text-status-critical'
                      )} />
                    </div>
                    <div>
                      <CardTitle className="text-base">{device.name}</CardTitle>
                      <p className="text-xs text-muted-foreground font-mono">{device.id}</p>
                    </div>
                  </div>
                  <Badge variant={device.status === 'online' ? 'default' : 'destructive'}>
                    {device.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-foreground">{device.location}</p>
                    <p className="text-xs text-muted-foreground">{device.assignedZone}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">
                    Last seen {formatDistanceToNow(new Date(device.lastSeen), { addSuffix: true })}
                  </span>
                </div>

                {reading && device.status === 'online' && (
                  <div className="grid grid-cols-2 gap-2 pt-3 border-t border-border">
                    <div className="text-center p-2 rounded-lg bg-secondary/50">
                      <p className="text-xs text-muted-foreground">Noise</p>
                      <p className="font-mono font-semibold text-foreground">
                        {reading.noiseDb != null ? `${reading.noiseDb.toFixed(1)} dB` : '--'}
                      </p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-secondary/50">
                      <p className="text-xs text-muted-foreground">PM2.5</p>
                      <p className="font-mono font-semibold text-foreground">{reading.pm25} µg</p>
                    </div>
                  </div>
                )}

                <Button variant="outline" size="sm" className="w-full">
                  <Settings className="h-4 w-4 mr-2" />
                  Configure
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Map Placeholder */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-base font-semibold">Device Locations</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 rounded-lg bg-secondary/50 flex items-center justify-center border border-dashed border-border">
            <div className="text-center text-muted-foreground">
              <MapPin className="h-8 w-8 mx-auto mb-2" />
              <p>Interactive map view</p>
              <p className="text-sm">Coming soon</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
