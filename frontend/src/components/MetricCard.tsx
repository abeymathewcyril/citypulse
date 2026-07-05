import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from './StatusBadge';
import { SeverityLevel } from '@/types/sensor';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  unit?: string;
  severity: SeverityLevel;
  icon: LucideIcon;
  trend?: 'up' | 'down' | 'stable';
  trendValue?: string;
  subtitle?: string;
  className?: string;
}

const borderColors: Record<SeverityLevel, string> = {
  safe: 'border-l-4 border-l-status-safe',
  moderate: 'border-l-4 border-l-status-moderate',
  high: 'border-l-4 border-l-status-high',
  critical: 'border-l-4 border-l-status-critical',
};

export function MetricCard({
  title,
  value,
  unit,
  severity,
  icon: Icon,
  trend,
  trendValue,
  subtitle,
  className,
}: MetricCardProps) {
  return (
    <Card className={cn(borderColors[severity], 'animate-fade-in', className)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <div className="flex items-baseline gap-2">
              <span className="metric-value text-foreground">{value}</span>
              {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
            </div>
            {subtitle && (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className={cn(
              'p-2.5 rounded-lg',
              severity === 'safe' && 'bg-status-safe-bg text-status-safe',
              severity === 'moderate' && 'bg-status-moderate-bg text-status-moderate',
              severity === 'high' && 'bg-status-high-bg text-status-high',
              severity === 'critical' && 'bg-status-critical-bg text-status-critical',
            )}>
              <Icon className="h-5 w-5" />
            </div>
            <StatusBadge severity={severity} />
          </div>
        </div>
        {trend && trendValue && (
          <div className="mt-3 pt-3 border-t border-border">
            <span className={cn(
              'text-xs font-medium',
              trend === 'up' && 'text-status-high',
              trend === 'down' && 'text-status-safe',
              trend === 'stable' && 'text-muted-foreground',
            )}>
              {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'} {trendValue}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
