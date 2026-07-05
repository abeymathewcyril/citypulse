import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/AuthContext';
import { defaultThresholds } from '@/lib/mockData';
import { Save, Volume2, Wind, Bell, User, Shield } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function Settings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [thresholds, setThresholds] = useState(defaultThresholds);
  const [notifications, setNotifications] = useState({
    email: true,
    push: true,
    sound: false,
  });

  const handleSave = () => {
    toast({
      title: "Settings saved",
      description: "Your preferences have been updated successfully.",
    });
  };

  return (
    <DashboardLayout
      title="Settings"
      subtitle="Configure thresholds, notifications, and preferences"
    >
      <div className="max-w-3xl space-y-6">
        {/* Profile Section */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">Profile</CardTitle>
            </div>
            <CardDescription>Your account information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input value={user?.name || ''} disabled />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input value={user?.email || ''} disabled />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                <span className="capitalize font-medium">{user?.role}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Noise Thresholds */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Volume2 className="h-5 w-5 text-chart-5" />
              <CardTitle className="text-base">Noise Thresholds</CardTitle>
            </div>
            <CardDescription>Configure noise level alert triggers</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="noiseDb">Maximum Noise Level (dB)</Label>
              <Input
                id="noiseDb"
                type="number"
                value={thresholds.noiseDb}
                onChange={e => setThresholds(prev => ({ ...prev, noiseDb: Number(e.target.value) }))}
              />
              <p className="text-xs text-muted-foreground">
                Alert when noise exceeds this level. WHO recommends &lt;70 dB for residential areas.
              </p>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div>
                <Label>Horn Detection After Hours</Label>
                <p className="text-xs text-muted-foreground">
                  Alert on vehicle horns between {thresholds.hornStartHour}:00 - {thresholds.hornEndHour}:00
                </p>
              </div>
              <Switch
                checked={thresholds.hornAfterHours}
                onCheckedChange={checked => setThresholds(prev => ({ ...prev, hornAfterHours: checked }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Hour (24h)</Label>
                <Input
                  type="number"
                  min={0}
                  max={23}
                  value={thresholds.hornStartHour}
                  onChange={e => setThresholds(prev => ({ ...prev, hornStartHour: Number(e.target.value) }))}
                />
              </div>
              <div className="space-y-2">
                <Label>End Hour (24h)</Label>
                <Input
                  type="number"
                  min={0}
                  max={23}
                  value={thresholds.hornEndHour}
                  onChange={e => setThresholds(prev => ({ ...prev, hornEndHour: Number(e.target.value) }))}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Air Quality Thresholds */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Wind className="h-5 w-5 text-chart-2" />
              <CardTitle className="text-base">Air Quality Thresholds</CardTitle>
            </div>
            <CardDescription>Set pollution level limits based on WHO guidelines</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>PM2.5 (µg/m³)</Label>
              <Input
                type="number"
                value={thresholds.pm25}
                onChange={e => setThresholds(prev => ({ ...prev, pm25: Number(e.target.value) }))}
              />
              <p className="text-xs text-muted-foreground">WHO 24h limit: 15 µg/m³ · backend alert triggers at 35 µg/m³</p>
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">Notifications</CardTitle>
            </div>
            <CardDescription>Choose how you want to be notified</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Email Notifications</Label>
                <p className="text-xs text-muted-foreground">Receive alerts via email</p>
              </div>
              <Switch
                checked={notifications.email}
                onCheckedChange={checked => setNotifications(prev => ({ ...prev, email: checked }))}
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Push Notifications</Label>
                <p className="text-xs text-muted-foreground">Browser push notifications</p>
              </div>
              <Switch
                checked={notifications.push}
                onCheckedChange={checked => setNotifications(prev => ({ ...prev, push: checked }))}
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between hidden">
              <div>
                <Label>Sound Alerts</Label>
                <p className="text-xs text-muted-foreground">Play sound for critical alerts</p>
              </div>
              <Switch
                checked={notifications.sound}
                onCheckedChange={checked => setNotifications(prev => ({ ...prev, sound: checked }))}
              />
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button onClick={handleSave} size="lg">
            <Save className="h-4 w-4 mr-2" />
            Save Settings
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
}
