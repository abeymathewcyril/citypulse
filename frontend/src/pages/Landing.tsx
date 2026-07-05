import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Leaf, 
  Volume2, 
  Wind, 
  Bell, 
  Shield, 
  Cpu,
  ArrowRight,
  Activity,
  MapPin
} from 'lucide-react';

const features = [
  {
    icon: Volume2,
    title: 'Noise Monitoring',
    description: 'Track noise levels in real-time with AI-powered sound classification identifying traffic, construction, and more.',
  },
  {
    icon: Wind,
    title: 'Air Quality Analysis',
    description: 'Monitor PM2.5, PM10, CO₂, and VOC levels with live AQI calculations following WHO guidelines.',
  },
  {
    icon: Bell,
    title: 'Smart Alerts',
    description: 'Configurable thresholds trigger instant notifications when environmental conditions exceed safe limits.',
  },
  {
    icon: Cpu,
    title: 'IoT Integration',
    description: 'Seamlessly connects with ESP32 devices via MQTT/WebSocket for distributed sensor networks.',
  },
  {
    icon: Shield,
    title: 'Secure Platform',
    description: 'Role-based access control ensures operators only see their assigned zones and devices.',
  },
  {
    icon: Activity,
    title: 'Real-time Analytics',
    description: 'Historical data visualization with trend analysis helps identify pollution patterns.',
  },
];

const stats = [
  { value: '99.9%', label: 'Uptime' },
  { value: '<2s', label: 'Latency' },
  { value: '24/7', label: 'Monitoring' },
  { value: '500+', label: 'Sensors' },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-background/80 backdrop-blur-sm border-b border-border z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center shadow-md">
              <Leaf className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-xl text-foreground">CityPulse</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/login">
              <Button variant="ghost">Login</Button>
            </Link>
            <Link to="/signup">
              <Button variant="hero">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6">
        <div className="container mx-auto text-center max-w-4xl">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8">
            <Activity className="h-4 w-4" />
            Real-time Environmental Intelligence
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold text-foreground mb-6 leading-tight">
            Monitor Your City's{' '}
            <span className="text-transparent bg-clip-text bg-gradient-primary">
              Environmental Health
            </span>
          </h1>
          
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
            Deploy IoT sensors across your city to track noise pollution, air quality, 
            and environmental conditions in real-time. Make data-driven decisions for a healthier community.
          </p>
          
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link to="/signup">
              <Button variant="hero" size="xl">
                Start Monitoring
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outline" size="xl">
                View Demo
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 border-y border-border bg-secondary/30">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary mb-1">
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-6">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Complete Environmental Monitoring Suite
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Everything you need to monitor, analyze, and respond to environmental conditions
              in your smart city deployment.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card key={index} className="group hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                  <CardContent className="p-6">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-muted-foreground leading-relaxed">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6 bg-gradient-hero">
        <div className="container mx-auto text-center max-w-3xl">
          <div className="inline-flex items-center gap-2 mb-6">
            <MapPin className="h-5 w-5 text-primary" />
            <span className="text-primary font-medium">Deploy in minutes</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
            Ready to Transform Your City's Environmental Monitoring?
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            Join forward-thinking cities worldwide using CityPulse to create 
            healthier, more sustainable urban environments.
          </p>
          <Link to="/signup">
            <Button variant="hero" size="xl">
              Get Started Free
              <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-border">
        <div className="container mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-primary" />
            <span className="font-semibold text-foreground">CityPulse</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2024 CityPulse. Building smarter, cleaner cities.
          </p>
        </div>
      </footer>
    </div>
  );
}
