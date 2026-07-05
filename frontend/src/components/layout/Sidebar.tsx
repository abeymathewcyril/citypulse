import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { 
  LayoutDashboard, 
  Volume2, 
  Wind, 
  Cpu, 
  Bell, 
  Settings, 
  LogOut,
  Leaf,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { LiveIndicator } from '@/components/LiveIndicator';
import { useSensors } from '@/contexts/SensorContext';

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/noise', icon: Volume2, label: 'Noise Analytics' },
  { path: '/air-quality', icon: Wind, label: 'Air Quality' },
  { path: '/alerts', icon: Bell, label: 'Alerts' },
  { path: '/settings', icon: Settings, label: 'Settings' },
];



export function Sidebar() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { isConnected, alerts } = useSensors();
  const [collapsed, setCollapsed] = useState(false);
  
  const isAdmin = user?.role === 'admin';

  const unacknowledgedAlerts = alerts.filter(a => !a.acknowledged).length;

  const filteredNavItems = isAdmin
  ? navItems
  : navItems.filter(item => item.path === '/dashboard');


  return (
    <aside className={cn(
      'fixed left-0 top-0 h-screen bg-card border-r border-border flex flex-col transition-all duration-300 z-50',
      collapsed ? 'w-16' : 'w-64'
    )}>
      {/* Logo */}
      <div className="p-4 border-b border-border">
        <Link to="/dashboard" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center shadow-md">
            <Leaf className="h-5 w-5 text-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-foreground">CityPulse</span>
              <span className="text-xs text-muted-foreground">Smart City Platform</span>
            </div>
          )}
        </Link>
      </div>

      {/* Live Status */}
      <div className={cn('p-4', collapsed && 'px-2')}>
        <LiveIndicator isConnected={isConnected} className={cn(collapsed && 'justify-center px-0')} />
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        {filteredNavItems.map(item => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors relative',
                isActive 
                  ? 'bg-primary text-primary-foreground shadow-sm' 
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                collapsed && 'justify-center px-2'
              )}
            >
              <Icon className="h-5 w-5 flex-shrink-0" />
              {!collapsed && <span className="font-medium">{item.label}</span>}
              {item.path === '/alerts' && unacknowledgedAlerts > 0 && (
                <span className={cn(
                  'absolute flex items-center justify-center min-w-5 h-5 rounded-full bg-status-critical text-white text-xs font-bold',
                  collapsed ? 'top-0 right-0' : 'right-3'
                )}>
                  {unacknowledgedAlerts}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User Section */}
      <div className="p-4 border-t border-border">
        {!collapsed && user && (
          <div className="mb-3 px-2">
            <p className="font-medium text-foreground truncate">{user.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground capitalize">
              {user.role}
            </span>
          </div>
        )}
        <Button 
          variant="ghost" 
          onClick={logout}
          className={cn('w-full justify-start gap-3', collapsed && 'justify-center px-2')}
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>Logout</span>}
        </Button>
      </div>

      {/* Collapse Toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-card border border-border flex items-center justify-center hover:bg-secondary transition-colors"
      >
        {collapsed ? (
          <ChevronRight className="h-3 w-3 text-muted-foreground" />
        ) : (
          <ChevronLeft className="h-3 w-3 text-muted-foreground" />
        )}
      </button>
    </aside>
  );
}
