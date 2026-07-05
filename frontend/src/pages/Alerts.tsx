import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/StatusBadge';
import { useSensors } from '@/contexts/SensorContext';
import { Bell, BellOff, Check, Volume2, Wind, Gauge, Clock, Filter } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SeverityLevel } from '@/types/sensor';

export default function Alerts() {
  const { alerts, devices, acknowledgeAlert } = useSensors();
  const [filter, setFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const filteredAlerts = alerts.filter(alert => {
    if (filter === 'active' && alert.acknowledged) return false;
    if (filter === 'acknowledged' && !alert.acknowledged) return false;
    if (typeFilter !== 'all' && alert.type !== typeFilter) return false;
    return true;
  });

  const unacknowledgedCount = alerts.filter(a => !a.acknowledged).length;

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'pm25':  return Wind;
      case 'mq135': return Gauge;
      case 'audio': return Volume2;
      default:      return Bell;
    }
  };

  const getAlertTypeLabel = (type: string) => {
    switch (type) {
      case 'pm25':  return 'PM2.5';
      case 'mq135': return 'Gas Sensor';
      case 'audio': return 'Audio';
      default:      return type;
    }
  };

  const deviceName = (deviceId: string) =>
    devices.find(d => d.id === deviceId)?.name ?? deviceId;

  return (
    <DashboardLayout
      title="Alerts & Notifications"
      subtitle={`${unacknowledgedCount} alerts requiring attention`}
      actions={
        <div className="flex items-center gap-3">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="pm25">PM2.5</SelectItem>
              <SelectItem value="mq135">Gas Sensor</SelectItem>
              <SelectItem value="audio">Audio</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Alerts</SelectItem>
              <SelectItem value="active">Active Only</SelectItem>
              <SelectItem value="acknowledged">Acknowledged</SelectItem>
            </SelectContent>
          </Select>
        </div>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Alerts</p>
                <p className="metric-value text-foreground">{alerts.length}</p>
              </div>
              <Bell className="h-6 w-6 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active</p>
                <p className="metric-value text-status-critical">{unacknowledgedCount}</p>
              </div>
              <Bell className="h-6 w-6 text-status-critical" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">PM2.5 Alerts</p>
                <p className="metric-value text-chart-1">{alerts.filter(a => a.type === 'pm25').length}</p>
              </div>
              <Wind className="h-6 w-6 text-chart-1" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Audio Alerts</p>
                <p className="metric-value text-chart-5">{alerts.filter(a => a.type === 'audio').length}</p>
              </div>
              <Volume2 className="h-6 w-6 text-chart-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold">Alert History</CardTitle>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Filter className="h-4 w-4" />
              Showing {filteredAlerts.length} alerts
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredAlerts.length === 0 ? (
            <div className="text-center py-12">
              <BellOff className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No alerts match your filters</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAlerts.map(alert => {
                const Icon = getAlertIcon(alert.type);

                return (
                  <div
                    key={alert.id}
                    className={cn(
                      'flex items-start justify-between p-4 rounded-lg border transition-colors',
                      alert.acknowledged
                        ? 'bg-secondary/30 border-border opacity-75'
                        : 'bg-card border-l-4',
                      !alert.acknowledged && alert.severity === 'critical' && 'border-l-status-critical',
                      !alert.acknowledged && alert.severity === 'high'     && 'border-l-status-high',
                      !alert.acknowledged && alert.severity === 'moderate' && 'border-l-status-moderate',
                    )}
                  >
                    <div className="flex items-start gap-4">
                      <div className={cn(
                        'p-2.5 rounded-lg',
                        alert.type === 'audio' && 'bg-chart-5/10 text-chart-5',
                        alert.type === 'pm25'  && 'bg-chart-1/10 text-chart-1',
                        alert.type === 'mq135' && 'bg-chart-3/10 text-chart-3',
                      )}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium text-foreground">{alert.message}</p>
                          <StatusBadge severity={alert.severity as SeverityLevel} showDot={!alert.acknowledged} />
                        </div>
                        <p className="text-sm text-muted-foreground mb-1">
                          {deviceName(alert.deviceId)}
                          <span className="ml-2 text-xs px-1.5 py-0.5 rounded bg-secondary">
                            {getAlertTypeLabel(alert.type)}
                          </span>
                        </p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {format(new Date(alert.timestamp), 'MMM d, HH:mm:ss')}
                          </span>
                          <span>
                            {formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                    </div>
                    {!alert.acknowledged && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => acknowledgeAlert(alert.id)}
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Acknowledge
                      </Button>
                    )}
                    {alert.acknowledged && (
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Check className="h-3 w-3" />
                        Acknowledged
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
