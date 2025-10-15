import React, { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import PasswordReset from '../components/PasswordReset';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  School,
  Users,
  Bus,
  Shield,
  Heart,
  ArrowRight,
  Sparkles,
  Orbit,
  Rocket,
  Satellite,
  SatelliteDish,
  MapPin,
  Clock,
  Bell,
  BarChart3,
  Smartphone,
  ShieldCheck,
  Zap,
  Cloud,
  Cpu,
  Wifi,
  Navigation
} from 'lucide-react';
import { BeautifulButton } from '../components/ui/beautiful-button';
import { BeautifulInput } from '../components/ui/beautiful-input';
import { toast } from 'sonner';
import './LoginPage.css';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [activeFeature, setActiveFeature] = useState(0);
  const [particles, setParticles] = useState([]);
  const { signIn, user } = useAuth();
  const navigate = useNavigate();
  const [schoolSettings, setSchoolSettings] = useState({ motto: '', primary_color: '#6366f1', secondary_color: '#ec4899' });
  const [editingMotto, setEditingMotto] = useState(false);
  const [mottoDraft, setMottoDraft] = useState('');

  useEffect(() => {
    // Fetch school settings if user available
    const fetchSettings = async () => {
      try {
        if (!user?.school_id) return;
        const { data, error } = await supabase.from('school_settings').select('*').eq('school_id', user.school_id).single();
        if (error) return;
        setSchoolSettings(data || {});
      } catch (e) {
        console.error('Could not load school settings', e);
      }
    };
    fetchSettings();
  }, [user]);

  // Particle animation for background
  useEffect(() => {
    const generateParticles = () => {
      const newParticles = [];
      for (let i = 0; i < 50; i++) {
        newParticles.push({
          id: i,
          x: Math.random() * 100,
          y: Math.random() * 100,
          size: Math.random() * 4 + 1,
          speed: Math.random() * 2 + 0.5,
          color: `hsl(${Math.random() * 60 + 200}, 70%, 60%)`
        });
      }
      setParticles(newParticles);
    };
    generateParticles();
  }, []);

  // Feature carousel
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature(prev => (prev + 1) % features.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please fill in all fields');
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await signIn(email, password);

      if (error) {
        toast.error(error.message || 'Login failed');
        return;
      }

      if (data?.user) {
        toast.success('Welcome back! 🎉');
        // Add login analytics
        logLoginAttempt(data.user.id, 'success');
        navigate(`/${data.user.role}`, { replace: true });
      }
    } catch (error) {
      console.error('Login error:', error);
      toast.error('An unexpected error occurred');
      logLoginAttempt('unknown', 'error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const logLoginAttempt = (userId, status, error = '') => {
    // In a real app, send this to your analytics service
    console.log('Login attempt:', { userId, status, error, timestamp: new Date().toISOString() });
  };

  const demoCredentials = [
    {
      role: 'admin',
      email: 'admin@littleangels.com',
      password: 'admin123',
      name: 'Dr. Margaret Wanjiru',
      description: 'Headteacher - Full system access',
      permissions: ['All Features', 'User Management', 'Analytics'],
      color: 'from-red-500 to-orange-500',
      icon: Shield
    },
    {
      role: 'accounts',
      email: 'accounts1@littleangels.com',
      password: 'accounts123',
      name: 'John Kamau',
      description: 'Finance & Accounting Management',
      permissions: ['Payments', 'Billing', 'Financial Reports'],
      color: 'from-blue-500 to-cyan-500',
      icon: Users
    },
    {
      role: 'parent',
      email: 'parent1@littleangels.com',
      password: 'parent123',
      name: 'Mr. Maina',
      description: 'Real-time child tracking and communication',
      permissions: ['Live Tracking', 'Notifications', 'Messages'],
      color: 'from-green-500 to-emerald-500',
      icon: Heart
    },
    {
      role: 'driver',
      email: 'driver1@littleangels.com',
      password: 'driver123',
      name: 'James Kiprop',
      description: 'Route navigation and student transport',
      permissions: ['GPS Navigation', 'Student Roster', 'Route Planning'],
      color: 'from-yellow-500 to-amber-500',
      icon: Bus
    }
  ];

  const features = [
    {
      icon: Navigation,
      title: 'Real-Time GPS Tracking',
      description: 'Live vehicle tracking with 30-second updates',
      stats: '99.9% Uptime'
    },
    {
      icon: Bell,
      title: 'Smart Notifications',
      description: 'Instant alerts for arrivals, delays, and emergencies',
      stats: '2s Delivery Time'
    },
    {
      icon: BarChart3,
      title: 'Advanced Analytics',
      description: 'Comprehensive reports and performance insights',
      stats: '15+ Metrics'
    },
    {
      icon: ShieldCheck,
      title: 'Enterprise Security',
      description: 'Military-grade encryption and compliance',
      stats: 'SOC 2 Certified'
    }
  ];

  const [systemStats, setSystemStats] = useState([
    { label: 'Active Students', value: '—', change: '' },
    { label: 'Vehicles Online', value: '—', change: '' },
    { label: 'Routes Active', value: '—', change: '' },
    { label: 'Response Time', value: '—', change: '' }
  ]);

  // Helper to display rounded, user-friendly KPI labels (e.g. 120 -> "100+")
  const formatRounded = (raw) => {
    if (raw === null || raw === undefined) return '—';
    // keep strings such as 'N/A' or '5s' untouched
    if (typeof raw === 'string' && isNaN(Number(raw))) return raw;
    const n = Number(raw);
    if (!Number.isFinite(n)) return String(raw);
    if (n >= 1000) return `${Math.floor(n / 1000)}k+`;
    if (n >= 100) return `${Math.floor(n / 100)}+`;
    if (n >= 10) return `${Math.floor(n / 10) * 10}+`;
    return String(n);
  };

  // Fetch live system metrics from Supabase
  useEffect(() => {
    let mounted = true;

    const fetchSystemStats = async () => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured - skipping live stats');
        return;
      }

      try {
        const today = new Date();
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const todayISO = today.toISOString().split('T')[0];
        const yesterdayISO = yesterday.toISOString().split('T')[0];

        // Active Students: present today vs yesterday
        const [{ count: presentTodayCount }, { count: presentYesterdayCount }] = await Promise.all([
          supabase.from('attendance').select('id', { count: 'exact', head: true }).eq('date', todayISO).eq('status', 'present'),
          supabase.from('attendance').select('id', { count: 'exact', head: true }).eq('date', yesterdayISO).eq('status', 'present')
        ]);

        const activeStudents = presentTodayCount || 0;
        const prevStudents = presentYesterdayCount || 0;
        const studentChange = prevStudents > 0 ? `${Math.round(((activeStudents - prevStudents) / prevStudents) * 100)}%` : prevStudents === 0 && activeStudents > 0 ? '+100%' : '0%';

        // Vehicles Online: compute by counting distinct vehicle_id's in `live_tracking`
        const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
        const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();

        // helper to query live_tracking and count unique vehicle_ids for a time window
        const countUniqueVehicles = async (gteTime, ltTime) => {
          try {
            let q = supabase.from('live_tracking').select('vehicle_id, timestamp');
            // if we have a school context, filter to that school
            if (user?.school_id) q = q.eq('school_id', user.school_id);
            if (gteTime) q = q.gte('timestamp', gteTime);
            if (ltTime) q = q.lt('timestamp', ltTime);
            const { data, error } = await q;
            if (error) {
              console.warn('live_tracking query error:', error.message || error);
              return 0;
            }
            const ids = new Set((data || []).map(d => d.vehicle_id).filter(Boolean));
            return ids.size;
          } catch (e) {
            console.error('Error counting unique vehicles:', e);
            return 0;
          }
        };

        const onlineVehicles = await countUniqueVehicles(fifteenMinutesAgo, null);
        const prevOnlineVehicles = await countUniqueVehicles(thirtyMinutesAgo, fifteenMinutesAgo);
        const vehiclesChange = prevOnlineVehicles > 0 ? `${onlineVehicles - prevOnlineVehicles >= 0 ? '+' : ''}${onlineVehicles - prevOnlineVehicles}` : prevOnlineVehicles === 0 && onlineVehicles > 0 ? `+${onlineVehicles}` : '0';

        // Routes Active
        const { count: activeRoutesCount } = await supabase
          .from('routes')
          .select('id', { count: 'exact', head: true })
          .eq('is_active', true);

        const routesActive = activeRoutesCount || 0;

        // Response Time: average response_time (in ms) from messages table over last 30 days, convert to seconds
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        const { data: messages } = await supabase
          .from('messages')
          .select('response_time, created_at')
          .gte('created_at', thirtyDaysAgo)
          .is('response_time', null);

        // Note: some seeds may not populate response_time; try notifications as fallback
        let avgResponseSec = null;
        if (messages && messages.length > 0) {
          const valid = messages.filter(m => m.response_time != null);
          if (valid.length > 0) {
            const avgMs = valid.reduce((s, m) => s + (m.response_time || 0), 0) / valid.length;
            avgResponseSec = Math.round(avgMs / 1000 * 10) / 10; // 1 decimal
          }
        }

        if (avgResponseSec === null) {
          // Try notifications table
          const { data: notifs } = await supabase
            .from('notifications')
            .select('response_time, created_at')
            .gte('created_at', thirtyDaysAgo);

          if (notifs && notifs.length > 0) {
            const validN = notifs.filter(n => n.response_time != null);
            if (validN.length > 0) {
              const avgMsN = validN.reduce((s, n) => s + (n.response_time || 0), 0) / validN.length;
              avgResponseSec = Math.round(avgMsN / 1000 * 10) / 10;
            }
          }
        }

        const responseDisplay = avgResponseSec != null ? `${avgResponseSec}s` : 'N/A';

        if (!mounted) return;

        setSystemStats([
          { label: 'Active Students', value: String(activeStudents), change: studentChange },
          { label: 'Vehicles Online', value: String(onlineVehicles), change: vehiclesChange },
          { label: 'Routes Active', value: String(routesActive), change: '' },
          { label: 'Response Time', value: responseDisplay, change: '' }
        ]);
      } catch (error) {
        console.error('Error fetching system stats:', error);
      }
    };

    fetchSystemStats();
    const interval = setInterval(fetchSystemStats, 30 * 1000); // refresh every 30s

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleDemoLogin = async (credential) => {
    try {
      setEmail(credential.email);
      setPassword(credential.password);
      setLoading(true);

      // Directly call signIn rather than dispatching DOM events.
      const { data, error } = await signIn(credential.email, credential.password);
      if (error) {
        toast.error(error.message || 'Demo login failed');
        return;
      }

      if (data?.user) {
        toast.success('Welcome back! 389');
        logLoginAttempt(data.user.id, 'success');
        navigate(`/${data.user.role}`, { replace: true });
      }
    } catch (e) {
      console.error('Demo login error', e);
      toast.error('Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const FeatureCard = ({ feature, isActive }) => (
    <div className={`feature-card ${isActive ? 'active' : ''}`}>
      <div className="feature-icon">
        <feature.icon size={24} />
      </div>
      <h3>{feature.title}</h3>
      <p>{feature.description}</p>
      <span className="feature-stats">{feature.stats}</span>
    </div>
  );

  if (showPasswordReset) {
    return <PasswordReset onBack={() => setShowPasswordReset(false)} />;
  }

  return (
    <div className="login-container">
      {/* Animated Background */}
      <div className="animated-background">
        {particles.map(particle => (
          <div
            key={particle.id}
            className="particle"
            style={{
              left: `${particle.x}%`,
              top: `${particle.y}%`,
              width: `${particle.size}px`,
              height: `${particle.size}px`,
              backgroundColor: particle.color,
              animationDuration: `${particle.speed}s`
            }}
          />
        ))}
        <div className="floating-orbits">
          <div className="orbit orbit-1"></div>
          <div className="orbit orbit-2"></div>
          <div className="orbit orbit-3"></div>
        </div>
      </div>

      <div className="login-content">
        {/* Left Side - Enhanced Branding & Features */}
        <div className="brand-section">
          <div className="brand-header">
            <div className="logo-container">
              <div className="logo-orbital">
                <School className="logo-icon" />
                <div className="orbit-ring"></div>
                <div className="satellite">
                  <Satellite size={12} />
                </div>
              </div>
              <div className="brand-text">
                <h1>Little Angels</h1>
                <p style={{ color: schoolSettings.primary_color }}>{schoolSettings.motto || 'Smart Academy'}</p>
                {user?.role === 'admin' && (
                  <button className="text-xs text-gray-500 underline ml-2" onClick={() => { setMottoDraft(schoolSettings.motto || ''); setEditingMotto(true); }}>
                    Edit Motto
                  </button>
                )}
              </div>
            </div>

            <div className="main-headline">
              <h2>
                Intelligent Transport
                <span className="gradient-text"> Ecosystem</span>
              </h2>
              <p>Next-generation school transportation management powered by AI and real-time analytics</p>
            </div>
          </div>

          {/* Feature Carousel */}
          <div className="features-carousel">
            <div className="carousel-container">
              {features.map((feature, index) => (
                <FeatureCard
                  key={index}
                  feature={feature}
                  isActive={index === activeFeature}
                />
              ))}
            </div>
            <div className="carousel-indicators">
              {features.map((_, index) => (
                <button
                  key={index}
                  className={`indicator ${index === activeFeature ? 'active' : ''}`}
                  onClick={() => setActiveFeature(index)}
                />
              ))}
            </div>
          </div>

          {/* System Stats */}
          <div className="system-stats">
            <h3>Live System Status</h3>
            <div className="stats-grid">
              {systemStats.map((stat, index) => (
                <div key={index} className="stat-item">
                  <div className="stat-value">{formatRounded(stat.value)}</div>
                  <div className="stat-label">{stat.label}</div>
                  <div className="stat-change positive">{stat.change}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Security Badges */}
          <div className="security-badges">
            <div className="badge">
              <ShieldCheck size={16} />
              <span>GDPR Compliant</span>
            </div>
            <div className="badge">
              <Cloud size={16} />
              <span>AWS Secure</span>
            </div>
            <div className="badge">
              <Wifi size={16} />
              <span>256-bit SSL</span>
            </div>
          </div>
        </div>

        {/* Right Side - Enhanced Login Form */}
        <div className="form-section">
          <div className="login-card">
            {/* Card Header */}
            <div className="card-header">
              <div className="header-content">
                <h3>Welcome Back! 👋</h3>
                <p>Sign in to your dashboard</p>
              </div>
              <div className="connection-status">
                <div className="status-dot connected"></div>
                <span>System Online</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="login-form">
              {/* Email Field */}
              <div className="input-group">
                <label className="input-label">
                  <Mail size={16} />
                  Email Address
                </label>
                <BeautifulInput
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your institutional email"
                  className="modern-input"
                  required
                />
              </div>

              {/* Password Field */}
              <div className="input-group">
                <label className="input-label">
                  <Lock size={16} />
                  Password
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="password-toggle"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </label>
                <BeautifulInput
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your secure password"
                  className="modern-input"
                  required
                />
                <div className="password-strength">
                  <div className="strength-bar"></div>
                </div>
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="form-options">
                <label className="remember-me">
                  <input type="checkbox" />
                  <span className="checkmark"></span>
                  Remember this device
                </label>
                <button
                  type="button"
                  onClick={() => setShowPasswordReset(true)}
                  className="forgot-password"
                >
                  Forgot Password?
                </button>
              </div>

              {/* Login Button */}
              <BeautifulButton
                type="submit"
                variant="gradient"
                className="login-button"
                glow
                disabled={loading}
              >
                {loading ? (
                  <div className="button-loading">
                    <div className="loading-spinner"></div>
                    <span>Authenticating...</span>
                  </div>
                ) : (
                  <div className="button-content">
                    <span>Access Dashboard</span>
                    <ArrowRight size={18} />
                  </div>
                )}
              </BeautifulButton>
            </form>

            {/* Demo Accounts Section */}
            <div className="demo-section">
              <div className="demo-header">
                <span>Quick Access Demo</span>
                <div className="demo-badge">Test Accounts</div>
              </div>

              <div className="demo-grid">
                {demoCredentials.map((credential, index) => {
                  const IconComponent = credential.icon;
                  return (
                    <button
                      key={credential.role}
                      onClick={() => handleDemoLogin(credential)}
                      className="demo-card"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <div className="demo-card-header">
                        <div className={`icon-container ${credential.color}`}>
                          <IconComponent size={16} />
                        </div>
                        <div className="demo-info">
                          <span className="demo-name">{credential.name}</span>
                          <span className="demo-role">{credential.role}</span>
                        </div>
                        <div className="demo-arrow">
                          <ArrowRight size={14} />
                        </div>
                      </div>
                      <p className="demo-description">{credential.description}</p>
                      <div className="demo-permissions">
                        {credential.permissions.map((perm, idx) => (
                          <span key={idx} className="permission-tag">{perm}</span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="card-footer">
              <div className="footer-content">
                <div className="tech-stack">
                  <span>Powered by:</span>
                  <div className="stack-items">
                    <span>React</span>
                    <span>Supabase</span>
                    <span>WebSockets</span>
                    <span>AI/ML</span>
                  </div>
                </div>
                <div className="copyright">
                  <Sparkles size={14} />
                  <span>© 2024 Little Angels Academy. Secure Access System</span>
                  <Sparkles size={14} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Action Button */}
      <button className="floating-help">
        <span>?</span>
        <div className="help-tooltip">Need help? Contact support</div>
      </button>

      {/* Motto edit modal (admin) */}
      {editingMotto && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-2">Edit School Motto & Colors</h3>
            <div className="space-y-3">
              <input value={mottoDraft} onChange={(e) => setMottoDraft(e.target.value)} className="w-full p-2 border" />
              <div className="flex gap-2">
                <label className="flex items-center gap-2">Primary <input type="color" value={schoolSettings.primary_color} onChange={(e) => setSchoolSettings(prev => ({ ...prev, primary_color: e.target.value }))} /></label>
                <label className="flex items-center gap-2">Secondary <input type="color" value={schoolSettings.secondary_color} onChange={(e) => setSchoolSettings(prev => ({ ...prev, secondary_color: e.target.value }))} /></label>
              </div>
              <div className="flex justify-end gap-2">
                <button className="px-4 py-2 border rounded" onClick={() => setEditingMotto(false)}>Cancel</button>
                <button className="px-4 py-2 bg-blue-600 text-white rounded" onClick={async () => {
                  try {
                    const payload = { school_id: user.school_id, motto: mottoDraft, primary_color: schoolSettings.primary_color, secondary_color: schoolSettings.secondary_color, updated_at: new Date().toISOString() };
                    const { data, error } = await supabase.from('school_settings').upsert(payload).select().single();
                    if (error) throw error;
                    setSchoolSettings(data);
                    setEditingMotto(false);
                    toast.success('Motto updated');
                  } catch (e) {
                    console.error('Failed to save motto', e);
                    toast.error('Failed to save motto');
                  }
                }}>Save</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;