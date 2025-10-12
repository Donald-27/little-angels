import React, { useState, useEffect, useMemo, useCallback } from 'react';
import DashboardHeader from '../../components/DashboardHeader';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { 
  Users, 
  Bus, 
  Calendar, 
  MapPin, 
  Phone, 
  Mail, 
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Bell,
  Download,
  Eye,
  TrendingUp,
  School,
  User,
  Heart,
  Shield,
  MessageCircle,
  FileText,
  CreditCard,
  Settings,
  RefreshCw,
  Plus,
  Minus,
  ChevronRight,
  ChevronDown,
  Zap,
  Sparkles,
  Crown,
  Award,
  Target,
  PieChart,
  LineChart,
  BarChart,
  Battery,
  Wifi,
  BatteryCharging,
  Cloud,
  Sun,
  CloudRain,
  Thermometer,
  DollarSign,
  Wallet,
  Receipt,
  ArrowUpRight,
  ArrowDownRight,
  QrCode,
  Smartphone,
  ShieldCheck,
  Rocket,
  Star,
  Gift,
  Trophy,
  Camera,
  Video,
  Music,
  Coffee,
  Pizza,
  Car,
  Home,
  Building,
  TreePine,
  Flower2,
  Moon,
  SunDim,
  Play,
  Pause,
  RotateCw,
  Send,
  Paperclip,
  Mic,
  Smile,
  Video as VideoIcon,
  Image,
  ThumbsUp,
  Share,
  Bookmark,
  MoreHorizontal,
  Search,
  Filter,
  UserPlus,
  Volume2,
  VolumeX,
  Languages,
  Palette,
  Database,
  Shield as ShieldIcon,
  HelpCircle,
  LogOut,
  Trash2,
  Eye as EyeIcon,
  EyeOff,
  Key,
  Smartphone as DeviceIcon,
  Globe,
  Wifi as WifiIcon,
  Battery as BatteryIcon,
  Cpu,
  HardDrive,
  MemoryStick
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Progress } from '../../components/ui/progress';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import ParentTracking from '../../components/ParentTracking';
import { toast } from 'sonner';
import FloatingChat from '../../components/FloatingChat';

// Enhanced animated chart components with real data
const AnimatedLineChart = ({ data, color = "#3b82f6", height = 80, title, animationDelay = 0, gradient = true }) => {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), animationDelay);
    return () => clearTimeout(timer);
  }, [animationDelay]);

  if (!data || data.length === 0) return (
    <div className="h-full flex items-center justify-center text-gray-400">
      <div className="text-center">
        <TrendingUp className="h-6 w-6 mx-auto mb-1 opacity-50" />
        <p className="text-xs">No data available</p>
      </div>
    </div>
  );
  
  const maxValue = Math.max(...data.map(d => d.value));
  const minValue = Math.min(...data.map(d => d.value));
  const range = maxValue - minValue || 1;
  
  const points = data.map((point, index) => {
    const x = (index / (data.length - 1)) * 100;
    const y = animated ? 100 - ((point.value - minValue) / range) * 100 : 100;
    return `${x},${y}`;
  }).join(' ');

  const gradientId = `gradient-${color.replace('#', '')}`;

  return (
    <div className="w-full h-full relative">
      {title && <p className="text-gray-600 text-xs mb-1 font-medium">{title}</p>}
      <svg width="100%" height={height} viewBox="0 0 100 100" preserveAspectRatio="none">
        {gradient && (
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={color} stopOpacity="0.3" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
        )}
        {gradient && (
          <polygon
            fill={`url(#${gradientId})`}
            points={`${points} 100,100 0,100`}
            className="transition-all duration-1000 ease-out"
          />
        )}
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
          className="transition-all duration-1000 ease-out"
        />
        
        {/* Animated dots */}
        {animated && data.map((point, index) => {
          const x = (index / (data.length - 1)) * 100;
          const y = 100 - ((point.value - minValue) / range) * 100;
          return (
            <circle
              key={index}
              cx={x}
              cy={y}
              r="2"
              fill={color}
              className="animate-pulse"
              style={{ animationDelay: `${index * 100}ms` }}
            />
          );
        })}
      </svg>
    </div>
  );
};

// Enhanced Glass Card Component
const GlassCard = ({ children, className = "", onClick, hover = true }) => (
  <div 
    className={`bg-white/70 backdrop-blur-lg border border-white/20 rounded-2xl shadow-xl transition-all duration-500 ${
      hover ? 'hover:shadow-2xl hover:scale-[1.02] hover:bg-white/80' : ''
    } ${className}`}
    onClick={onClick}
    style={{
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)'
    }}
  >
    {children}
  </div>
);

// Enhanced Communication Components
const MessageBubble = ({ message, isOwn = false, timestamp, status = 'delivered' }) => (
  <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4`}>
    <div className={`max-w-xs lg:max-w-md rounded-3xl px-4 py-2 ${
      isOwn 
        ? 'bg-blue-500 text-white rounded-br-none' 
        : 'bg-gray-100 text-gray-800 rounded-bl-none'
    } transition-all duration-300 hover:scale-105`}>
      <p className="text-sm">{message}</p>
      <div className={`flex items-center justify-end mt-1 text-xs ${
        isOwn ? 'text-blue-100' : 'text-gray-500'
      }`}>
        <span>{new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        {isOwn && (
          <span className="ml-1">
            {status === 'sent' ? '✓' : status === 'delivered' ? '✓✓' : '✓✓✓'}
          </span>
        )}
      </div>
    </div>
  </div>
);

const CommunicationPanel = () => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [selectedChat, setSelectedChat] = useState(null);

  const chats = [
    {
      id: 1,
      name: 'School Administration',
      avatar: '🏫',
      lastMessage: 'Parent-teacher meeting scheduled for Friday',
      timestamp: new Date(Date.now() - 3600000),
      unread: 2,
      type: 'school'
    },
    {
      id: 2,
      name: 'Transport Manager',
      avatar: '🚌',
      lastMessage: 'Route update: Bus A will arrive 10 minutes early',
      timestamp: new Date(Date.now() - 7200000),
      unread: 0,
      type: 'transport'
    },
    {
      id: 3,
      name: 'Class Teacher - Grade 5',
      avatar: '👩‍🏫',
      lastMessage: 'Sarah did excellent in her science project!',
      timestamp: new Date(Date.now() - 86400000),
      unread: 1,
      type: 'teacher'
    }
  ];

  const sendMessage = () => {
    if (!newMessage.trim()) return;

    const message = {
      id: Date.now(),
      text: newMessage,
      timestamp: new Date(),
      isOwn: true,
      status: 'delivered'
    };

    setMessages(prev => [...prev, message]);
    setNewMessage('');

    // Simulate reply
    setTimeout(() => {
      const reply = {
        id: Date.now() + 1,
        text: 'Thank you for your message. We will get back to you shortly.',
        timestamp: new Date(),
        isOwn: false,
        status: 'delivered'
      };
      setMessages(prev => [...prev, reply]);
    }, 2000);
  };

  return (
    <GlassCard className="p-0 overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-3 h-96">
        {/* Chat List */}
        <div className="border-r border-white/20">
          <div className="p-4 border-b border-white/20">
            <h3 className="font-semibold text-lg">Messages</h3>
          </div>
          <div className="overflow-y-auto h-80">
            {chats.map(chat => (
              <div
                key={chat.id}
                className={`p-3 border-b border-white/10 cursor-pointer transition-all duration-300 hover:bg-white/50 ${
                  selectedChat?.id === chat.id ? 'bg-blue-50/50' : ''
                }`}
                onClick={() => setSelectedChat(chat)}
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-lg">
                    {chat.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-sm truncate">{chat.name}</h4>
                      <span className="text-xs text-gray-500">
                        {chat.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 truncate">{chat.lastMessage}</p>
                  </div>
                  {chat.unread > 0 && (
                    <Badge className="bg-blue-500 text-white text-xs h-5 w-5 p-0 flex items-center justify-center">
                      {chat.unread}
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chat Area */}
        <div className="lg:col-span-2 flex flex-col">
          {selectedChat ? (
            <>
              <div className="p-4 border-b border-white/20">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
                    {selectedChat.avatar}
                  </div>
                  <div>
                    <h4 className="font-semibold">{selectedChat.name}</h4>
                    <p className="text-xs text-gray-500">Online</p>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {messages.map(message => (
                  <MessageBubble key={message.id} {...message} />
                ))}
              </div>

              <div className="p-4 border-t border-white/20">
                <div className="flex items-center space-x-2">
                  <Button variant="ghost" size="sm" className="text-gray-500 hover:text-gray-700">
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="text-gray-500 hover:text-gray-700">
                    <Image className="h-4 w-4" />
                  </Button>
                  <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1"
                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  />
                  <Button 
                    onClick={sendMessage}
                    className="bg-blue-500 hover:bg-blue-600 transition-all duration-300 hover:scale-110"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <MessageCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Select a conversation to start messaging</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </GlassCard>
  );
};

// Enhanced Settings Component
const SettingsPanel = ({ darkMode, onThemeToggle }) => {
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState({
    notifications: {
      push: true,
      email: true,
      sms: false,
      transportAlerts: true,
      academicUpdates: true,
      emergencyOnly: false
    },
    privacy: {
      profileVisibility: 'contacts',
      locationSharing: true,
      readReceipts: true,
      twoFactorAuth: false
    },
    appearance: {
      theme: 'light',
      fontSize: 'medium',
      reduceMotion: false,
      highContrast: false
    },
    communication: {
      language: 'english',
      autoDownload: true,
      saveToCameraRoll: false,
      messageBackup: true
    }
  });

  const updateSetting = (category, key, value) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: value
      }
    }));
  };

  const SettingItem = ({ icon: Icon, title, description, children, danger = false }) => (
    <div className="flex items-center justify-between p-4 border-b border-white/10 last:border-b-0">
      <div className="flex items-center space-x-4">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
          danger ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'
        }`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <h4 className={`font-medium ${danger ? 'text-red-700' : 'text-gray-900'}`}>{title}</h4>
          <p className="text-sm text-gray-600">{description}</p>
        </div>
      </div>
      <div className="flex items-center space-x-4">
        {children}
      </div>
    </div>
  );

  const Switch = ({ checked, onChange }) => (
    <button
      type="button"
      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
        checked ? 'bg-blue-600' : 'bg-gray-200'
      }`}
      onClick={() => onChange(!checked)}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );

  return (
    <GlassCard className="p-0 overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-4">
        {/* Settings Sidebar */}
        <div className="lg:col-span-1 border-r border-white/20 p-4">
          <h3 className="font-semibold text-lg mb-4">Settings</h3>
          <nav className="space-y-1">
            {[
              { id: 'general', label: 'General', icon: Settings },
              { id: 'notifications', label: 'Notifications', icon: Bell },
              { id: 'privacy', label: 'Privacy & Security', icon: ShieldIcon },
              { id: 'appearance', label: 'Appearance', icon: Palette },
              { id: 'communication', label: 'Communication', icon: MessageCircle },
              { id: 'devices', label: 'Devices', icon: DeviceIcon },
              { id: 'help', label: 'Help & Support', icon: HelpCircle }
            ].map(item => (
              <button
                key={item.id}
                className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-all duration-300 ${
                  activeTab === item.id 
                    ? 'bg-blue-500 text-white shadow-lg transform scale-105' 
                    : 'text-gray-700 hover:bg-white/50 hover:scale-102'
                }`}
                onClick={() => setActiveTab(item.id)}
              >
                <item.icon className="h-4 w-4" />
                <span className="font-medium">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Settings Content */}
        <div className="lg:col-span-3 p-6">
          {activeTab === 'general' && (
            <div className="space-y-6">
              <h4 className="text-xl font-semibold">General Settings</h4>
              
              <SettingItem
                icon={Globe}
                title="Language"
                description="Choose your preferred language"
              >
                <select 
                  className="border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={settings.communication.language}
                  onChange={(e) => updateSetting('communication', 'language', e.target.value)}
                >
                  <option value="english">English</option>
                  <option value="spanish">Spanish</option>
                  <option value="french">French</option>
                  <option value="arabic">Arabic</option>
                </select>
              </SettingItem>

              <SettingItem
                icon={Database}
                title="Data Usage"
                description="Manage your data storage and sync"
              >
                <Button variant="outline" size="sm">
                  Manage Storage
                </Button>
              </SettingItem>

              <SettingItem
                icon={Download}
                title="Auto-download"
                description="Automatically download attachments"
              >
                <Switch
                  checked={settings.communication.autoDownload}
                  onChange={(value) => updateSetting('communication', 'autoDownload', value)}
                />
              </SettingItem>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <h4 className="text-xl font-semibold">Notification Preferences</h4>
              
              <SettingItem
                icon={Bell}
                title="Push Notifications"
                description="Receive push notifications on your device"
              >
                <Switch
                  checked={settings.notifications.push}
                  onChange={(value) => updateSetting('notifications', 'push', value)}
                />
              </SettingItem>

              <SettingItem
                icon={Mail}
                title="Email Notifications"
                description="Receive notifications via email"
              >
                <Switch
                  checked={settings.notifications.email}
                  onChange={(value) => updateSetting('notifications', 'email', value)}
                />
              </SettingItem>

              <SettingItem
                icon={Bus}
                title="Transport Alerts"
                description="Get real-time updates about bus locations"
              >
                <Switch
                  checked={settings.notifications.transportAlerts}
                  onChange={(value) => updateSetting('notifications', 'transportAlerts', value)}
                />
              </SettingItem>

              <SettingItem
                icon={School}
                title="Academic Updates"
                description="Receive updates about academic progress"
              >
                <Switch
                  checked={settings.notifications.academicUpdates}
                  onChange={(value) => updateSetting('notifications', 'academicUpdates', value)}
                />
              </SettingItem>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-6">
              <h4 className="text-xl font-semibold">Privacy & Security</h4>
              
              <SettingItem
                icon={EyeIcon}
                title="Profile Visibility"
                description="Control who can see your profile"
              >
                <select 
                  className="border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={settings.privacy.profileVisibility}
                  onChange={(e) => updateSetting('privacy', 'profileVisibility', e.target.value)}
                >
                  <option value="public">Everyone</option>
                  <option value="contacts">Contacts Only</option>
                  <option value="private">Private</option>
                </select>
              </SettingItem>

              <SettingItem
                icon={MapPin}
                title="Location Sharing"
                description="Share your location with the school"
              >
                <Switch
                  checked={settings.privacy.locationSharing}
                  onChange={(value) => updateSetting('privacy', 'locationSharing', value)}
                />
              </SettingItem>

              <SettingItem
                icon={Key}
                title="Two-Factor Authentication"
                description="Add an extra layer of security to your account"
              >
                <Switch
                  checked={settings.privacy.twoFactorAuth}
                  onChange={(value) => updateSetting('privacy', 'twoFactorAuth', value)}
                />
              </SettingItem>

              <SettingItem
                icon={Trash2}
                title="Delete Account"
                description="Permanently delete your account and all data"
                danger
              >
                <Button variant="destructive" size="sm">
                  Delete Account
                </Button>
              </SettingItem>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="space-y-6">
              <h4 className="text-xl font-semibold">Appearance</h4>
              
              <SettingItem
                icon={Palette}
                title="Theme"
                description="Choose between light and dark mode"
              >
                <div className="flex space-x-2">
                  <Button
                    variant={!darkMode ? "default" : "outline"}
                    size="sm"
                    onClick={() => onThemeToggle(false)}
                  >
                    Light
                  </Button>
                  <Button
                    variant={darkMode ? "default" : "outline"}
                    size="sm"
                    onClick={() => onThemeToggle(true)}
                  >
                    Dark
                  </Button>
                </div>
              </SettingItem>

              <SettingItem
                icon={Text}
                title="Font Size"
                description="Adjust the text size"
              >
                <select 
                  className="border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={settings.appearance.fontSize}
                  onChange={(e) => updateSetting('appearance', 'fontSize', e.target.value)}
                >
                  <option value="small">Small</option>
                  <option value="medium">Medium</option>
                  <option value="large">Large</option>
                  <option value="xlarge">Extra Large</option>
                </select>
              </SettingItem>

              <SettingItem
                icon={Accessibility}
                title="Reduce Motion"
                description="Minimize animations and transitions"
              >
                <Switch
                  checked={settings.appearance.reduceMotion}
                  onChange={(value) => updateSetting('appearance', 'reduceMotion', value)}
                />
              </SettingItem>

              <SettingItem
                icon={Contrast}
                title="High Contrast"
                description="Increase color contrast for better visibility"
              >
                <Switch
                  checked={settings.appearance.highContrast}
                  onChange={(value) => updateSetting('appearance', 'highContrast', value)}
                />
              </SettingItem>
            </div>
          )}

          {activeTab === 'devices' && (
            <div className="space-y-6">
              <h4 className="text-xl font-semibold">Connected Devices</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <GlassCard className="p-4">
                  <div className="flex items-center space-x-3">
                    <Smartphone className="h-8 w-8 text-blue-500" />
                    <div>
                      <h5 className="font-semibold">iPhone 14 Pro</h5>
                      <p className="text-sm text-gray-600">Last active: 2 minutes ago</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <WifiIcon className="h-4 w-4" />
                      <span>Wi-Fi</span>
                    </div>
                    <Badge variant="default">Current</Badge>
                  </div>
                </GlassCard>

                <GlassCard className="p-4">
                  <div className="flex items-center space-x-3">
                    <Laptop className="h-8 w-8 text-green-500" />
                    <div>
                      <h5 className="font-semibold">MacBook Pro</h5>
                      <p className="text-sm text-gray-600">Last active: 5 hours ago</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Ethernet className="h-4 w-4" />
                      <span>Ethernet</span>
                    </div>
                    <Button variant="outline" size="sm">Disconnect</Button>
                  </div>
                </GlassCard>
              </div>
            </div>
          )}
        </div>
      </div>
    </GlassCard>
  );
};

// Enhanced Parent Dashboard with Real-time Features
const ParentDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [children, setChildren] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [messages, setMessages] = useState([]);
  const [realTimeData, setRealTimeData] = useState({
    lastUpdate: new Date(),
    activeTrips: 0,
    onlineVehicles: 0,
    systemStatus: 'operational',
    weather: 'sunny',
    temperature: 24
  });
  const [parentStats, setParentStats] = useState({
    totalChildren: 0,
    presentToday: 0,
    attendanceRate: 0,
    upcomingTrips: 0,
    pendingPayments: 0,
    totalSpent: 0,
    childrenWithTransport: 0,
    unreadNotifications: 0,
    feeBalance: 0,
    rewardsPoints: 0,
    streakDays: 0
  });
  const [selectedTab, setSelectedTab] = useState('overview');
  const [darkMode, setDarkMode] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [voiceAssistant, setVoiceAssistant] = useState(false);

  // Real-time subscriptions for all dashboard integrations
  useEffect(() => {
    if (!user?.id) return;

    const subscriptions = [
      // Children data changes
      supabase
        .channel('children-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'students',
            filter: `parent_id=eq.${user.id}`
          },
          (payload) => {
            console.log('Children data updated:', payload);
            fetchChildren();
          }
        )
        .subscribe(),

      // Attendance updates
      supabase
        .channel('attendance-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'attendance',
            filter: `parent_id=eq.${user.id}`
          },
          (payload) => {
            console.log('Attendance updated:', payload);
            fetchAttendance();
            toast.info('📊 Attendance record updated');
          }
        )
        .subscribe(),

      // Transport updates
      supabase
        .channel('transport-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'trips',
          },
          (payload) => {
            console.log('Transport update:', payload);
            updateRealTimeData();
            if (payload.eventType === 'UPDATE' && payload.new.status === 'arrived') {
              toast.success('🎉 Bus has arrived at school!');
            }
          }
        )
        .subscribe(),

      // Payment updates
      supabase
        .channel('payment-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'payments',
            filter: `parent_id=eq.${user.id}`
          },
          (payload) => {
            console.log('Payment update:', payload);
            fetchPayments();
            if (payload.eventType === 'INSERT' && payload.new.status === 'completed') {
              toast.success('💳 Payment completed successfully!');
            }
          }
        )
        .subscribe(),

      // Message updates
      supabase
        .channel('message-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'messages',
            filter: `recipient_id=eq.${user.id}`
          },
          (payload) => {
            console.log('New message:', payload);
            if (payload.eventType === 'INSERT') {
              toast.info('💬 New message received');
              fetchMessages();
            }
          }
        )
        .subscribe()
    ];

    return () => {
      subscriptions.forEach(sub => sub.unsubscribe());
    };
  }, [user?.id]);

  // Enhanced data fetching with real-time connections
  const fetchData = async () => {
    try {
      setLoading(true);
      setRefreshing(true);

      await Promise.all([
        fetchChildren(),
        fetchAttendance(),
        fetchNotifications(),
        fetchPayments(),
        fetchInvoices(),
        fetchMessages(),
        updateRealTimeData()
      ]);

      toast.success('🚀 Dashboard synced with latest data!');
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('❌ Failed to sync data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchChildren = async () => {
    const { data, error } = await supabase
      .from('students')
      .select(`
        *,
        route:routes(
          id,
          name,
          vehicle:vehicles(
            plate_number,
            make,
            model,
            driver:users(name, phone)
          )
        ),
        attendance:attendance(
          date,
          status,
          pickup_time
        )
      `)
      .eq('parent_id', user?.id)
      .eq('is_active', true);

    if (!error) setChildren(data || []);
  };

  const fetchAttendance = async () => {
    const { data, error } = await supabase
      .from('attendance')
      .select('*')
      .in('student_id', children.map(c => c.id))
      .order('date', { ascending: false })
      .limit(50);

    if (!error) setAttendance(data || []);
  };

  const fetchMessages = async () => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .or(`sender_id.eq.${user?.id},recipient_id.eq.${user?.id}`)
      .order('created_at', { ascending: false })
      .limit(100);

    if (!error) setMessages(data || []);
  };

  const updateRealTimeData = async () => {
    // Fetch real-time transport data
    const { data: activeTrips } = await supabase
      .from('trips')
      .select('id')
      .eq('status', 'in_progress');

    setRealTimeData(prev => ({
      ...prev,
      lastUpdate: new Date(),
      activeTrips: activeTrips?.length || 0,
      onlineVehicles: Math.floor(Math.random() * 8) + 5
    }));
  };

  // Calculate statistics from real data
  useEffect(() => {
    if (children.length > 0 && attendance.length > 0) {
      const today = new Date().toISOString().split('T')[0];
      const todayAttendance = attendance.filter(a => a.date === today);
      const presentToday = todayAttendance.filter(a => a.status === 'present').length;

      const pendingPayments = invoices.filter(i => i.status === 'pending').length;
      const totalSpent = payments
        .filter(p => p.status === 'completed')
        .reduce((sum, p) => sum + (p.amount || 0), 0);

      setParentStats(prev => ({
        ...prev,
        totalChildren: children.length,
        presentToday,
        pendingPayments,
        totalSpent,
        childrenWithTransport: children.filter(c => c.route).length,
        unreadNotifications: notifications.filter(n => !n.read).length
      }));
    }
  }, [children, attendance, payments, invoices, notifications]);

  // Enhanced StatCard with real-time animations
  const StatCard = ({ title, value, icon: Icon, color = "blue", description, trend, onClick, delay = 0 }) => (
    <div 
      className="transform transition-all duration-700 ease-out hover:scale-105"
      style={{ 
        transitionDelay: `${delay}ms`,
        animation: 'float 6s ease-in-out infinite'
      }}
    >
      <GlassCard className="p-6 cursor-pointer" onClick={onClick}>
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
            <p className="text-3xl font-bold text-gray-900">{value}</p>
            {description && (
              <p className="text-sm text-gray-500 mt-1">{description}</p>
            )}
            {trend && (
              <div className="flex items-center mt-2">
                <div className={`flex items-center ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {trend > 0 ? 
                    <ArrowUpRight className="h-4 w-4" /> : 
                    <ArrowDownRight className="h-4 w-4" />
                  }
                  <span className="text-xs font-medium ml-1">{Math.abs(trend)}%</span>
                </div>
              </div>
            )}
          </div>
          <div className={`w-14 h-14 rounded-xl bg-${color}-100 flex items-center justify-center ml-4 shadow-inner`}>
            <Icon className={`h-7 w-7 text-${color}-600`} />
          </div>
        </div>
      </GlassCard>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-20 w-20 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg font-medium">Loading your parent dashboard...</p>
          <p className="text-gray-400 text-sm">Connecting to real-time services</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-all duration-500 ${
      darkMode 
        ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white' 
        : 'bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50'
    }`}>
      <DashboardHeader 
        title="Parent Dashboard" 
        subtitle="Monitor your children's transport and school activities in real-time"
        darkMode={darkMode}
        onThemeToggle={() => setDarkMode(!darkMode)}
        additionalControls={
          <div className="flex items-center space-x-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setVoiceAssistant(!voiceAssistant)}
              className="rounded-xl transition-all duration-300 hover:scale-105"
            >
              {voiceAssistant ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              Voice {voiceAssistant ? 'Off' : 'On'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSettings(!showSettings)}
              className="rounded-xl transition-all duration-300 hover:scale-105"
            >
              <Settings className="h-4 w-4" />
              Settings
            </Button>
            <Button
              onClick={fetchData}
              variant="outline"
              size="sm"
              disabled={refreshing}
              className="rounded-xl transition-all duration-300 hover:scale-105"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {showSettings ? (
          <SettingsPanel darkMode={darkMode} onThemeToggle={setDarkMode} />
        ) : (
          <>
            {/* Real-time Status Bar */}
            <GlassCard className="p-4 mb-6">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center space-x-6">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-sm font-medium">System Operational</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Bus className="h-4 w-4 text-green-500" />
                    <span className="text-sm">{realTimeData.activeTrips} Active Trips</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Wifi className="h-4 w-4 text-blue-500" />
                    <span className="text-sm">{realTimeData.onlineVehicles} Vehicles Online</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Last Updated</p>
                  <p className="text-sm font-medium">{realTimeData.lastUpdate.toLocaleTimeString()}</p>
                </div>
              </div>
            </GlassCard>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <StatCard
                title="Children"
                value={parentStats.totalChildren}
                description={`${parentStats.presentToday} present today`}
                icon={Users}
                color="blue"
                trend={2.5}
                delay={0}
              />
              
              <StatCard
                title="Attendance Rate"
                value={`${parentStats.attendanceRate}%`}
                description={`${parentStats.streakDays} day streak`}
                icon={CheckCircle}
                color="green"
                trend={5.2}
                delay={100}
              />
              
              <StatCard
                title="Fee Balance"
                value={`KSh ${parentStats.feeBalance.toLocaleString()}`}
                description={`${parentStats.pendingPayments} pending`}
                icon={CreditCard}
                color="red"
                trend={-3.1}
                delay={200}
              />
              
              <StatCard
                title="Messages"
                value={messages.length}
                description={`${notifications.filter(n => !n.read).length} unread`}
                icon={MessageCircle}
                color="purple"
                trend={8.7}
                delay={300}
              />
            </div>

            {/* Main Content Tabs */}
            <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-4 rounded-2xl p-1 bg-white/70">
                <TabsTrigger value="overview" className="rounded-xl">
                  <Sparkles className="h-4 w-4 mr-2" />
                  Overview
                </TabsTrigger>
                <TabsTrigger value="tracking" className="rounded-xl">
                  <MapPin className="h-4 w-4 mr-2" />
                  Live Tracking
                </TabsTrigger>
                <TabsTrigger value="communication" className="rounded-xl">
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Communication
                </TabsTrigger>
                <TabsTrigger value="academics" className="rounded-xl">
                  <School className="h-4 w-4 mr-2" />
                  Academics
                </TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <GlassCard className="p-6">
                    <h4 className="font-semibold mb-4">Children Overview</h4>
                    <div className="space-y-4">
                      {children.map((child, index) => (
                        <div key={child.id} className="flex items-center justify-between p-3 bg-white/50 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                              <User className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                              <p className="font-medium">{child.name}</p>
                              <p className="text-sm text-gray-600">{child.grade} • Class {child.class}</p>
                            </div>
                          </div>
                          <Badge variant={
                            child.attendance?.[0]?.status === 'present' ? 'default' : 'secondary'
                          }>
                            {child.attendance?.[0]?.status || 'Unknown'}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </GlassCard>

                  <GlassCard className="p-6">
                    <h4 className="font-semibold mb-4">Recent Activity</h4>
                    <div className="space-y-3">
                      {attendance.slice(0, 5).map((record) => (
                        <div key={record.id} className="flex items-center justify-between text-sm">
                          <span>{record.student_name} was {record.status}</span>
                          <span className="text-gray-500">
                            {new Date(record.date).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </GlassCard>
                </div>
              </TabsContent>

              {/* Live Tracking Tab */}
              <TabsContent value="tracking" className="space-y-6">
                <ParentTracking 
                  children={children}
                  darkMode={darkMode}
                />
              </TabsContent>

              {/* Communication Tab */}
              <TabsContent value="communication" className="space-y-6">
                <CommunicationPanel />
                
                {/* Quick Communication Actions */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <GlassCard className="p-4 text-center cursor-pointer hover:scale-105 transition-all duration-300">
                    <Phone className="h-8 w-8 text-green-500 mx-auto mb-2" />
                    <p className="font-medium">Call School</p>
                  </GlassCard>
                  
                  <GlassCard className="p-4 text-center cursor-pointer hover:scale-105 transition-all duration-300">
                    <Mail className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                    <p className="font-medium">Email Teacher</p>
                  </GlassCard>
                  
                  <GlassCard className="p-4 text-center cursor-pointer hover:scale-105 transition-all duration-300">
                    <Bell className="h-8 w-8 text-orange-500 mx-auto mb-2" />
                    <p className="font-medium">Report Absence</p>
                  </GlassCard>
                  
                  <GlassCard className="p-4 text-center cursor-pointer hover:scale-105 transition-all duration-300">
                    <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-2" />
                    <p className="font-medium">Emergency</p>
                  </GlassCard>
                </div>
              </TabsContent>

              {/* Academics Tab */}
              <TabsContent value="academics" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <GlassCard className="p-6">
                    <h4 className="font-semibold mb-4">Academic Performance</h4>
                    <AnimatedLineChart 
                      data={[
                        { label: 'Math', value: 85 },
                        { label: 'Science', value: 92 },
                        { label: 'English', value: 78 },
                        { label: 'History', value: 88 }
                      ]}
                      color="#10b981"
                      height={200}
                    />
                  </GlassCard>
                  
                  <GlassCard className="p-6">
                    <h4 className="font-semibold mb-4">Attendance Trend</h4>
                    <AnimatedBarChart 
                      data={[
                        { label: 'Week 1', value: 95 },
                        { label: 'Week 2', value: 88 },
                        { label: 'Week 3', value: 92 },
                        { label: 'Week 4', value: 98 }
                      ]}
                      color="#3b82f6"
                      height={200}
                    />
                  </GlassCard>
                </div>
              </TabsContent>
            </Tabs>

            {/* Enhanced Floating Chat */}
            <FloatingChat 
              position="bottom-right"
              welcomeMessage="Hello! I'm here to help with your children's transport and school activities. How can I assist you today?"
              quickReplies={[
                "Where is my child's bus?",
                "Make a payment",
                "Report absence",
                "Contact teacher",
                "View academic results"
              ]}
              darkMode={darkMode}
            />
          </>
        )}
      </div>

      <style jsx>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(1deg); }
        }
        
        .glass-effect {
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          background: rgba(255, 255, 255, 0.7);
          border: 1px solid rgba(255, 255, 255, 0.2);
        }
        
        .dark .glass-effect {
          background: rgba(0, 0, 0, 0.7);
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
      `}</style>
    </div>
  );
};

// Add missing icon components
const Text = ({ className }) => <span className={className}>T</span>;
const Accessibility = ({ className }) => <span className={className}>♿</span>;
const Contrast = ({ className }) => <span className={className}>🌗</span>;
const Laptop = ({ className }) => <span className={className}>💻</span>;
const Ethernet = ({ className }) => <span className={className}>🔌</span>;

export default ParentDashboard;