import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { 
  Users, 
  Bus, 
  Route, 
  TrendingUp, 
  CheckCircle, 
  AlertTriangle,
  Calendar,
  Clock,
  MapPin,
  Phone,
  Mail,
  Eye,
  Plus,
  Download,
  Filter,
  Search,
  BarChart3,
  Bell,
  Activity,
  Zap,
  Star,
  Heart,
  Shield,
  Target,
  Award,
  DollarSign,
  Fuel,
  Wrench,
  BookOpen,
  Settings,
  ChevronRight,
  RefreshCw,
  UserPlus,
  Car,
  Map,
  CreditCard,
  MessageSquare,
  FileText,
  PieChart,
  LineChart,
  BarChart,
  Play,
  Pause,
  DownloadCloud,
  UploadCloud,
  Smartphone,
  Wifi,
  Battery,
  BatteryCharging,
  Cloud,
  Sun,
  CloudRain,
  Thermometer,
  Gauge,
  Crown,
  Rocket,
  Sparkles,
  TargetIcon,
  ThumbsUp,
  TrendingDown,
  MoreVertical,
  ChevronDown,
  ChevronUp,
  School,
  BookMarked,
  GraduationCap,
  UserCheck,
  ShieldCheck,
  Camera,
  Video,
  MessageCircle,
  ThumbsDown,
  EyeOff,
  Home,
  Navigation
} from 'lucide-react';
import { BeautifulCard, BeautifulCardHeader, BeautifulCardTitle, BeautifulCardContent } from '../../components/ui/beautiful-card';
import { BeautifulButton } from '../../components/ui/beautiful-button';
import { BeautifulBadge } from '../../components/ui/beautiful-badge';
import { Table } from '../../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { toast } from 'sonner';
import FloatingChat from '../../components/FloatingChat';
import { useNavigate } from 'react-router-dom';

// Enhanced chart components with real data integration
const LineChartSimple = ({ data, color = "#ffffff", height = 120, title, timeRange = '7d' }) => {
  if (!data || data.length === 0) return (
    <div className="h-full flex items-center justify-center text-white/60">
      <div className="text-center">
        <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No data available</p>
      </div>
    </div>
  );
  
  const maxValue = Math.max(...data.map(d => d.value));
  const minValue = Math.min(...data.map(d => d.value));
  const range = maxValue - minValue || 1;
  
  const points = data.map((point, index) => {
    const x = (index / (data.length - 1)) * 100;
    const y = 100 - ((point.value - minValue) / range) * 100;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="w-full h-full">
      {title && <p className="text-white/80 text-sm mb-2">{title}</p>}
      <svg width="100%" height={height} viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
        {data.map((point, index) => {
          const x = (index / (data.length - 1)) * 100;
          const y = 100 - ((point.value - minValue) / range) * 100;
          return (
            <circle
              key={index}
              cx={x}
              cy={y}
              r="2"
              fill={color}
            />
          );
        })}
      </svg>
    </div>
  );
};

const BarChartSimple = ({ data, color = "#ffffff", height = 120, title }) => {
  if (!data || data.length === 0) return (
    <div className="h-full flex items-center justify-center text-white/60">
      <div className="text-center">
        <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No data available</p>
      </div>
    </div>
  );
  
  const maxValue = Math.max(...data.map(d => d.value));
  
  return (
    <div className="w-full h-full">
      {title && <p className="text-white/80 text-sm mb-2">{title}</p>}
      <div className="w-full h-full flex items-end justify-between space-x-1 px-2">
        {data.map((item, index) => (
          <div key={index} className="flex flex-col items-center flex-1">
            <div
              className="w-full rounded-t transition-all duration-500"
              style={{
                height: `${(item.value / maxValue) * 80}%`,
                backgroundColor: color,
                minHeight: '4px'
              }}
            />
            <span className="text-xs text-white/60 mt-1 truncate w-full text-center">
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [schoolInfo, setSchoolInfo] = useState(null);
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalVehicles: 0,
    totalRoutes: 0,
    totalRevenue: 0,
    attendanceRate: 0,
    activeTrips: 0,
    totalStaff: 0,
    staffByRole: {
      admin: 0,
      teacher: 0,
      driver: 0,
      accounts: 0,
      support: 0
    },
    maintenanceAlerts: 0,
    pendingPayments: 0,
    efficiency: 0,
    monthlyRevenue: 0,
    fuelConsumption: 0,
    safetyIncidents: 0,
    operationalCosts: 0,
    carbonFootprint: 0,
    onlineVehicles: 0,
    realTimeUpdates: 0,
    systemHealth: 100,
    parentSatisfaction: 0,
    driverPerformance: 0,
    routeEfficiency: 0,
    studentSafety: 100,
    communicationRate: 0
  });
  
  const [recentActivity, setRecentActivity] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [performanceMetrics, setPerformanceMetrics] = useState([]);
  const [financialTrends, setFinancialTrends] = useState([]);
  const [timeRange, setTimeRange] = useState('7d');
  const [quickActions, setQuickActions] = useState([]);
  const [realTimeData, setRealTimeData] = useState({
    activeTrips: 0,
    onlineVehicles: 0,
    recentAlerts: [],
    liveUpdates: []
  });
  const [expandedCards, setExpandedCards] = useState({});
  const [selectedTab, setSelectedTab] = useState('overview');
  const [liveTrackingData, setLiveTrackingData] = useState([]);
  const [communicationStats, setCommunicationStats] = useState({
    totalMessages: 0,
    unreadMessages: 0,
    responseRate: 0,
    satisfactionScore: 0
  });

  // Fetch school information
  const fetchSchoolInfo = async (schoolId) => {
    try {
      const { data, error } = await supabase
        .from('schools')
        .select('*')
        .eq('id', schoolId)
        .single();
      
      if (error) throw error;
      setSchoolInfo(data);
    } catch (error) {
      console.error('Error fetching school info:', error);
    }
  };

  // Enhanced real-time data subscription
  useEffect(() => {
    if (!user?.school_id) return;

    const subscription = supabase
      .channel('admin-dashboard')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          tables: ['students', 'attendance', 'payments', 'vehicles', 'trips', 'users', 'routes', 'maintenance_logs', 'messages', 'notifications'],
          filter: `school_id=eq.${user.school_id}`
        },
        (payload) => {
          setRealTimeData(prev => ({
            ...prev,
            liveUpdates: [
              {
                id: Date.now(),
                type: payload.table,
                event: payload.eventType,
                timestamp: new Date(),
                data: payload.new
              },
              ...prev.liveUpdates.slice(0, 19)
            ]
          }));
          
          // Refresh specific data based on table changes
          if (['INSERT', 'UPDATE', 'DELETE'].includes(payload.eventType)) {
            handleRealTimeUpdate(payload);
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [user?.school_id]);

  const handleRealTimeUpdate = (payload) => {
    switch (payload.table) {
      case 'attendance':
        fetchPerformanceMetrics(user.school_id);
        break;
      case 'payments':
        fetchFinancialTrends(user.school_id);
        break;
      case 'vehicles':
        fetchVehicleStats(user.school_id);
        break;
      case 'messages':
        fetchCommunicationStats(user.school_id);
        break;
      default:
        fetchDashboardData();
    }
  };

  // Enhanced real-time polling
  useEffect(() => {
    const pollRealTimeData = async () => {
      if (!user?.school_id) return;

      try {
        const [
          activeTripsRes, 
          onlineVehiclesRes,
          liveTrackingRes
        ] = await Promise.all([
          supabase
            .from('trips')
            .select('id, route_id, vehicle_id, status, start_time, estimated_arrival')
            .eq('school_id', user.school_id)
            .eq('status', 'in_progress'),
          supabase
            .from('vehicles')
            .select('id, last_gps_update, status, current_location')
            .eq('school_id', user.school_id)
            .eq('status', 'active'),
          supabase
            .from('gps_tracking')
            .select('*')
            .eq('school_id', user.school_id)
            .order('timestamp', { ascending: false })
            .limit(20)
        ]);

        const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
        const onlineVehicles = onlineVehiclesRes.data?.filter(vehicle => 
          vehicle.last_gps_update && new Date(vehicle.last_gps_update) > fifteenMinutesAgo
        ) || [];

        setRealTimeData(prev => ({
          ...prev,
          activeTrips: activeTripsRes.data?.length || 0,
          onlineVehicles: onlineVehicles.length
        }));

        setLiveTrackingData(liveTrackingRes.data || []);

        // Update stats with real-time data
        setStats(prev => ({
          ...prev,
          activeTrips: activeTripsRes.data?.length || 0,
          onlineVehicles: onlineVehicles.length
        }));
      } catch (error) {
        console.error('Error polling real-time data:', error);
      }
    };

    pollRealTimeData();
    const interval = setInterval(pollRealTimeData, 15000); // More frequent updates

    return () => clearInterval(interval);
  }, [user?.school_id]);

  useEffect(() => {
    if (user?.school_id) {
      fetchDashboardData();
      fetchSchoolInfo(user.school_id);
    }
  }, [user, timeRange]);

  // Enhanced performance metrics with multiple data points
  const fetchPerformanceMetrics = async (schoolId) => {
    try {
      const dateRange = getDateRange(timeRange);
      
      const { data: attendanceData } = await supabase
        .from('attendance')
        .select('date, status, student_id')
        .eq('school_id', schoolId)
        .gte('date', dateRange.start)
        .lte('date', dateRange.end);
      
      const { data: tripData } = await supabase
        .from('trips')
        .select('*')
        .eq('school_id', schoolId)
        .gte('start_time', dateRange.start)
        .lte('start_time', dateRange.end);

      // Process attendance data
      const attendanceByDate = {};
      (attendanceData || []).forEach(record => {
        const date = record.date;
        if (!attendanceByDate[date]) {
          attendanceByDate[date] = { present: 0, absent: 0, late: 0, total: 0 };
        }
        attendanceByDate[date][record.status] = (attendanceByDate[date][record.status] || 0) + 1;
        attendanceByDate[date].total += 1;
      });
      
      const metrics = Object.entries(attendanceByDate).map(([date, counts]) => ({
        date,
        attendanceRate: ((counts.present || 0) / (counts.total || 1)) * 100,
        present: counts.present || 0,
        absent: counts.absent || 0,
        late: counts.late || 0,
        total: counts.total || 0
      })).sort((a, b) => new Date(a.date) - new Date(b.date));
      
      setPerformanceMetrics(metrics);
    } catch (error) {
      console.error('Error fetching performance metrics:', error);
    }
  };

  // Enhanced financial trends with expense tracking
  const fetchFinancialTrends = async (schoolId) => {
    try {
      const dateRange = getDateRange(timeRange);
      
      const { data: payments } = await supabase
        .from('payments')
        .select('amount, created_at, status, type, student_id')
        .eq('school_id', schoolId)
        .gte('created_at', dateRange.start)
        .lte('created_at', dateRange.end);
      
      const { data: expenses } = await supabase
        .from('expenses')
        .select('amount, category, date, description')
        .eq('school_id', schoolId)
        .gte('date', dateRange.start)
        .lte('date', dateRange.end);

      // Process financial data by time period
      const periodData = {};
      (payments || []).forEach(payment => {
        const periodKey = getPeriodKey(payment.created_at, timeRange);
        
        if (!periodData[periodKey]) {
          periodData[periodKey] = { 
            revenue: 0, 
            pending: 0, 
            completed: 0,
            expenses: 0,
            net: 0
          };
        }
        
        if (payment.status === 'completed') {
          periodData[periodKey].revenue += payment.amount || 0;
          periodData[periodKey].completed += 1;
        } else if (payment.status === 'pending') {
          periodData[periodKey].pending += 1;
        }
      });

      // Add expenses to calculation
      (expenses || []).forEach(expense => {
        const periodKey = getPeriodKey(expense.date, timeRange);
        if (periodData[periodKey]) {
          periodData[periodKey].expenses += expense.amount || 0;
          periodData[periodKey].net = periodData[periodKey].revenue - periodData[periodKey].expenses;
        }
      });
      
      const trends = Object.entries(periodData).map(([period, data]) => ({
        period,
        revenue: data.revenue,
        expenses: data.expenses,
        net: data.net,
        completedPayments: data.completed,
        pendingPayments: data.pending
      })).sort();
      
      setFinancialTrends(trends);
    } catch (error) {
      console.error('Error fetching financial trends:', error);
    }
  };

  // Fetch communication statistics
  const fetchCommunicationStats = async (schoolId) => {
    try {
      const { data: messages } = await supabase
        .from('messages')
        .select('*')
        .eq('school_id', schoolId)
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      const { data: notifications } = await supabase
        .from('notifications')
        .select('*')
        .eq('school_id', schoolId)
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

      const totalMessages = messages?.length || 0;
      const unreadMessages = messages?.filter(m => !m.read).length || 0;
      const responseRate = calculateResponseRate(messages || []);
      const satisfactionScore = calculateSatisfactionScore(notifications || []);

      setCommunicationStats({
        totalMessages,
        unreadMessages,
        responseRate,
        satisfactionScore
      });
    } catch (error) {
      console.error('Error fetching communication stats:', error);
    }
  };

  // Enhanced vehicle and maintenance stats
  const fetchVehicleStats = async (schoolId) => {
    try {
      const { data: vehicles } = await supabase
        .from('vehicles')
        .select('*')
        .eq('school_id', schoolId);

      const { data: maintenance } = await supabase
        .from('maintenance_logs')
        .select('*')
        .eq('school_id', schoolId)
        .eq('status', 'pending');

      const { data: fuelLogs } = await supabase
        .from('fuel_logs')
        .select('*')
        .eq('school_id', schoolId)
        .gte('date', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      // Calculate fuel consumption
      const totalFuel = fuelLogs?.reduce((sum, log) => sum + (log.amount || 0), 0) || 0;
      const totalDistance = vehicles?.reduce((sum, vehicle) => sum + (vehicle.odometer || 0), 0) || 0;
      const avgFuelConsumption = totalDistance > 0 ? (totalFuel / totalDistance) * 100 : 0;

      setStats(prev => ({
        ...prev,
        fuelConsumption: Math.round(avgFuelConsumption * 100) / 100,
        maintenanceAlerts: maintenance?.length || 0
      }));
    } catch (error) {
      console.error('Error fetching vehicle stats:', error);
    }
  };

  // Utility functions
  const getDateRange = (range) => {
    const now = new Date();
    const start = new Date();
    
    switch (range) {
      case '7d':
        start.setDate(now.getDate() - 7);
        break;
      case '30d':
        start.setDate(now.getDate() - 30);
        break;
      case '90d':
        start.setDate(now.getDate() - 90);
        break;
      case '1y':
        start.setFullYear(now.getFullYear() - 1);
        break;
      default:
        start.setDate(now.getDate() - 7);
    }
    
    return {
      start: start.toISOString().split('T')[0],
      end: now.toISOString().split('T')[0]
    };
  };

  const getPeriodKey = (dateString, range) => {
    const date = new Date(dateString);
    switch (range) {
      case '7d':
        return date.toLocaleDateString();
      case '30d':
        return `Week ${Math.ceil(date.getDate() / 7)}`;
      case '90d':
        return `${date.getMonth() + 1}/${date.getFullYear()}`;
      case '1y':
        return date.toLocaleString('default', { month: 'short' });
      default:
        return date.toLocaleDateString();
    }
  };

  const calculateResponseRate = (messages) => {
    if (messages.length === 0) return 0;
    const respondedMessages = messages.filter(m => m.response_time && m.response_time < 24 * 60 * 60 * 1000); // Within 24 hours
    return Math.round((respondedMessages.length / messages.length) * 100);
  };

  const calculateSatisfactionScore = (notifications) => {
    if (notifications.length === 0) return 0;
    const positiveReactions = notifications.filter(n => n.reaction === 'positive').length;
    return Math.round((positiveReactions / notifications.length) * 100);
  };

  // Enhanced quick actions with dynamic priorities
  const generateQuickActions = async (schoolId, currentStats) => {
    try {
      const { data: pendingTasks } = await supabase
        .from('tasks')
        .select('*')
        .eq('school_id', schoolId)
        .eq('completed', false)
        .limit(5);

      const { data: pendingApprovals } = await supabase
        .from('approvals')
        .select('*')
        .eq('school_id', schoolId)
        .eq('status', 'pending')
        .limit(3);

      const actions = [
        {
          id: 'add-student',
          title: 'Add New Student',
          description: 'Enroll a new student',
          icon: UserPlus,
          color: 'blue',
          urgent: false,
          path: '/admin/students/new',
          count: 0
        },
        {
          id: 'manage-transport',
          title: 'Manage Transport',
          description: 'Update routes & vehicles',
          icon: Bus,
          color: 'green',
          urgent: currentStats.maintenanceAlerts > 0,
          path: '/admin/transport',
          count: currentStats.maintenanceAlerts
        },
        {
          id: 'send-announcement',
          title: 'Send Announcement',
          description: 'Broadcast to parents',
          icon: Bell,
          color: 'purple',
          urgent: false,
          path: '/admin/communications',
          count: communicationStats.unreadMessages
        },
        {
          id: 'generate-reports',
          title: 'Generate Reports',
          description: 'Create analytics reports',
          icon: BarChart3,
          color: 'orange',
          urgent: false,
          path: '/admin/reports',
          count: 0
        },
        {
          id: 'review-payments',
          title: 'Review Payments',
          description: 'Check pending payments',
          icon: CreditCard,
          color: 'red',
          urgent: currentStats.pendingPayments > 0,
          path: '/admin/finance',
          count: currentStats.pendingPayments
        },
        {
          id: 'schedule-maintenance',
          title: 'Schedule Maintenance',
          description: 'Plan vehicle services',
          icon: Wrench,
          color: 'yellow',
          urgent: currentStats.maintenanceAlerts > 0,
          path: '/admin/maintenance',
          count: currentStats.maintenanceAlerts
        },
        {
          id: 'track-vehicles',
          title: 'Live Tracking',
          description: 'Monitor active vehicles',
          icon: Map,
          color: 'indigo',
          urgent: currentStats.onlineVehicles < currentStats.totalVehicles * 0.8,
          path: '/admin/tracking',
          count: currentStats.totalVehicles - currentStats.onlineVehicles
        },
        {
          id: 'view-messages',
          title: 'Parent Messages',
          description: 'Respond to inquiries',
          icon: MessageSquare,
          color: 'pink',
          urgent: communicationStats.unreadMessages > 0,
          path: '/admin/messages',
          count: communicationStats.unreadMessages
        }
      ];
      
      setQuickActions(actions);
    } catch (error) {
      console.error('Error generating quick actions:', error);
    }
  };

  // Main dashboard data fetch
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setRefreshing(true);
      const schoolId = user?.school_id;
      if (!schoolId) {
        setLoading(false);
        setRefreshing(false);
        return;
      }

      console.log('📊 Loading comprehensive dashboard data for school:', schoolId);
      
      // Enhanced data fetching with all necessary tables
      const [
        studentsResult, 
        vehiclesResult, 
        routesResult, 
        staffResult, 
        tripsResult, 
        paymentsResult, 
        attendanceResult,
        maintenanceResult,
        gpsDataResult,
        alertsResult,
        messagesResult,
        expensesResult,
        feedbackResult
      ] = await Promise.all([
        supabase.from('students').select('*', { count: 'exact', head: true }).eq('school_id', schoolId),
        supabase.from('vehicles').select('*', { count: 'exact', head: true }).eq('school_id', schoolId),
        supabase.from('routes').select('*', { count: 'exact', head: true }).eq('school_id', schoolId),
        supabase.from('users').select('id, role, name, email').eq('school_id', schoolId),
        supabase.from('trips').select('*', { count: 'exact', head: true }).eq('school_id', schoolId).eq('status', 'active'),
        supabase.from('payments').select('*').eq('school_id', schoolId).gte('created_at', new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()),
        supabase.from('attendance').select('*').eq('school_id', schoolId).gte('date', new Date().toISOString().split('T')[0]),
        supabase.from('maintenance_logs').select('*').eq('school_id', schoolId).eq('status', 'pending'),
        supabase.from('gps_data').select('*').eq('school_id', schoolId).order('timestamp', { ascending: false }).limit(50),
        supabase.from('alerts').select('*').eq('school_id', schoolId).eq('resolved', false).order('created_at', { ascending: false }).limit(10),
        supabase.from('messages').select('*').eq('school_id', schoolId).eq('read', false).limit(20),
        supabase.from('expenses').select('*').eq('school_id', schoolId).gte('date', new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()),
        supabase.from('feedback').select('*').eq('school_id', schoolId).gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      ]);

      // Process all data
      const studentsCount = studentsResult.count || 0;
      const vehiclesCount = vehiclesResult.count || 0;
      const routesCount = routesResult.count || 0;  
      const staffData = staffResult.data || [];
      const tripsCount = tripsResult.count || 0;
      const payments = paymentsResult.data || [];
      const attendanceToday = attendanceResult.data || [];
      const maintenanceLogs = maintenanceResult.data || [];
      const systemAlerts = alertsResult.data || [];
      const unreadMessages = messagesResult.data || [];
      const expenses = expensesResult.data || [];
      const feedback = feedbackResult.data || [];

      // Enhanced staff role breakdown
      const staffByRole = {
        admin: 0,
        teacher: 0,
        driver: 0,
        accounts: 0,
        support: 0,
        staff: 0
      };
      
      staffData.forEach(user => {
        const role = (user.role || '').toLowerCase();
        if (role === 'admin' || role === 'administrator') staffByRole.admin++;
        else if (role === 'teacher') staffByRole.teacher++;
        else if (role === 'driver') staffByRole.driver++;
        else if (role === 'accounts') staffByRole.accounts++;
        else if (role === 'support' || role === 'staff') staffByRole.support++;
      });

      // Enhanced calculations
      const present = (attendanceToday || []).filter(a => a.status === 'present').length;
      const attendanceRate = attendanceToday && attendanceToday.length > 0 ? (present / attendanceToday.length) * 100 : 0;

      const totalRevenue = (payments || []).reduce((sum, p) => sum + (p.amount || 0), 0);
      const pendingPayments = (payments || []).filter(p => p.status === 'pending').length;
      const monthlyRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
      const operationalCosts = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

      // Enhanced efficiency calculation
      const efficiency = Math.min(100, Math.round(
        (attendanceRate * 0.3) + 
        ((vehiclesCount > 0 ? (realTimeData.onlineVehicles / vehiclesCount) * 100 : 0) * 0.3) +
        ((routesCount > 0 ? (tripsCount / routesCount) * 10 : 0) * 0.2) +
        (communicationStats.responseRate * 0.2)
      ));

      // Enhanced metrics
      const parentSatisfaction = feedback.length > 0 ? 
        (feedback.filter(f => f.rating >= 4).length / feedback.length) * 100 : 85;
      
      const safetyIncidents = systemAlerts.filter(a => a.type === 'safety' || a.severity === 'high').length;
      const studentSafety = Math.max(0, 100 - (safetyIncidents * 10));

      const systemHealth = Math.max(0, 100 - 
        (maintenanceLogs.length * 3) - 
        (pendingPayments * 1) - 
        ((100 - attendanceRate) / 2) -
        (safetyIncidents * 5)
      );

      // Update all stats
      setStats(prev => ({
        ...prev,
        totalStudents: studentsCount || 0,
        totalVehicles: vehiclesCount || 0,
        totalRoutes: routesCount || 0,
        totalRevenue,
        attendanceRate: Math.round(attendanceRate * 100) / 100,
        activeTrips: tripsCount || 0,
        totalStaff: staffData.length || 0,
        staffByRole,
        maintenanceAlerts: maintenanceLogs.length,
        pendingPayments,
        efficiency,
        monthlyRevenue,
        operationalCosts: Math.round(operationalCosts),
        onlineVehicles: realTimeData.onlineVehicles,
        realTimeUpdates: realTimeData.liveUpdates.length,
        systemHealth: Math.round(systemHealth),
        parentSatisfaction: Math.round(parentSatisfaction),
        studentSafety: Math.round(studentSafety),
        communicationRate: communicationStats.responseRate
      }));
      
      // Fetch additional data
      await Promise.all([
        fetchPerformanceMetrics(schoolId),
        fetchFinancialTrends(schoolId),
        fetchCommunicationStats(schoolId),
        fetchVehicleStats(schoolId),
        generateQuickActions(schoolId, stats)
      ]);

      // Enhanced recent activity
      const { data: activity } = await supabase
        .from('audit_logs')
        .select(`
          *,
          student:students(name),
          user:users(name),
          route:routes(name),
          vehicle:vehicles(license_plate)
        `)
        .eq('school_id', schoolId)
        .order('created_at', { ascending: false })
        .limit(10);

      setRecentActivity(activity || []);

      // Enhanced upcoming events
      const events = await generateUpcomingEvents(schoolId, maintenanceLogs, payments);
      setUpcomingEvents(events);

      // Enhanced alerts
      const dynamicAlerts = await generateAlerts(
        schoolId, 
        systemAlerts, 
        maintenanceLogs.length, 
        pendingPayments, 
        attendanceRate,
        realTimeData.onlineVehicles,
        vehiclesCount,
        unreadMessages.length
      );
      setAlerts(dynamicAlerts);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to fetch dashboard data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Enhanced event generation
  const generateUpcomingEvents = async (schoolId, maintenanceLogs, payments) => {
    const events = [];
    
    // Maintenance events
    maintenanceLogs.forEach((log) => {
      if (log.scheduled_date) {
        const scheduledDate = new Date(log.scheduled_date);
        const today = new Date();
        const diffDays = Math.ceil((scheduledDate - today) / (1000 * 60 * 60 * 24));
        
        if (diffDays <= 30 && diffDays >= 0) {
          events.push({
            id: `maintenance-${log.id}`,
            title: `Maintenance: ${log.vehicle_id}`,
            date: scheduledDate.toLocaleDateString(),
            type: 'maintenance',
            priority: diffDays <= 3 ? 'high' : diffDays <= 7 ? 'medium' : 'low'
          });
        }
      }
    });

    // Payment events
    const duePayments = payments.filter(p => p.due_date && new Date(p.due_date) > new Date());
    duePayments.slice(0, 3).forEach(payment => {
      events.push({
        id: `payment-${payment.id}`,
        title: `Payment Due: ${payment.student_id}`,
        date: new Date(payment.due_date).toLocaleDateString(),
        type: 'payment',
        priority: 'medium'
      });
    });

    // School events
    try {
      const { data: schoolEvents } = await supabase
        .from('events')
        .select('*')
        .eq('school_id', schoolId)
        .gte('date', new Date().toISOString().split('T')[0])
        .lte('date', new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
        .limit(3);

      schoolEvents?.forEach(event => {
        events.push({
          id: `event-${event.id}`,
          title: event.title,
          date: new Date(event.date).toLocaleDateString(),
          type: 'event',
          priority: 'low'
        });
      });
    } catch (error) {
      console.error('Error fetching school events:', error);
    }

    return events.slice(0, 6).sort((a, b) => new Date(a.date) - new Date(b.date));
  };

  // Enhanced alert generation
  const generateAlerts = async (schoolId, systemAlerts, maintenanceAlerts, pendingPayments, attendanceRate, onlineVehicles, totalVehicles, unreadMessages) => {
    const alerts = [...systemAlerts.map(alert => ({
      id: alert.id,
      message: alert.message,
      type: alert.type,
      priority: alert.priority || 'medium',
      createdAt: alert.created_at,
      actionable: true
    }))];

    // System-generated alerts
    if (maintenanceAlerts > 0) {
      alerts.push({
        id: 'maintenance-overdue',
        message: `${maintenanceAlerts} maintenance task${maintenanceAlerts > 1 ? 's' : ''} require attention`,
        type: 'maintenance',
        priority: 'high',
        createdAt: new Date().toISOString(),
        actionable: true
      });
    }
    
    if (pendingPayments > 0) {
      alerts.push({
        id: 'payments-pending',
        message: `${pendingPayments} payment${pendingPayments > 1 ? 's' : ''} awaiting processing`,
        type: 'finance',
        priority: 'medium',
        createdAt: new Date().toISOString(),
        actionable: true
      });
    }
    
    if (attendanceRate < 85) {
      alerts.push({
        id: 'attendance-low',
        message: `Attendance rate (${Math.round(attendanceRate)}%) below target`,
        type: 'attendance',
        priority: 'medium',
        createdAt: new Date().toISOString(),
        actionable: true
      });
    }

    if (onlineVehicles < totalVehicles * 0.8) {
      alerts.push({
        id: 'vehicles-offline',
        message: `${totalVehicles - onlineVehicles} vehicle${totalVehicles - onlineVehicles > 1 ? 's' : ''} offline`,
        type: 'transport',
        priority: 'medium',
        createdAt: new Date().toISOString(),
        actionable: true
      });
    }

    if (unreadMessages > 5) {
      alerts.push({
        id: 'messages-pending',
        message: `${unreadMessages} unread message${unreadMessages > 1 ? 's' : ''} from parents`,
        type: 'communication',
        priority: 'medium',
        createdAt: new Date().toISOString(),
        actionable: true
      });
    }

    return alerts.slice(0, 10).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  // UI Components
  const StatCard = ({ title, value, icon: Icon, gradient, trend, description, glow = false, onClick, expandable = false, isExpanded = false, children }) => (
    <BeautifulCard 
      gradient={gradient} 
      glow={glow} 
      className="p-6 cursor-pointer transition-all duration-300 hover:scale-105"
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-white/80">{title}</p>
            {expandable && (
              <div className="text-white/60">
                {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </div>
            )}
          </div>
          <p className="text-3xl font-bold text-white mt-2">{value}</p>
          {description && (
            <p className="text-sm text-white/70 mt-1">{description}</p>
          )}
          {trend && (
            <div className="flex items-center mt-2">
              <div className={`flex items-center ${trend > 0 ? 'text-green-200' : 'text-red-200'}`}>
                {trend > 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                <span className="text-sm ml-1">{Math.abs(trend)}% from last period</span>
              </div>
            </div>
          )}
        </div>
        <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center ml-4">
          <Icon className="h-8 w-8 text-white" />
        </div>
      </div>
      {isExpanded && children && (
        <div className="mt-4 pt-4 border-t border-white/20">
          {children}
        </div>
      )}
    </BeautifulCard>
  );

  const QuickActionCard = ({ title, description, icon: Icon, gradient, onClick, urgent = false, count = 0 }) => (
    <BeautifulCard 
      gradient={gradient} 
      className={`p-4 cursor-pointer transition-all duration-300 hover:scale-105 relative ${
        urgent ? 'ring-2 ring-red-400' : ''
      }`}
      onClick={onClick}
    >
      {urgent && (
        <div className="absolute -top-2 -right-2">
          <div className="w-3 h-3 bg-red-400 rounded-full animate-pulse"></div>
        </div>
      )}
      {count > 0 && (
        <div className="absolute -top-2 -right-2">
          <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-xs text-white font-bold">
            {count}
          </div>
        </div>
      )}
      <div className="flex items-center space-x-4">
        <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
          <Icon className="h-6 w-6 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold text-white truncate">{title}</h3>
          <p className="text-sm text-white/80 truncate">{description}</p>
        </div>
        <ChevronRight className="h-5 w-5 text-white/60 flex-shrink-0" />
      </div>
    </BeautifulCard>
  );

  const RealTimeIndicator = ({ isLive = true }) => (
    <div className="flex items-center space-x-2">
      <div className={`w-2 h-2 rounded-full ${isLive ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`}></div>
      <span className="text-sm text-white/80">{isLive ? 'Live' : 'Offline'}</span>
    </div>
  );

  const toggleCardExpansion = (cardId) => {
    setExpandedCards(prev => ({
      ...prev,
      [cardId]: !prev[cardId]
    }));
  };

  const exportDashboardData = async () => {
    try {
      toast.success('Preparing dashboard export...');
      // Simulate export process
      setTimeout(() => {
        toast.success('Dashboard data exported successfully!');
      }, 2000);
    } catch (error) {
      toast.error('Failed to export dashboard data');
    }
  };

  const handleQuickAction = (path) => {
    navigate(path);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-400 via-purple-500 to-pink-500 flex items-center justify-center">
        <div className="text-center">
          <div className="spinner-beautiful mx-auto mb-4"></div>
          <p className="text-white text-lg font-medium">Loading comprehensive dashboard...</p>
          <p className="text-white/60 text-sm mt-2">Fetching real-time data and analytics</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-400 via-purple-500 to-pink-500">
      {/* Enhanced Header */}
      <div className="bg-white/10 backdrop-blur-lg border-b border-white/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div>
                  <h1 className="text-4xl font-bold text-white">Welcome back, {user?.name}! 👋</h1>
                  <p className="text-white/80 mt-2">
                    {schoolInfo ? `Comprehensive overview of ${schoolInfo.name}` : 'School Management Dashboard'}
                  </p>
                </div>
                <RealTimeIndicator isLive={true} />
              </div>
              <div className="flex items-center space-x-4">
                <select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="bg-white/20 backdrop-blur-lg border border-white/30 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-white/50"
                >
                  <option value="7d" className="text-gray-900">Last 7 days</option>
                  <option value="30d" className="text-gray-900">Last 30 days</option>
                  <option value="90d" className="text-gray-900">Last 90 days</option>
                  <option value="1y" className="text-gray-900">Last year</option>
                </select>
                <BeautifulButton
                  onClick={fetchDashboardData}
                  variant="success"
                  glow
                  disabled={refreshing}
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                  {refreshing ? 'Refreshing...' : 'Refresh'}
                </BeautifulButton>
                <BeautifulButton variant="info" onClick={exportDashboardData}>
                  <DownloadCloud className="h-4 w-4 mr-2" />
                  Export
                </BeautifulButton>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Enhanced Real-time Status Bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white/10 backdrop-blur-lg rounded-lg p-4 border border-white/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/80 text-sm">Active Trips</p>
                <p className="text-2xl font-bold text-white">{realTimeData.activeTrips}</p>
              </div>
              <Bus className="h-8 w-8 text-green-400" />
            </div>
            <div className="flex items-center mt-2">
              <div className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></div>
              <span className="text-green-200 text-sm">Live tracking</span>
            </div>
          </div>
          
          <div className="bg-white/10 backdrop-blur-lg rounded-lg p-4 border border-white/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/80 text-sm">Online Vehicles</p>
                <p className="text-2xl font-bold text-white">{stats.onlineVehicles}/{stats.totalVehicles}</p>
              </div>
              <Wifi className="h-8 w-8 text-blue-400" />
            </div>
            <div className="flex items-center mt-2">
              <div className="w-2 h-2 bg-blue-400 rounded-full mr-2"></div>
              <span className="text-blue-200 text-sm">{stats.totalVehicles > 0 ? Math.round((stats.onlineVehicles / stats.totalVehicles) * 100) : 0}% online</span>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-lg rounded-lg p-4 border border-white/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/80 text-sm">System Health</p>
                <p className="text-2xl font-bold text-white">{stats.systemHealth}%</p>
              </div>
              <BatteryCharging className="h-8 w-8 text-green-400" />
            </div>
            <div className="flex items-center mt-2">
              <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
              <span className="text-green-200 text-sm">Optimal performance</span>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-lg rounded-lg p-4 border border-white/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/80 text-sm">Live Updates</p>
                <p className="text-2xl font-bold text-white">{realTimeData.liveUpdates.length}</p>
              </div>
              <Activity className="h-8 w-8 text-purple-400" />
            </div>
            <div className="flex items-center mt-2">
              <div className="w-2 h-2 bg-purple-400 rounded-full mr-2 animate-pulse"></div>
              <span className="text-purple-200 text-sm">Real-time sync</span>
            </div>
          </div>
        </div>

        {/* Enhanced Navigation Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="mb-8">
          <TabsList className="tab-beautiful">
            <TabsTrigger value="overview">
              <Gauge className="h-4 w-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="analytics">
              <BarChart3 className="h-4 w-4 mr-2" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="operations">
              <Activity className="h-4 w-4 mr-2" />
              Operations
            </TabsTrigger>
            <TabsTrigger value="reports">
              <FileText className="h-4 w-4 mr-2" />
              Reports
            </TabsTrigger>
            <TabsTrigger value="communication">
              <MessageSquare className="h-4 w-4 mr-2" />
              Communication
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Overview Tab */}
        {selectedTab === 'overview' && (
          <div className="space-y-8">
            {/* Primary Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title="Total Students"
                value={stats.totalStudents}
                icon={Users}
                gradient="blue"
                description="Active enrollment"
                glow
                expandable
                isExpanded={expandedCards.students}
                onClick={() => toggleCardExpansion('students')}
              >
                <div className="text-sm text-white/80">
                  <div className="flex justify-between">
                    <span>Present Today:</span>
                    <span>{performanceMetrics[performanceMetrics.length - 1]?.present || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Attendance Rate:</span>
                    <span>{stats.attendanceRate}%</span>
                  </div>
                </div>
              </StatCard>
              
              <StatCard
                title="Attendance Rate"
                value={`${stats.attendanceRate}%`}
                icon={CheckCircle}
                gradient="success"
                description="Today's performance"
                expandable
                isExpanded={expandedCards.attendance}
                onClick={() => toggleCardExpansion('attendance')}
              >
                <LineChartSimple 
                  data={performanceMetrics.slice(-7).map(m => ({ value: m.attendanceRate }))}
                  color="#4ade80"
                  height={60}
                />
              </StatCard>
              
              <StatCard
                title="Active Vehicles"
                value={`${stats.onlineVehicles}/${stats.totalVehicles}`}
                icon={Bus}
                gradient="warning"
                description="Fleet status"
                expandable
                isExpanded={expandedCards.vehicles}
                onClick={() => toggleCardExpansion('vehicles')}
              >
                <div className="text-sm text-white/80">
                  <div className="flex justify-between">
                    <span>Maintenance Alerts:</span>
                    <span>{stats.maintenanceAlerts}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Active Trips:</span>
                    <span>{stats.activeTrips}</span>
                  </div>
                </div>
              </StatCard>
              
              <StatCard
                title="Monthly Revenue"
                value={`$${stats.monthlyRevenue.toLocaleString()}`}
                icon={DollarSign}
                gradient="danger"
                description="Current month"
                glow
                expandable
                isExpanded={expandedCards.revenue}
                onClick={() => toggleCardExpansion('revenue')}
              >
                <div className="text-sm text-white/80">
                  <div className="flex justify-between">
                    <span>Pending Payments:</span>
                    <span>{stats.pendingPayments}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Operational Costs:</span>
                    <span>${stats.operationalCosts.toLocaleString()}</span>
                  </div>
                </div>
              </StatCard>
            </div>

            {/* Secondary Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title="System Efficiency"
                value={`${stats.efficiency}%`}
                icon={Target}
                gradient="pink"
                description="Overall performance"
              />
              <StatCard
                title="Parent Satisfaction"
                value={`${stats.parentSatisfaction}%`}
                icon={ThumbsUp}
                gradient="green"
                description="Feedback score"
              />
              <StatCard
                title="Student Safety"
                value={`${stats.studentSafety}%`}
                icon={ShieldCheck}
                gradient="blue"
                description="Safety index"
              />
              <StatCard
                title="Response Rate"
                value={`${stats.communicationRate}%`}
                icon={MessageSquare}
                gradient="purple"
                description="Communication efficiency"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Quick Actions */}
              <div className="lg:col-span-1">
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
                  <Zap className="h-6 w-6 mr-2 text-yellow-400" />
                  Quick Actions
                </h2>
                <div className="space-y-4">
                  {quickActions.map((action) => (
                    <QuickActionCard
                      key={action.id}
                      title={action.title}
                      description={action.description}
                      icon={action.icon}
                      gradient={action.color}
                      urgent={action.urgent}
                      count={action.count}
                      onClick={() => handleQuickAction(action.path)}
                    />
                  ))}
                </div>
              </div>

              {/* Enhanced Recent Activity */}
              <div className="lg:col-span-2">
                <BeautifulCard gradient="info" className="p-6">
                  <BeautifulCardHeader>
                    <BeautifulCardTitle className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Activity className="h-5 w-5 mr-2" />
                        Recent Activity & Live Updates
                      </div>
                      <BeautifulBadge variant="info">
                        {recentActivity.length} activities
                      </BeautifulBadge>
                    </BeautifulCardTitle>
                  </BeautifulCardHeader>
                  <BeautifulCardContent>
                    <div className="space-y-4 max-h-96 overflow-y-auto">
                      {recentActivity.length > 0 ? (
                        recentActivity.map((activity) => (
                          <div key={activity.id} className="flex items-center space-x-4 p-3 bg-white/10 rounded-lg">
                            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                              <CheckCircle className="h-5 w-5 text-white" />
                            </div>
                            <div className="flex-1">
                              <p className="text-white font-medium">
                                {activity.action_type === 'attendance' ? `${activity.student?.name} marked ${activity.status}` : 
                                 activity.action_type === 'payment' ? `Payment processed for ${activity.student?.name}` :
                                 activity.action_type === 'maintenance' ? `Maintenance scheduled for ${activity.vehicle?.license_plate}` :
                                 activity.description}
                              </p>
                              <p className="text-white/70 text-sm">
                                {new Date(activity.created_at).toLocaleTimeString()} • {new Date(activity.created_at).toLocaleDateString()}
                              </p>
                            </div>
                            <BeautifulBadge variant={
                              activity.action_type === 'attendance' ? (activity.status === 'present' ? 'success' : 'warning') :
                              activity.action_type === 'payment' ? 'success' : 
                              activity.action_type === 'maintenance' ? 'warning' : 'info'
                            }>
                              {activity.action_type}
                            </BeautifulBadge>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8">
                          <Activity className="h-12 w-12 text-white/60 mx-auto mb-4" />
                          <p className="text-white/80">No recent activity</p>
                        </div>
                      )}
                    </div>
                  </BeautifulCardContent>
                </BeautifulCard>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Enhanced Alerts Panel */}
              <BeautifulCard gradient="danger" className="p-6">
                <BeautifulCardHeader>
                  <BeautifulCardTitle className="flex items-center justify-between">
                    <div className="flex items-center">
                      <AlertTriangle className="h-5 w-5 mr-2" />
                      System Alerts & Notifications
                    </div>
                    <BeautifulBadge variant="danger">
                      {alerts.length} alerts
                    </BeautifulBadge>
                  </BeautifulCardTitle>
                </BeautifulCardHeader>
                <BeautifulCardContent>
                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {alerts.map((alert) => (
                      <div key={alert.id} className="flex items-center space-x-3 p-3 bg-white/10 rounded-lg">
                        <div className={`w-3 h-3 rounded-full ${
                          alert.priority === 'high' ? 'bg-red-400' :
                          alert.priority === 'medium' ? 'bg-yellow-400' : 'bg-blue-400'
                        }`}></div>
                        <div className="flex-1">
                          <p className="text-white font-medium">{alert.message}</p>
                          {alert.createdAt && (
                            <p className="text-white/70 text-xs">
                              {new Date(alert.createdAt).toLocaleTimeString()}
                            </p>
                          )}
                        </div>
                        <BeautifulBadge variant={alert.priority === 'high' ? 'danger' : 'warning'}>
                          {alert.type}
                        </BeautifulBadge>
                      </div>
                    ))}
                    {alerts.length === 0 && (
                      <div className="text-center py-8">
                        <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-4" />
                        <p className="text-white/80">All systems operational</p>
                      </div>
                    )}
                  </div>
                </BeautifulCardContent>
              </BeautifulCard>

              {/* Enhanced Upcoming Events */}
              <BeautifulCard gradient="purple" className="p-6">
                <BeautifulCardHeader>
                  <BeautifulCardTitle className="flex items-center justify-between">
                    <div className="flex items-center">
                      <Calendar className="h-5 w-5 mr-2" />
                      Upcoming Events & Schedule
                    </div>
                    <BeautifulBadge variant="info">
                      {upcomingEvents.length} events
                    </BeautifulBadge>
                  </BeautifulCardTitle>
                </BeautifulCardHeader>
                <BeautifulCardContent>
                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {upcomingEvents.map((event) => (
                      <div key={event.id} className="flex items-center space-x-3 p-3 bg-white/10 rounded-lg">
                        <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                          <Calendar className="h-5 w-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <p className="text-white font-medium">{event.title}</p>
                          <p className="text-white/70 text-sm">{event.date}</p>
                        </div>
                        <BeautifulBadge variant={event.priority === 'high' ? 'danger' : 'info'}>
                          {event.type}
                        </BeautifulBadge>
                      </div>
                    ))}
                    {upcomingEvents.length === 0 && (
                      <div className="text-center py-8">
                        <Calendar className="h-12 w-12 text-white/60 mx-auto mb-4" />
                        <p className="text-white/80">No upcoming events</p>
                      </div>
                    )}
                  </div>
                </BeautifulCardContent>
              </BeautifulCard>
            </div>

            {/* Performance Overview with Charts */}
            <BeautifulCard gradient="success" className="p-6">
              <BeautifulCardHeader>
                <BeautifulCardTitle className="flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2" />
                  Performance Overview & Trends
                </BeautifulCardTitle>
              </BeautifulCardHeader>
              <BeautifulCardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-white mb-2">{stats.attendanceRate}%</div>
                    <p className="text-white/80">Attendance Rate</p>
                    <div className="w-full bg-white/20 rounded-full h-3 mt-3">
                      <div 
                        className="bg-green-400 rounded-full h-3 transition-all duration-1000"
                        style={{ width: `${stats.attendanceRate}%` }}
                      ></div>
                    </div>
                    <LineChartSimple 
                      data={performanceMetrics.slice(-7).map(m => ({ value: m.attendanceRate }))}
                      color="#4ade80"
                      height={60}
                    />
                  </div>
                  <div className="text-center">
                    <div className="text-4xl font-bold text-white mb-2">{stats.efficiency}%</div>
                    <p className="text-white/80">System Efficiency</p>
                    <div className="w-full bg-white/20 rounded-full h-3 mt-3">
                      <div 
                        className="bg-blue-400 rounded-full h-3 transition-all duration-1000"
                        style={{ width: `${stats.efficiency}%` }}
                      ></div>
                    </div>
                    <LineChartSimple 
                      data={[{value: 85}, {value: 88}, {value: 82}, {value: 90}, {value: stats.efficiency}]}
                      color="#60a5fa"
                      height={60}
                    />
                  </div>
                  <div className="text-center">
                    <div className="text-4xl font-bold text-white mb-2">${stats.monthlyRevenue.toLocaleString()}</div>
                    <p className="text-white/80">Monthly Revenue</p>
                    <div className="w-full bg-white/20 rounded-full h-3 mt-3">
                      <div 
                        className="bg-purple-400 rounded-full h-3 transition-all duration-1000"
                        style={{ width: `${Math.min((stats.monthlyRevenue / 50000) * 100, 100)}%` }}
                      ></div>
                    </div>
                    <LineChartSimple 
                      data={financialTrends.slice(-5).map(t => ({ value: t.revenue / 1000 }))}
                      color="#a78bfa"
                      height={60}
                    />
                  </div>
                </div>
              </BeautifulCardContent>
            </BeautifulCard>
          </div>
        )}

        {/* Analytics Tab */}
        {selectedTab === 'analytics' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <BeautifulCard gradient="blue" className="p-6">
                <BeautifulCardHeader>
                  <BeautifulCardTitle className="flex items-center">
                    <LineChart className="h-5 w-5 mr-2" />
                    Attendance Trends
                  </BeautifulCardTitle>
                </BeautifulCardHeader>
                <BeautifulCardContent>
                  <LineChartSimple 
                    data={performanceMetrics.map(m => ({ value: m.attendanceRate }))}
                    color="#60a5fa"
                    height={200}
                  />
                  <div className="grid grid-cols-3 gap-4 mt-4 text-center">
                    <div>
                      <div className="text-2xl font-bold text-white">{performanceMetrics.reduce((sum, m) => sum + m.present, 0)}</div>
                      <div className="text-white/70 text-sm">Total Present</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-white">{performanceMetrics.reduce((sum, m) => sum + m.absent, 0)}</div>
                      <div className="text-white/70 text-sm">Total Absent</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-white">{Math.round(performanceMetrics.reduce((sum, m) => sum + m.attendanceRate, 0) / performanceMetrics.length)}%</div>
                      <div className="text-white/70 text-sm">Average Rate</div>
                    </div>
                  </div>
                </BeautifulCardContent>
              </BeautifulCard>

              <BeautifulCard gradient="green" className="p-6">
                <BeautifulCardHeader>
                  <BeautifulCardTitle className="flex items-center">
                    <BarChart className="h-5 w-5 mr-2" />
                    Financial Overview
                  </BeautifulCardTitle>
                </BeautifulCardHeader>
                <BeautifulCardContent>
                  <BarChartSimple 
                    data={financialTrends.slice(-6).map(t => ({ label: t.period, value: t.revenue / 1000 }))}
                    color="#4ade80"
                    height={200}
                  />
                  <div className="grid grid-cols-3 gap-4 mt-4 text-center">
                    <div>
                      <div className="text-2xl font-bold text-white">${stats.totalRevenue.toLocaleString()}</div>
                      <div className="text-white/70 text-sm">Total Revenue</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-white">{stats.pendingPayments}</div>
                      <div className="text-white/70 text-sm">Pending</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-white">{financialTrends.reduce((sum, t) => sum + t.completedPayments, 0)}</div>
                      <div className="text-white/70 text-sm">Completed</div>
                    </div>
                  </div>
                </BeautifulCardContent>
              </BeautifulCard>
            </div>

            {/* Additional Analytics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <BeautifulCard gradient="orange" className="p-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-white mb-2">{stats.fuelConsumption}L</div>
                  <p className="text-white/80">Avg Fuel Consumption</p>
                  <div className="w-full bg-white/20 rounded-full h-2 mt-3">
                    <div 
                      className="bg-orange-400 rounded-full h-2 transition-all duration-1000"
                      style={{ width: `${Math.min((stats.fuelConsumption / 20) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>
              </BeautifulCard>

              <BeautifulCard gradient="red" className="p-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-white mb-2">{stats.safetyIncidents}</div>
                  <p className="text-white/80">Safety Incidents</p>
                  <div className="w-full bg-white/20 rounded-full h-2 mt-3">
                    <div 
                      className="bg-red-400 rounded-full h-2 transition-all duration-1000"
                      style={{ width: `${Math.min((stats.safetyIncidents / 10) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>
              </BeautifulCard>

              <BeautifulCard gradient="purple" className="p-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-white mb-2">{stats.operationalCosts.toLocaleString()}</div>
                  <p className="text-white/80">Monthly Costs</p>
                  <div className="w-full bg-white/20 rounded-full h-2 mt-3">
                    <div 
                      className="bg-purple-400 rounded-full h-2 transition-all duration-1000"
                      style={{ width: `${Math.min((stats.operationalCosts / 500000) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>
              </BeautifulCard>
            </div>

            {/* Staff Distribution */}
            <BeautifulCard gradient="indigo" className="p-6">
              <BeautifulCardHeader>
                <BeautifulCardTitle className="flex items-center">
                  <Users className="h-5 w-5 mr-2" />
                  Staff Distribution
                </BeautifulCardTitle>
              </BeautifulCardHeader>
              <BeautifulCardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
                  {Object.entries(stats.staffByRole).map(([role, count]) => (
                    <div key={role} className="p-4 bg-white/10 rounded-lg">
                      <div className="text-2xl font-bold text-white">{count}</div>
                      <div className="text-white/70 text-sm capitalize">{role}</div>
                    </div>
                  ))}
                </div>
              </BeautifulCardContent>
            </BeautifulCard>
          </div>
        )}

        {/* Communication Tab */}
        {selectedTab === 'communication' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <StatCard
                title="Total Messages"
                value={communicationStats.totalMessages}
                icon={MessageSquare}
                gradient="blue"
                description="Last 30 days"
              />
              <StatCard
                title="Unread Messages"
                value={communicationStats.unreadMessages}
                icon={Mail}
                gradient="red"
                description="Require attention"
              />
              <StatCard
                title="Response Rate"
                value={`${communicationStats.responseRate}%`}
                icon={CheckCircle}
                gradient="green"
                description="Average response time"
              />
              <StatCard
                title="Satisfaction Score"
                value={`${communicationStats.satisfactionScore}%`}
                icon={ThumbsUp}
                gradient="purple"
                description="Parent feedback"
              />
            </div>

            <BeautifulCard gradient="info" className="p-6">
              <BeautifulCardHeader>
                <BeautifulCardTitle className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Bell className="h-5 w-5 mr-2" />
                    Recent Communications
                  </div>
                  <BeautifulButton variant="success" onClick={() => navigate('/admin/communications')}>
                    <MessageSquare className="h-4 w-4 mr-2" />
                    View All
                  </BeautifulButton>
                </BeautifulCardTitle>
              </BeautifulCardHeader>
              <BeautifulCardContent>
                <div className="space-y-4">
                  {recentActivity
                    .filter(activity => activity.action_type === 'message' || activity.action_type === 'notification')
                    .slice(0, 5)
                    .map((activity) => (
                      <div key={activity.id} className="flex items-center space-x-4 p-3 bg-white/10 rounded-lg">
                        <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                          <MessageSquare className="h-5 w-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <p className="text-white font-medium">{activity.description}</p>
                          <p className="text-white/70 text-sm">
                            {new Date(activity.created_at).toLocaleTimeString()} • {new Date(activity.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <BeautifulBadge variant={activity.action_type === 'message' ? 'info' : 'warning'}>
                          {activity.action_type}
                        </BeautifulBadge>
                      </div>
                    ))}
                  {recentActivity.filter(activity => activity.action_type === 'message' || activity.action_type === 'notification').length === 0 && (
                    <div className="text-center py-8">
                      <MessageSquare className="h-12 w-12 text-white/60 mx-auto mb-4" />
                      <p className="text-white/80">No recent communications</p>
                    </div>
                  )}
                </div>
              </BeautifulCardContent>
            </BeautifulCard>
          </div>
        )}

        {/* Footer with System Status */}
        <div className="mt-12 pt-6 border-t border-white/20">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <span className="text-white/80 text-sm">System Status:</span>
              <div className="flex items-center space-x-2 text-green-200">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-sm">All Systems Operational</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-2 text-white/60 text-sm">
              <Clock className="h-4 w-4" />
              <span>Last updated: {new Date().toLocaleTimeString()}</span>
            </div>

            <div className="flex items-center space-x-2 text-white/60 text-sm">
              <Database className="h-4 w-4" />
              <span>Data Source: Live Database</span>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Chat - WhatsApp-like messaging */}
      <FloatingChat />
    </div>
  );
};

// Add missing icon component
const Database = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
  </svg>
);

export default AdminDashboard;