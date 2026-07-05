import { cn } from '@/lib/utils';
import { Wifi, WifiOff } from 'lucide-react';

interface LiveIndicatorProps {
  isConnected: boolean;
  className?: string;
}

export function LiveIndicator({ isConnected, className }: LiveIndicatorProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-colors',
        isConnected
          ? 'bg-status-safe-bg text-status-safe'
          : 'bg-status-critical-bg text-status-critical',
        className
      )}
    >
      {isConnected ? (
        <>
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-status-safe opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-status-safe" />
          </span>
          <Wifi className="h-3 w-3" />
          <span>Live</span>
        </>
      ) : (
        <>
          <WifiOff className="h-3 w-3" />
          <span>Reconnecting...</span>
        </>
      )}
    </div>
  );
}
