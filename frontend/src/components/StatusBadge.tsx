import { cn } from '@/lib/utils';
import { SeverityLevel } from '@/types/sensor';

interface StatusBadgeProps {
  severity: SeverityLevel;
  label?: string;
  className?: string;
  showDot?: boolean;
}

export function StatusBadge({ severity, label, className, showDot = true }: StatusBadgeProps) {
  const severityStyles: Record<SeverityLevel, string> = {
    safe: 'status-badge-safe',
    moderate: 'status-badge-moderate',
    high: 'status-badge-high',
    critical: 'status-badge-critical',
  };

  const dotColors: Record<SeverityLevel, string> = {
    safe: 'bg-status-safe',
    moderate: 'bg-status-moderate',
    high: 'bg-status-high',
    critical: 'bg-status-critical',
  };

  const defaultLabels: Record<SeverityLevel, string> = {
    safe: 'Safe',
    moderate: 'Moderate',
    high: 'High',
    critical: 'Critical',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
        severityStyles[severity],
        className
      )}
    >
      {showDot && (
        <span className={cn('w-1.5 h-1.5 rounded-full', dotColors[severity], severity === 'critical' && 'animate-pulse')} />
      )}
      {label || defaultLabels[severity]}
    </span>
  );
}
