import React, { useState, useEffect, useMemo, useCallback } from 'react';
import DashboardHeader from '../../components/DashboardHeader';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import useDashboardData from '../../hooks/useDashboardData';
import ChatList from '../../components/ChatList';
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
  BarChart3,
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
  MemoryStick,
  BookOpen,
  GraduationCap,
  Activity,
  ShieldAlert,
  Map,
  Navigation,
  Compass,
  Truck,
  Package,
  ClipboardCheck,
  CalendarDays,
  Clock4,
  BatteryFull,
  Signal,
  WifiOff,
  CloudLightning,
  Umbrella,
  Snowflake,
  Wind
} from 'lucide-react';

// UI Components - Create these if they don't exist
const Card = ({ children, className = '', ...props }) => (
  <div className={`bg-card text-card-foreground rounded-lg border shadow-sm ${className}`} {...props}>
    {children}
  </div>
);

const CardHeader = ({ children, className = '' }) => (
  <div className={`flex flex-col space-y-1.5 p-6 ${className}`}>
    {children}
  </div>
);

const CardTitle = ({ children, className = '' }) => (
  <h3 className={`text-lg font-semibold leading-none tracking-tight ${className}`}>
    {children}
  </h3>
);

const CardDescription = ({ children, className = '' }) => (
  <p className={`text-sm text-muted-foreground ${className}`}>
    {children}
  </p>
);

const CardContent = ({ children, className = '' }) => (
  <div className={`p-6 pt-0 ${className}`}>
    {children}
  </div>
);

const Button = ({ children, className = '', variant = 'default', ...props }) => {
  const baseStyles = 'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background';
  const variants = {
    default: 'bg-primary text-primary-foreground hover:bg-primary/90',
    destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
    outline: 'border border-input hover:bg-accent hover:text-accent-foreground',
    secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
    ghost: 'hover:bg-accent hover:text-accent-foreground',
    link: 'underline-offset-4 hover:underline text-primary'
  };

  return (
    <button className={`${baseStyles} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

const Badge = ({ children, variant = 'default', className = '' }) => {
  const baseStyles = 'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2';
  const variants = {
    default: 'border-transparent bg-primary text-primary-foreground hover:bg-primary/80',
    secondary: 'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80',
    destructive: 'border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80',
    outline: 'text-foreground'
  };

  return (
    <span className={`${baseStyles} ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
};

const Tabs = ({ value, onValueChange, children, className = '' }) => (
  <div className={className}>
    {React.Children.map(children, child => 
      React.cloneElement(child, { value, onValueChange })
    )}
  </div>
);

const TabsList = ({ children, className = '' }) => (
  <div className={`inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground ${className}`}>
    {children}
  </div>
);

const TabsTrigger = ({ value, children, className = '' }) => (
  <button
    className={`inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm ${className}`}
    onClick={() => onValueChange?.(value)}
  >
    {children}
  </button>
);

const TabsContent = ({ value, children, className = '' }) => (
  <div className={`mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${className}`}>
    {children}
  </div>
);

const Progress = ({ value, className = '' }) => (
  <div className={`relative h-4 w-full overflow-hidden rounded-full bg-secondary ${className}`}>
    <div
      className="h-full w-full flex-1 bg-primary transition-all"
      style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
    />
  </div>
);

const Input = ({ className = '', ...props }) => (
  <input
    className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    {...props}
  />
);

const Textarea = ({ className = '', ...props }) => (
  <textarea
    className={`flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    {...props}
  />
);

// Enhanced animated chart components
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

const AnimatedBarChart = ({ data, color = "#3b82f6", height = 200, title }) => {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 300);
    return () => clearTimeout(timer);
  }, []);

  const maxValue = Math.max(...data.map(d => d.value));

  return (
    <div className="w-full h-full">
      {title && <p className="text-gray-600 text-xs mb-2 font-medium">{title}</p>}
      <div className="flex items-end justify-between h-40 space-x-1">
        {data.map((item, index) => (
          <div key={index} className="flex flex-col items-center flex-1">
            <div
              className="w-full rounded-t-lg transition-all duration-1000 ease-out"
              style={{
                height: animated ? `${(item.value / maxValue) * 100}%` : '0%',
                backgroundColor: color,
                transitionDelay: `${index * 150}ms`
              }}
            />
            <span className="text-xs mt-1 text-gray-600">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// Enhanced Glass Card Component with advanced animations
const GlassCard = ({ children, className = "", onClick, hover = true, glow = false, delay = 0 }) => (
  <div 
    className={`glass-effect rounded-2xl shadow-xl transition-all duration-500 ${
      hover ? 'hover:shadow-2xl hover:scale-[1.02] hover:bg-white/80' : ''
    } ${glow ? 'glow-animation' : ''} ${className}`}
    onClick={onClick}
    style={{
      animationDelay: `${delay}ms`,
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)'
    }}
  >
    {children}
  </div>
);

// Enhanced Communication Components
const MessageBubble = ({ message, isOwn = false, timestamp, status = 'delivered', type = 'text' }) => (
  <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4 animate-message-in`}>
    <div className={`max-w-xs lg:max-w-md rounded-3xl px-4 py-2 transition-all duration-300 hover:scale-105 ${
      isOwn 
        ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-br-none shadow-lg' 
        : 'bg-gray-100 text-gray-800 rounded-bl-none shadow'
    } ${type === 'emergency' ? 'border-2 border-red-400 animate-pulse' : ''}`}>
      {type === 'emergency' && (
        <div className="flex items-center mb-1">
          <AlertTriangle className="h-3 w-3 text-red-400 mr-1" />
          <span className="text-xs font-semibold text-red-600">URGENT</span>
        </div>
      )}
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

// Enhanced Real-time Weather Component
const WeatherWidget = ({ temperature = 24, condition = 'sunny', location = 'School Area' }) => {
  const getWeatherIcon = () => {
    switch (condition) {
      case 'sunny': return <Sun className="h-8 w-8 text-yellow-500" />;
      case 'cloudy': return <Cloud className="h-8 w-8 text-gray-400" />;
      case 'rainy': return <CloudRain className="h-8 w-8 text-blue-400" />;
      case 'stormy': return <CloudLightning className="h-8 w-8 text-purple-500" />;
      default: return <Sun className="h-8 w-8 text-yellow-500" />;
    }
  };

  return (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600">Weather</p>
          <p className="text-2xl font-bold">{temperature}°C</p>
          <p className="text-xs text-gray-500 capitalize">{condition}</p>
        </div>
        <div className="text-right">
          {getWeatherIcon()}
          <p className="text-xs text-gray-500 mt-1">{location}</p>
        </div>
      </div>
    </GlassCard>
  );
};

// Enhanced Emergency Alert System
const EmergencyAlertSystem = () => {
  const [alerts, setAlerts] = useState([
    {
      id: 1,
      type: 'weather',
      title: 'Heavy Rain Alert',
      message: 'Expected heavy rainfall in the afternoon. Buses may be delayed.',
      severity: 'medium',
      timestamp: new Date(Date.now() - 1800000),
      active: true
    },
    {
      id: 2,
      type: 'traffic',
      title: 'Route Diversion',
      message: 'Main route blocked due to accident. Alternate routes being used.',
      severity: 'high',
      timestamp: new Date(Date.now() - 3600000),
      active: true
    }
  ]);

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'low': return 'bg-blue-100 text-blue-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'critical': return 'bg-red-100 text-red-800 animate-pulse';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <GlassCard className="p-0 overflow-hidden">
      <div className="bg-gradient-to-r from-red-500 to-orange-500 p-4 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ShieldAlert className="h-5 w-5" />
            <h3 className="font-semibold">Emergency Alerts</h3>
          </div>
          <Badge variant="secondary" className="bg-white/20 text-white">
            {alerts.filter(a => a.active).length} Active
          </Badge>
        </div>
      </div>
      <div className="max-h-60 overflow-y-auto">
        {alerts.filter(alert => alert.active).map(alert => (
          <div key={alert.id} className="p-4 border-b border-gray-200 last:border-b-0">
            <div className="flex items-start space-x-3">
              <div className={`w-2 h-2 rounded-full mt-2 ${
                alert.severity === 'critical' ? 'bg-red-500 animate-ping' : 
                alert.severity === 'high' ? 'bg-orange-500' : 'bg-yellow-500'
              }`} />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-sm">{alert.title}</h4>
                  <Badge className={`text-xs ${getSeverityColor(alert.severity)}`}>
                    {alert.severity.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-sm text-gray-600 mt-1">{alert.message}</p>
                <p className="text-xs text-gray-500 mt-2">
                  {alert.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          </div>
        ))}
        {alerts.filter(a => a.active).length === 0 && (
          <div className="p-8 text-center text-gray-500">
            <ShieldCheck className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No active alerts</p>
            <p className="text-sm">All systems operational</p>
          </div>
        )}
      </div>
    </GlassCard>
  );
};

// Enhanced Communication Panel
const CommunicationPanel = () => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [selectedChat, setSelectedChat] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const { user } = useAuth();

  // Load messages for a given chat id
  const loadMessages = async (chatId) => {
    if (!chatId) return;
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('id, content, created_at, sender_id, message_type, read_at')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const formatted = (data || []).map(m => ({
        id: m.id,
        message: m.content,
        isOwn: m.sender_id === user?.id,
        timestamp: m.created_at,
        status: m.read_at ? 'read' : 'delivered',
        type: m.message_type || 'text',
        sender_id: m.sender_id
      }));

      // We can't synchronously get supabase.auth.getUser() here in all runtimes; derive user id from outer scope when possible
      // Update isOwn properly if we have user in closure
      setMessages(formatted);
    } catch (err) {
      console.error('Failed to load messages for chat', chatId, err);
    }
  };

  // Subscribe to new messages for the selected chat
  useEffect(() => {
    let subscription = null;
    if (!selectedChat?.id) {
      return;
    }

    const chatId = selectedChat.id;

    const setup = async () => {
      // initial load
      await loadMessages(chatId);

      // realtime subscription
      subscription = supabase
        .channel(`chat_messages:${chatId}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` }, (payload) => {
          const m = payload.new;
          const item = {
            id: m.id,
            message: m.content,
            isOwn: m.sender_id === user?.id,
            timestamp: m.created_at,
            status: m.read_at ? 'read' : 'delivered',
            type: m.message_type || 'text',
            sender_id: m.sender_id
          };
          setMessages(prev => [...prev, item]);
        })
        .subscribe();
    };

    setup();

    return () => {
      try {
        if (subscription) subscription.unsubscribe();
      } catch (e) {
        // ignore
      }
    };
  }, [selectedChat]);

  const sendMessage = () => {
    if (!newMessage.trim() || !selectedChat) return;

    const payload = {
      chat_id: selectedChat.id,
      content: newMessage.trim(),
      sender_id: user?.id || null,
      message_type: 'text',
      school_id: user?.school_id || null
    };

    setNewMessage('');

    (async () => {
      try {
        const { data, error } = await supabase.from('messages').insert([payload]).select().single();
        if (error) throw error;
        // optimistic UI: message will be added via realtime subscription; optionally append now
      } catch (err) {
        console.error('Failed to send message', err);
      }
    })();
  };

  const startRecording = () => {
    setIsRecording(true);
    // Simulate recording
    setTimeout(() => {
      setIsRecording(false);
      setNewMessage("This is a voice message transcription");
    }, 3000);
  };

  return (
    <GlassCard className="p-0 overflow-hidden h-[600px]">
      <div className="grid grid-cols-1 lg:grid-cols-3 h-full">
        {/* Chat List (DB-driven) */}
        <div className="border-r border-white/20">
          <ChatList
            onSelectChat={(chat) => {
              setSelectedChat(chat);
              setMessages([]);
            }}
            selectedChatId={selectedChat?.id}
          />
        </div>

        {/* Chat Area */}
        <div className="lg:col-span-2 flex flex-col">
          {selectedChat ? (
            <>
              <div className="p-4 border-b border-white/20 bg-white/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      selectedChat.type === 'emergency' 
                        ? 'bg-red-100 text-red-600' 
                        : 'bg-gradient-to-br from-blue-100 to-purple-100'
                    }`}>
                      {selectedChat.avatar}
                    </div>
                    <div>
                      <h4 className="font-semibold">{selectedChat.name}</h4>
                      <p className="text-xs text-gray-500 flex items-center">
                        <span className={`w-2 h-2 rounded-full mr-1 ${
                          selectedChat.status === 'online' ? 'bg-green-500' : 'bg-gray-400'
                        }`} />
                        {selectedChat.status === 'online' ? 'Online' : 'Offline'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button variant="ghost" size="sm">
                      <Phone className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <VideoIcon className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-gradient-to-b from-white/30 to-white/10">
                {messages.length === 0 && (
                  <div className="text-center text-gray-500 mt-8">
                    <MessageCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No messages yet</p>
                    <p className="text-sm">Start a conversation with {selectedChat.name}</p>
                  </div>
                )}
                {messages.map(message => (
                  <MessageBubble key={message.id} {...message} />
                ))}
              </div>

              <div className="p-4 border-t border-white/20 bg-white/50">
                <div className="flex items-center space-x-2">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-gray-500 hover:text-gray-700 transition-all hover:scale-110"
                  >
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-gray-500 hover:text-gray-700 transition-all hover:scale-110"
                  >
                    <Image className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className={`text-gray-500 hover:text-gray-700 transition-all hover:scale-110 ${
                      isRecording ? 'text-red-500 animate-pulse' : ''
                    }`}
                    onClick={startRecording}
                  >
                    <Mic className="h-4 w-4" />
                  </Button>
                  <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 rounded-full"
                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  />
                  <Button 
                    onClick={sendMessage}
                    className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 transition-all duration-300 hover:scale-110 rounded-full"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <MessageCircle className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium">Select a conversation</p>
                <p className="text-sm">Choose a chat to start messaging</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </GlassCard>
  );
};

// Enhanced Academic Performance Component
const AcademicPerformance = ({ children }) => {
  const [selectedChild, setSelectedChild] = useState(null);
  const [subjects, setSubjects] = useState([]);

  useEffect(() => {
    if (children.length > 0) {
      setSelectedChild(children[0]);
      // Mock academic data
      setSubjects([
        { name: 'Mathematics', grade: 'A', score: 92, trend: 'up', assignments: 8, completed: 7 },
        { name: 'Science', grade: 'A-', score: 88, trend: 'up', assignments: 6, completed: 6 },
        { name: 'English', grade: 'B+', score: 85, trend: 'stable', assignments: 5, completed: 4 },
        { name: 'History', grade: 'A', score: 91, trend: 'up', assignments: 4, completed: 4 },
        { name: 'Art', grade: 'A+', score: 96, trend: 'up', assignments: 3, completed: 3 }
      ]);
    }
  }, [children]);

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'up': return <ArrowUpRight className="h-4 w-4 text-green-500" />;
      case 'down': return <ArrowDownRight className="h-4 w-4 text-red-500" />;
      default: return <Minus className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <GlassCard className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold">Academic Performance</h3>
        <div className="flex items-center space-x-2">
          <select 
            className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={selectedChild?.id || ''}
            onChange={(e) => setSelectedChild(children.find(c => c.id === e.target.value))}
          >
            {children.map(child => (
              <option key={child.id} value={child.id}>{child.name}</option>
            ))}
          </select>
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Report
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Grades Overview */}
        <div>
          <h4 className="font-semibold mb-4">Subject Grades</h4>
          <div className="space-y-3">
            {subjects.map((subject, index) => (
              <div key={subject.name} className="flex items-center justify-between p-3 bg-white/50 rounded-lg transition-all hover:scale-105">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
                    <BookOpen className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium">{subject.name}</p>
                    <p className="text-sm text-gray-600">
                      {subject.completed}/{subject.assignments} assignments
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center space-x-2">
                    {getTrendIcon(subject.trend)}
                    <span className="text-lg font-bold">{subject.grade}</span>
                  </div>
                  <p className="text-sm text-gray-600">{subject.score}%</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Performance Charts */}
        <div>
          <h4 className="font-semibold mb-4">Performance Trend</h4>
          <div className="space-y-6">
            <AnimatedLineChart 
              data={[
                { label: 'Week 1', value: 85 },
                { label: 'Week 2', value: 88 },
                { label: 'Week 3', value: 82 },
                { label: 'Week 4', value: 90 },
                { label: 'Week 5', value: 92 }
              ]}
              color="#10b981"
              height={120}
              title="Mathematics Progress"
            />
            <AnimatedBarChart 
              data={subjects.map(s => ({ label: s.name.substring(0, 3), value: s.score }))}
              color="#3b82f6"
              height={120}
              title="Subject Scores"
            />
          </div>
        </div>
      </div>

      {/* Upcoming Tests */}
      <div className="mt-6">
        <h4 className="font-semibold mb-4">Upcoming Assessments</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { subject: 'Mathematics', type: 'Test', date: '2024-01-15', priority: 'high' },
            { subject: 'Science', type: 'Project', date: '2024-01-18', priority: 'medium' },
            { subject: 'English', type: 'Essay', date: '2024-01-20', priority: 'low' }
          ].map(test => (
            <GlassCard key={test.subject} className="p-4 hover:scale-105 transition-all">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{test.subject}</p>
                  <p className="text-sm text-gray-600">{test.type}</p>
                </div>
                <Badge variant={
                  test.priority === 'high' ? 'destructive' : 
                  test.priority === 'medium' ? 'secondary' : 'outline'
                }>
                  {new Date(test.date).toLocaleDateString()}
                </Badge>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </GlassCard>
  );
};

// Enhanced Transport Tracking Component
const TransportTracking = ({ children }) => {
  const [activeTrips, setActiveTrips] = useState([
    {
      id: 1,
      childName: 'Sarah Johnson',
      busNumber: 'BUS-001',
      driver: 'John Smith',
      status: 'on_way',
      estimatedArrival: '08:15 AM',
      currentLocation: '2.3 km away',
      speed: '35 km/h',
      latitude: -1.2921,
      longitude: 36.8219
    },
    {
      id: 2,
      childName: 'Mike Johnson',
      busNumber: 'BUS-002',
      driver: 'Jane Doe',
      status: 'at_school',
      estimatedArrival: 'Arrived',
      currentLocation: 'At school',
      speed: '0 km/h',
      latitude: -1.2920,
      longitude: 36.8218
    }
  ]);

  return (
    <GlassCard className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold">Live Transport Tracking</h3>
        <Button variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Live Map View */}
        <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-4">
          <h4 className="font-semibold mb-4">Live Map</h4>
          <div className="relative h-64 bg-white rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center">
            <Map className="h-12 w-12 text-gray-400" />
            <div className="absolute top-4 left-4 bg-white px-3 py-2 rounded-lg shadow-lg">
              <p className="text-sm font-medium">School Location</p>
              <p className="text-xs text-gray-600">Main Campus</p>
            </div>
            
            {/* Bus Markers */}
            {activeTrips.map(trip => (
              <div
                key={trip.id}
                className={`absolute w-3 h-3 rounded-full animate-pulse ${
                  trip.status === 'on_way' ? 'bg-green-500' : 'bg-blue-500'
                }`}
                style={{
                  left: `${50 + (Math.random() * 30 - 15)}%`,
                  top: `${50 + (Math.random() * 30 - 15)}%`
                }}
              >
                <div className="relative">
                  <div className="absolute -left-16 -top-8 bg-white px-2 py-1 rounded-lg shadow-lg text-xs whitespace-nowrap">
                    {trip.busNumber}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Trip Details */}
        <div>
          <h4 className="font-semibold mb-4">Active Trips</h4>
          <div className="space-y-4">
            {activeTrips.map(trip => (
              <GlassCard key={trip.id} className="p-4 hover:scale-105 transition-all">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${
                      trip.status === 'on_way' ? 'bg-green-500 animate-pulse' : 'bg-blue-500'
                    }`} />
                    <div>
                      <p className="font-semibold">{trip.childName}</p>
                      <p className="text-sm text-gray-600">{trip.busNumber}</p>
                    </div>
                  </div>
                  <Badge variant={
                    trip.status === 'on_way' ? 'default' : 
                    trip.status === 'at_school' ? 'secondary' : 'outline'
                  }>
                    {trip.status === 'on_way' ? 'On the way' : 'Arrived'}
                  </Badge>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Driver</p>
                    <p className="font-medium">{trip.driver}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">ETA</p>
                    <p className="font-medium">{trip.estimatedArrival}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Location</p>
                    <p className="font-medium">{trip.currentLocation}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Speed</p>
                    <p className="font-medium">{trip.speed}</p>
                  </div>
                </div>

                {trip.status === 'on_way' && (
                  <div className="mt-3">
                    <Progress value={65} className="h-2" />
                    <p className="text-xs text-gray-600 mt-1">65% of journey completed</p>
                  </div>
                )}
              </GlassCard>
            ))}
          </div>
        </div>
      </div>
    </GlassCard>
  );
};

// Enhanced Parent Dashboard with All Features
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
  const [selectedTab, setSelectedTab] = useState('overview');
  const [darkMode, setDarkMode] = useState(false);
  const [voiceAssistant, setVoiceAssistant] = useState(false);
  const [realTimeData, setRealTimeData] = useState({
    lastUpdate: new Date(),
    activeTrips: 3,
    onlineVehicles: 8,
    systemStatus: 'operational',
    weather: 'sunny',
    temperature: 24
  });
  const { loading: statsLoading, stats, refresh } = useDashboardData(user?.school_id);

  const [parentStats, setParentStats] = useState(() => ({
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
  }));

  // Mock data initialization
  useEffect(() => {
    const initializeData = async () => {
      setLoading(true);
      try {
        // Load children for this parent (students where parent_id equals current user id)
        if (user?.id) {
          const { data: myChildren, error: childrenError } = await supabase
            .from('students')
            .select('id, name, grade, class, route:route_id(id, name), attendance:attendance!attendance_student_id_fkey(date, status)')
            .eq('parent_id', user.id)
            .eq('school_id', user.school_id)
            .order('name');

          if (!childrenError && myChildren) {
            setChildren(myChildren.map(c => ({
              id: c.id,
              name: c.name,
              grade: c.grade,
              class: c.class || c.class_name || '',
              route: c.route || null,
              attendance: (c.attendance || []).slice(0, 5)
            })));
          }

          // Load recent attendance for these children (last 7 days)
          const today = new Date();
          const sevenAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
          const { data: recentAttendance, error: attError } = await supabase
            .from('attendance')
            .select('id, student_id, status, date, student:student_id(name)')
            .eq('school_id', user.school_id)
            .gte('date', sevenAgo)
            .order('date', { ascending: false })
            .limit(20);

          if (!attError && recentAttendance) {
            setAttendance(recentAttendance.map(a => ({
              id: a.id,
              student_name: a.student?.name || a.student_id,
              status: a.status,
              date: a.date
            })));
          }
        }
      } catch (err) {
        console.error('Error initializing parent dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    initializeData();
  }, []);

  // Map shared stats into parentStats and realTimeData
  useEffect(() => {
    if (!stats) return;

    setParentStats(prev => ({
      ...prev,
      totalChildren: stats.totalStudents || prev.totalChildren,
      presentToday: stats.presentToday || prev.presentToday,
      attendanceRate: stats.totalStudents > 0 ? Math.round((stats.presentToday / stats.totalStudents) * 100) : prev.attendanceRate,
      unreadNotifications: stats.unreadMessages || prev.unreadNotifications
    }));

    setRealTimeData(prev => ({
      ...prev,
      onlineVehicles: stats.onlineVehicles || prev.onlineVehicles,
      activeTrips: stats.activeRoutes || prev.activeTrips,
      lastUpdate: new Date()
    }));
  }, [stats]);

  const fetchData = async () => {
    setRefreshing(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    setRefreshing(false);
  };

  // Enhanced StatCard with advanced animations
  const StatCard = ({ title, value, icon: Icon, color = "blue", description, trend, onClick, delay = 0, glow = false }) => (
    <div 
      className="transform transition-all duration-700 ease-out hover:scale-105"
      style={{ 
        transitionDelay: `${delay}ms`,
        animation: 'float 6s ease-in-out infinite'
      }}
    >
      <GlassCard className="p-6 cursor-pointer hover:shadow-2xl" onClick={onClick} glow={glow} delay={delay}>
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
            <p className="text-3xl font-bold text-gray-900 mb-2">{value}</p>
            {description && (
              <p className="text-sm text-gray-500">{description}</p>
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
                <span className="text-xs text-gray-500 ml-2">from last week</span>
              </div>
            )}
          </div>
          <div className={`w-14 h-14 rounded-xl bg-${color}-100 flex items-center justify-center ml-4 shadow-inner relative overflow-hidden`}>
            <Icon className={`h-7 w-7 text-${color}-600 relative z-10`} />
            <div className={`absolute inset-0 bg-gradient-to-br from-${color}-200 to-${color}-100 opacity-50`} />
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
          <p className="text-gray-400 text-sm">Setting up real-time monitoring</p>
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
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4 text-purple-500" />
                <span className="text-sm">Last updated: {realTimeData.lastUpdate.toLocaleTimeString()}</span>
              </div>
            </div>
            <WeatherWidget 
              temperature={realTimeData.temperature}
              condition={realTimeData.weather}
            />
          </div>
        </GlassCard>

        {/* Emergency Alerts */}
        <div className="mb-6">
          <EmergencyAlertSystem />
        </div>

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
            glow={parentStats.pendingPayments > 0}
          />
          
          <StatCard
            title="Rewards"
            value={parentStats.rewardsPoints}
            description="Points available"
            icon={Gift}
            color="purple"
            trend={8.7}
            delay={300}
          />
        </div>

        {/* Main Content Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 rounded-2xl p-1 glass-effect">
            <TabsTrigger value="overview" className="rounded-xl transition-all duration-300">
              <Sparkles className="h-4 w-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="tracking" className="rounded-xl transition-all duration-300">
              <MapPin className="h-4 w-4 mr-2" />
              Live Tracking
            </TabsTrigger>
            <TabsTrigger value="communication" className="rounded-xl transition-all duration-300">
              <MessageCircle className="h-4 w-4 mr-2" />
              Communication
            </TabsTrigger>
            <TabsTrigger value="academics" className="rounded-xl transition-all duration-300">
              <GraduationCap className="h-4 w-4 mr-2" />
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
                    <div key={child.id} className="flex items-center justify-between p-3 bg-white/50 rounded-lg transition-all hover:scale-105">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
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
                    <div key={record.id} className="flex items-center justify-between text-sm p-2 rounded-lg hover:bg-white/50 transition-all">
                      <span>{record.student_name} was {record.status}</span>
                      <span className="text-gray-500">
                        {new Date(record.date).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </div>

            {/* Quick Actions */}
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

          {/* Live Tracking Tab */}
          <TabsContent value="tracking" className="space-y-6">
            <TransportTracking children={children} />
          </TabsContent>

          {/* Communication Tab */}
          <TabsContent value="communication" className="space-y-6">
            <CommunicationPanel />
          </TabsContent>

          {/* Academics Tab */}
          <TabsContent value="academics" className="space-y-6">
            <AcademicPerformance children={children} />
          </TabsContent>
        </Tabs>
      </div>

      <style jsx>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(1deg); }
        }
        
        @keyframes glow {
          0%, 100% { box-shadow: 0 0 20px rgba(59, 130, 246, 0.5); }
          50% { box-shadow: 0 0 40px rgba(59, 130, 246, 0.8); }
        }
        
        @keyframes messageIn {
          0% { transform: translateY(20px); opacity: 0; }
          100% { transform: translateY(0); opacity: 1; }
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
        
        .glow-animation {
          animation: glow 2s ease-in-out infinite;
        }
        
        .animate-message-in {
          animation: messageIn 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default ParentDashboard;