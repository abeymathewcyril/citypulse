import { cn } from '@/lib/utils';
import { getAudioLabelDisplay } from '@/lib/aqi';
import { Progress } from '@/components/ui/progress';

interface AudioEventBadgeProps {
  label: string | null;
  confidence: number;
  showConfidence?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function AudioEventBadge({
  label,
  confidence,
  showConfidence = true,
  size = 'md',
  className,
}: AudioEventBadgeProps) {
  const display = getAudioLabelDisplay(label);
  
  const sizeStyles = {
    sm: 'px-2 py-1 text-xs gap-1',
    md: 'px-3 py-1.5 text-sm gap-1.5',
    lg: 'px-4 py-2 text-base gap-2',
  };

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-lg bg-secondary border border-border',
        sizeStyles[size],
        className
      )}
    >
      <span className={size === 'lg' ? 'text-xl' : size === 'md' ? 'text-base' : 'text-sm'}>
        {display.icon}
      </span>
      <span className="font-medium text-foreground">{display.name}</span>
      {showConfidence && (
        <div className="flex items-center gap-1.5 ml-2 pl-2 border-l border-border">
          <Progress 
            value={confidence * 100} 
            className="w-12 h-1.5" 
          />
          <span className="text-xs text-muted-foreground font-mono">
            {Math.round(confidence * 100)}%
          </span>
        </div>
      )}
    </div>
  );
}
