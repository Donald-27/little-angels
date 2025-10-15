// src/pages/admin/NotificationsDashboard.jsx
import React, { useState, useEffect, useMemo } from 'react';
import DashboardHeader from '../../components/DashboardHeader';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { 
  Bell, 
  Plus, 
  Send, 
  Users, 
  Mail, 
  MessageSquare, 
  AlertTriangle,
  CheckCircle,
  Info,
  XCircle,
  Clock,
  Eye,
  Trash2,
  Edit,
  Filter,
  Search,
  Calendar,
  MapPin,
  Bus,
  User,
  School,
  Download,
  Upload,
  Archive,
  Settings,
  BarChart3,
  PieChart,
  TrendingUp,
  TrendingDown,
  Shield,
  Zap,
  Volume2,
  VolumeX,
  Smartphone,
  MailOpen,
  Target,
  Crown,
  Star,
  Heart,
  ThumbsUp,
  MessageCircle,
  Reply,
  Forward,
  Bookmark,
  Share2,
  Copy,
  Link,
  QrCode,
  BellOff,
  BellRing,
  CalendarDays,
  Clock4,
  Map,
  Navigation,
  Car,
  Train,
  Bike,
  Plane,
  Ship,
  Rocket,
  Cloud,
  CloudRain,
  CloudSnow,
  Sun,
  Moon,
  Cloudy,
  FileText,
  Image,
  Video,
  Music,
  Mic,
  Camera,
  DownloadCloud,
  EyeOff,
  RotateCcw,
  UserCheck,
  Users as UsersIcon,
  School as SchoolIcon,
  Building,
  Landmark,
  HeartHandshake,
  Target as TargetIcon,
  Zap as ZapIcon
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { toast } from 'sonner';

const NotificationsDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedTab, setSelectedTab] = useState('all');
  const [bulkSelection, setBulkSelection] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [templates, setTemplates] = useState([]);
  const [userPreferences, setUserPreferences] = useState({});
  const [showSettings, setShowSettings] = useState(false);
  const [recipientStats, setRecipientStats] = useState({});

  const [newNotification, setNewNotification] = useState({
    title: '',
    message: '',
    type: 'info',
    priority: 'medium',
    recipients: [],
    send_immediately: true,
    scheduled_time: null,
    channels: ['in_app'],
    requires_acknowledgment: false,
    template_id: null,
    attachments: []
  });

  const notificationTypes = [
    { value: 'info', label: 'Information', icon: Info, color: 'blue', description: 'General information updates' },
    { value: 'success', label: 'Success', icon: CheckCircle, color: 'green', description: 'Positive updates and achievements' },
    { value: 'warning', label: 'Warning', icon: AlertTriangle, color: 'yellow', description: 'Important alerts and warnings' },
    { value: 'error', label: 'Error', icon: XCircle, color: 'red', description: 'Critical errors and issues' },
    { value: 'transport', label: 'Transport', icon: Bus, color: 'purple', description: 'Bus and route updates' },
    { value: 'attendance', label: 'Attendance', icon: User, color: 'cyan', description: 'Attendance-related notifications' },
    { value: 'academic', label: 'Academic', icon: School, color: 'indigo', description: 'Academic updates and events' },
    { value: 'safety', label: 'Safety', icon: Shield, color: 'orange', description: 'Safety and security alerts' },
    { value: 'weather', label: 'Weather', icon: Cloud, color: 'sky', description: 'Weather-related updates' },
    { value: 'emergency', label: 'Emergency', icon: Zap, color: 'rose', description: 'Emergency notifications' }
  ];

  const priorityLevels = [
    { value: 'low', label: 'Low', color: 'gray', description: 'Non-urgent information' },
    { value: 'medium', label: 'Medium', color: 'blue', description: 'Important updates' },
    { value: 'high', label: 'High', color: 'orange', description: 'Time-sensitive alerts' },
    { value: 'urgent', label: 'Urgent', color: 'red', description: 'Immediate action required' }
  ];

  const channels = [
    { value: 'in_app', label: 'In-App', icon: Bell, color: 'blue' },
    { value: 'email', label: 'Email', icon: Mail, color: 'green' },
    { value: 'sms', label: 'SMS', icon: MessageSquare, color: 'yellow' },
    { value: 'push', label: 'Push', icon: Smartphone, color: 'purple' }
  ];

  useEffect(() => {
    if (user) {
      fetchAllData();
      // Set up real-time subscription
      setupRealtimeSubscription();
    }
  }, [user]);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchNotifications(),
        fetchAnalytics(),
        fetchTemplates(),
        fetchUserPreferences(),
        fetchRecipientStats()
      ]);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load notifications data');
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = () => {
    const subscription = supabase
      .channel('notifications-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `school_id=eq.${user?.school_id}`
        },
        (payload) => {
          console.log('Real-time notification update:', payload);
          fetchNotifications();
          fetchAnalytics();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  };

  const fetchNotifications = async () => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select(`
          *,
          sender:users!notifications_sender_id_fkey(name, role, avatar_url),
          notification_analytics(view_count, click_count, acknowledge_count),
          notification_recipients!left(
            user_id,
            status,
            read_at,
            acknowledged_at,
            user:users(name, email, role)
          )
        `)
        .eq('school_id', user?.school_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotifications(data || []);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      toast.error('Failed to fetch notifications');
    }
  };

  const fetchAnalytics = async () => {
    try {
      // Calculate analytics from real notification data
      const totalNotifications = notifications.length;
      const readCount = notifications.reduce((count, notification) => {
        return count + (notification.notification_recipients?.filter(r => r.read_at).length || 0);
      }, 0);
      
      const acknowledgeCount = notifications.reduce((count, notification) => {
        return count + (notification.notification_recipients?.filter(r => r.acknowledged_at).length || 0);
      }, 0);

      const totalRecipients = notifications.reduce((count, notification) => {
        return count + (notification.notification_recipients?.length || 0);
      }, 0);

      const engagementRate = totalRecipients > 0 ? (readCount / totalRecipients) * 100 : 0;
      const acknowledgmentRate = totalRecipients > 0 ? (acknowledgeCount / totalRecipients) * 100 : 0;

      setAnalytics({
        total: totalNotifications,
        read: readCount,
        acknowledged: acknowledgeCount,
        engagementRate,
        acknowledgmentRate,
        totalRecipients
      });
    } catch (error) {
      console.error('Error fetching analytics:', error);
    }
  };

  const fetchTemplates = async () => {
    try {
      const { data, error } = await supabase
        .from('notification_templates')
        .select('*')
        .eq('school_id', user?.school_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTemplates(data || []);
    } catch (error) {
      console.error('Error fetching templates:', error);
    }
  };

  const fetchUserPreferences = async () => {
    try {
      const { data, error } = await supabase
        .from('user_notification_preferences')
        .select('*')
        .eq('user_id', user?.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      setUserPreferences(data || {
        email_notifications: true,
        push_notifications: true,
        sms_notifications: false,
        quiet_hours: { start: '22:00', end: '07:00' },
        categories: ['transport', 'attendance', 'academic', 'safety']
      });
    } catch (error) {
      console.error('Error fetching preferences:', error);
    }
  };

  const fetchRecipientStats = async () => {
    try {
      // Fetch user counts by role for recipient statistics
      const { data: usersData, error } = await supabase
        .from('users')
        .select('role, count')
        .eq('school_id', user?.school_id);

      if (error) throw error;

      const stats = {
        students: usersData?.filter(u => u.role === 'student').length || 0,
        parents: usersData?.filter(u => u.role === 'parent').length || 0,
        teachers: usersData?.filter(u => u.role === 'teacher').length || 0,
        staff: usersData?.filter(u => u.role === 'staff').length || 0,
        drivers: usersData?.filter(u => u.role === 'driver').length || 0,
        admins: usersData?.filter(u => u.role === 'admin').length || 0
      };

      setRecipientStats(stats);
    } catch (error) {
      console.error('Error fetching recipient stats:', error);
    }
  };

  const createNotification = async (e) => {
    e.preventDefault();
    try {
      const notificationData = {
        ...newNotification,
        sender_id: user?.id,
        school_id: user?.school_id,
        status: newNotification.send_immediately ? 'sent' : 'scheduled',
        scheduled_for: newNotification.send_immediately ? null : newNotification.scheduled_time,
        metadata: {
          channels: newNotification.channels,
          requires_acknowledgment: newNotification.requires_acknowledgment
        }
      };

      const { data, error } = await supabase
        .from('notifications')
        .insert([notificationData])
        .select();

      if (error) throw error;

      if (data && data[0]) {
        // Create recipient records based on selected groups
        await createRecipientRecords(data[0].id, newNotification.recipients);
        
        // Send through different channels
        await sendNotificationThroughChannels(data[0], newNotification.channels);
      }

      toast.success('Notification sent successfully!');
      setShowCreateModal(false);
      resetNewNotification();
      fetchAllData();
    } catch (error) {
      console.error('Error creating notification:', error);
      toast.error('Failed to send notification');
    }
  };

  const createRecipientRecords = async (notificationId, recipientGroups) => {
    try {
      // Get actual user IDs based on recipient groups
      const userGroups = await getUsersByGroups(recipientGroups);
      const recipientRecords = [];

      for (const group of userGroups) {
        const { data: users, error } = await supabase
          .from('users')
          .select('id')
          .eq('school_id', user?.school_id)
          .eq('role', group);

        if (error) throw error;

        if (users) {
          users.forEach(user => {
            recipientRecords.push({
              notification_id: notificationId,
              user_id: user.id,
              status: 'sent',
              sent_at: new Date().toISOString()
            });
          });
        }
      }

      if (recipientRecords.length > 0) {
        const { error } = await supabase
          .from('notification_recipients')
          .insert(recipientRecords);

        if (error) throw error;
      }

      return recipientRecords;
    } catch (error) {
      console.error('Error creating recipient records:', error);
      throw error;
    }
  };

  const getUsersByGroups = async (groups) => {
    // Map group names to user roles
    const groupToRoleMap = {
      'all_students': 'student',
      'all_parents': 'parent',
      'all_teachers': 'teacher',
      'all_staff': 'staff',
      'all_drivers': 'driver',
      'all_admins': 'admin'
    };

    return groups.map(group => groupToRoleMap[group] || group).filter(Boolean);
  };

  const sendNotificationThroughChannels = async (notification, channels) => {
    for (const channel of channels) {
      try {
        switch (channel) {
          case 'email':
            await sendEmailNotification(notification);
            break;
          case 'sms':
            await sendSMSNotification(notification);
            break;
          case 'push':
            await sendPushNotification(notification);
            break;
          case 'in_app':
            // In-app notifications are handled by the real-time system
            console.log('In-app notification created:', notification.id);
            break;
        }
      } catch (error) {
        console.error(`Error sending ${channel} notification:`, error);
      }
    }
  };

  const sendEmailNotification = async (notification) => {
    // Implement actual email sending logic here
    console.log('Sending email for notification:', notification.id);
    // This would integrate with your email service (SendGrid, AWS SES, etc.)
  };

  const sendSMSNotification = async (notification) => {
    // Implement actual SMS sending logic here
    console.log('Sending SMS for notification:', notification.id);
    // This would integrate with your SMS service (Twilio, etc.)
  };

  const sendPushNotification = async (notification) => {
    // Implement actual push notification logic here
    console.log('Sending push notification:', notification.id);
    // This would integrate with your push notification service
  };

  const deleteNotification = async (id) => {
    if (!confirm('Are you sure you want to delete this notification?')) return;
    
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast.success('Notification deleted successfully');
      fetchAllData();
    } catch (error) {
      console.error('Error deleting notification:', error);
      toast.error('Failed to delete notification');
    }
  };

  const bulkDeleteNotifications = async () => {
    if (!bulkSelection.length || !confirm(`Are you sure you want to delete ${bulkSelection.length} notifications?`)) return;
    
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .in('id', bulkSelection);

      if (error) throw error;
      
      toast.success(`${bulkSelection.length} notifications deleted successfully`);
      setBulkSelection([]);
      fetchAllData();
    } catch (error) {
      console.error('Error bulk deleting notifications:', error);
      toast.error('Failed to delete notifications');
    }
  };

  const archiveNotification = async (id) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ status: 'archived' })
        .eq('id', id);

      if (error) throw error;
      
      toast.success('Notification archived');
      fetchAllData();
    } catch (error) {
      console.error('Error archiving notification:', error);
      toast.error('Failed to archive notification');
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      const { error } = await supabase
        .from('notification_recipients')
        .update({ read_at: new Date().toISOString() })
        .eq('notification_id', notificationId)
        .eq('user_id', user?.id);

      if (error) throw error;
      
      fetchAllData();
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const acknowledgeNotification = async (notificationId) => {
    try {
      const { error } = await supabase
        .from('notification_recipients')
        .update({ acknowledged_at: new Date().toISOString() })
        .eq('notification_id', notificationId)
        .eq('user_id', user?.id);

      if (error) throw error;
      
      toast.success('Notification acknowledged');
      fetchAllData();
    } catch (error) {
      console.error('Error acknowledging notification:', error);
    }
  };

  const useTemplate = (template) => {
    setNewNotification({
      ...newNotification,
      title: template.title,
      message: template.message,
      type: template.type,
      priority: template.priority,
      template_id: template.id
    });
    setShowTemplatesModal(false);
    setShowCreateModal(true);
  };

  const saveAsTemplate = async () => {
    try {
      const { error } = await supabase
        .from('notification_templates')
        .insert([{
          title: newNotification.title,
          message: newNotification.message,
          type: newNotification.type,
          priority: newNotification.priority,
          school_id: user?.school_id,
          created_by: user?.id
        }]);

      if (error) throw error;
      
      toast.success('Template saved successfully');
      fetchTemplates();
    } catch (error) {
      console.error('Error saving template:', error);
      toast.error('Failed to save template');
    }
  };

  const updateUserPreferences = async (updates) => {
    try {
      const newPreferences = { ...userPreferences, ...updates };
      const { error } = await supabase
        .from('user_notification_preferences')
        .upsert({
          user_id: user?.id,
          ...newPreferences,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;
      
      setUserPreferences(newPreferences);
      toast.success('Preferences updated');
    } catch (error) {
      console.error('Error updating preferences:', error);
      toast.error('Failed to update preferences');
    }
  };

  const getTypeInfo = (type) => {
    return notificationTypes.find(t => t.value === type) || notificationTypes[0];
  };

  const getPriorityInfo = (priority) => {
    return priorityLevels.find(p => p.value === priority) || priorityLevels[1];
  };

  const resetNewNotification = () => {
    setNewNotification({
      title: '',
      message: '',
      type: 'info',
      priority: 'medium',
      recipients: [],
      send_immediately: true,
      scheduled_time: null,
      channels: ['in_app'],
      requires_acknowledgment: false,
      template_id: null,
      attachments: []
    });
  };

  const recipientGroups = [
    { value: 'all_students', label: 'All Students', count: recipientStats.students, icon: User },
    { value: 'all_parents', label: 'All Parents', count: recipientStats.parents, icon: Users },
    { value: 'all_teachers', label: 'All Teachers', count: recipientStats.teachers, icon: School },
    { value: 'all_drivers', label: 'All Drivers', count: recipientStats.drivers, icon: Bus },
    { value: 'all_staff', label: 'All Staff', count: recipientStats.staff, icon: UsersIcon },
    { value: 'all_admins', label: 'All Admins', count: recipientStats.admins, icon: UserCheck }
  ];

  const filteredNotifications = useMemo(() => {
    return notifications.filter(notification => {
      const matchesSearch = notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         notification.message.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = filterType === 'all' || notification.type === filterType;
      const matchesPriority = filterPriority === 'all' || notification.priority === filterPriority;
      const matchesStatus = filterStatus === 'all' || notification.status === filterStatus;
      
      let matchesTab = true;
      switch (selectedTab) {
        case 'unread':
          matchesTab = !notification.notification_recipients?.some(r => r.user_id === user?.id && r.read_at);
          break;
        case 'urgent':
          matchesTab = notification.priority === 'urgent' || notification.priority === 'high';
          break;
        case 'archived':
          matchesTab = notification.status === 'archived';
          break;
        case 'scheduled':
          matchesTab = notification.status === 'scheduled';
          break;
      }
      
      return matchesSearch && matchesType && matchesPriority && matchesStatus && matchesTab;
    });
  }, [notifications, searchTerm, filterType, filterPriority, filterStatus, selectedTab, user]);

  const StatCard = ({ title, value, subtitle, icon: Icon, color = "blue", trend, onClick }) => (
    <Card 
      className={`p-6 hover:shadow-lg transition-all duration-200 cursor-pointer border-0 shadow-md ${
        onClick ? 'hover:scale-105' : ''
      }`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mb-2">{value}</p>
          {subtitle && (
            <p className="text-sm text-gray-500">{subtitle}</p>
          )}
          {trend && (
            <div className={`inline-flex items-center text-sm mt-1 ${
              trend > 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {trend > 0 ? (
                <TrendingUp className="h-4 w-4 mr-1" />
              ) : (
                // Defensive fallback: if TrendingDown isn't defined yet due to HMR timing,
                // render a small inline SVG arrow to avoid crashing the whole page.
                (typeof TrendingDown !== 'undefined') ? (
                  <TrendingDown className="h-4 w-4 mr-1" />
                ) : (
                  <svg className="h-4 w-4 mr-1" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )
              )}
              {Math.abs(trend)}%
            </div>
          )}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
          color === 'blue' ? 'bg-blue-100' :
          color === 'green' ? 'bg-green-100' :
          color === 'red' ? 'bg-red-100' :
          color === 'purple' ? 'bg-purple-100' : 'bg-yellow-100'
        }`}>
          <Icon className={`h-6 w-6 ${
            color === 'blue' ? 'text-blue-600' :
            color === 'green' ? 'text-green-600' :
            color === 'red' ? 'text-red-600' :
            color === 'purple' ? 'text-purple-600' : 'text-yellow-600'
          }`} />
        </div>
      </div>
    </Card>
  );

  const ChannelIndicator = ({ channels }) => (
    <div className="flex items-center space-x-1">
      {channels?.includes('in_app') && <Bell className="h-4 w-4 text-blue-500" />}
      {channels?.includes('email') && <Mail className="h-4 w-4 text-green-500" />}
      {channels?.includes('sms') && <MessageSquare className="h-4 w-4 text-yellow-500" />}
      {channels?.includes('push') && <Smartphone className="h-4 w-4 text-purple-500" />}
    </div>
  );

  const EngagementChart = () => {
    const data = [
      { label: 'Sent', value: analytics.totalRecipients || 0, color: 'bg-blue-500' },
      { label: 'Read', value: analytics.read || 0, color: 'bg-green-500' },
      { label: 'Acknowledged', value: analytics.acknowledged || 0, color: 'bg-purple-500' }
    ];

    const maxValue = Math.max(...data.map(d => d.value), 1);

    return (
      <div className="w-full h-48 bg-gradient-to-br from-gray-50 to-blue-50 rounded-lg p-4">
        <h4 className="font-semibold text-gray-900 mb-4">Engagement Metrics</h4>
        <div className="flex items-end justify-between h-32 px-4">
          {data.map((item, index) => (
            <div key={item.label} className="flex flex-col items-center flex-1">
              <div
                className={`w-8 rounded-t transition-all duration-500 ${item.color}`}
                style={{ height: `${(item.value / maxValue) * 80}%` }}
                title={`${item.label}: ${item.value}`}
              />
              <span className="text-xs text-gray-600 mt-2">{item.label}</span>
              <span className="text-xs text-gray-500">{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading notifications...</p>
          <p className="text-gray-400 text-sm mt-2">Setting up your notifications dashboard</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <DashboardHeader 
        title="Notifications Center" 
        subtitle="Manage and track all school communications"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Notifications"
            value={analytics.total || 0}
            subtitle="All time"
            icon={Bell}
            color="blue"
            trend={5.2}
            onClick={() => setShowAnalyticsModal(true)}
          />
          <StatCard
            title="Engagement Rate"
            value={`${Math.round(analytics.engagementRate || 0)}%`}
            subtitle="Read notifications"
            icon={MailOpen}
            color="green"
            trend={2.1}
          />
          <StatCard
            title="Urgent Alerts"
            value={notifications.filter(n => n.priority === 'urgent' || n.priority === 'high').length}
            subtitle="High priority"
            icon={AlertTriangle}
            color="yellow"
            trend={-1.5}
          />
          <StatCard
            title="Acknowledged"
            value={`${Math.round(analytics.acknowledgmentRate || 0)}%`}
            subtitle="Confirmed receipts"
            icon={CheckCircle}
            color="purple"
            trend={3.8}
          />
        </div>

        {/* Filters and Controls */}
        <Card className="p-6 mb-6">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center">
            <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search notifications..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                <option value="all">All Types</option>
                {notificationTypes.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                <option value="all">All Priorities</option>
                {priorityLevels.map(priority => (
                  <option key={priority.value} value={priority.value}>{priority.label}</option>
                ))}
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                <option value="all">All Status</option>
                <option value="sent">Sent</option>
                <option value="scheduled">Scheduled</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            
            {bulkSelection.length > 0 && (
              <div className="flex items-center space-x-2">
                <span className="text-gray-600 text-sm">
                  {bulkSelection.length} selected
                </span>
                <Button
                  onClick={bulkDeleteNotifications}
                  variant="destructive"
                  size="sm"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete
                </Button>
                <Button
                  onClick={() => setBulkSelection([])}
                  variant="outline"
                  size="sm"
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </Card>

        {/* Action Buttons */}
        <div className="flex justify-between items-center mb-6">
          <Tabs value={selectedTab} onValueChange={setSelectedTab}>
            <TabsList className="grid grid-cols-5">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="unread">Unread</TabsTrigger>
              <TabsTrigger value="urgent">Urgent</TabsTrigger>
              <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
              <TabsTrigger value="archived">Archived</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex space-x-3">
            <Button
              onClick={() => setShowAnalyticsModal(true)}
              variant="outline"
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              Analytics
            </Button>
            <Button
              onClick={() => setShowTemplatesModal(true)}
              variant="outline"
            >
              <Copy className="h-4 w-4 mr-2" />
              Templates
            </Button>
            <Button
              onClick={() => setShowSettings(true)}
              variant="outline"
            >
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Button>
            <Button
              onClick={() => setShowCreateModal(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Notification
            </Button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="space-y-4">
          {filteredNotifications.map((notification) => {
            const typeInfo = getTypeInfo(notification.type);
            const priorityInfo = getPriorityInfo(notification.priority);
            const isRead = notification.notification_recipients?.some(r => r.user_id === user?.id && r.read_at);
            const isAcknowledged = notification.notification_recipients?.some(r => r.user_id === user?.id && r.acknowledged_at);
            const isSelected = bulkSelection.includes(notification.id);
            const recipientCount = notification.notification_recipients?.length || 0;
            const readCount = notification.notification_recipients?.filter(r => r.read_at).length || 0;
            const acknowledgedCount = notification.notification_recipients?.filter(r => r.acknowledged_at).length || 0;
            
            return (
              <Card 
                key={notification.id} 
                className={`p-6 transition-all ${
                  isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''
                } ${!isRead ? 'border-l-4 border-l-blue-500' : ''}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4 flex-1">
                    <div className="flex items-start space-x-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setBulkSelection(prev => [...prev, notification.id]);
                          } else {
                            setBulkSelection(prev => prev.filter(id => id !== notification.id));
                          }
                        }}
                        className="mt-1.5 w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <div className={`w-10 h-10 rounded-full ${typeInfo.color === 'blue' ? 'bg-blue-100' :
                        typeInfo.color === 'green' ? 'bg-green-100' :
                        typeInfo.color === 'red' ? 'bg-red-100' :
                        typeInfo.color === 'yellow' ? 'bg-yellow-100' : 'bg-purple-100'
                      } flex items-center justify-center`}>
                        <typeInfo.icon className={`h-5 w-5 ${
                          typeInfo.color === 'blue' ? 'text-blue-600' :
                          typeInfo.color === 'green' ? 'text-green-600' :
                          typeInfo.color === 'red' ? 'text-red-600' :
                          typeInfo.color === 'yellow' ? 'text-yellow-600' : 'text-purple-600'
                        }`} />
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className={`text-lg font-semibold ${isRead ? 'text-gray-700' : 'text-gray-900'}`}>
                          {notification.title}
                        </h3>
                        <Badge variant={
                          priorityInfo.color === 'red' ? 'destructive' :
                          priorityInfo.color === 'orange' ? 'default' : 'outline'
                        }>
                          {priorityInfo.label}
                        </Badge>
                        <Badge variant="outline">
                          {typeInfo.label}
                        </Badge>
                        <ChannelIndicator channels={notification.metadata?.channels} />
                      </div>
                      <p className={`mb-3 ${isRead ? 'text-gray-600' : 'text-gray-700'}`}>
                        {notification.message}
                      </p>
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <span className="flex items-center">
                          <User className="h-4 w-4 mr-1" />
                          {notification.sender?.name || 'System'}
                        </span>
                        <span className="flex items-center">
                          <Clock className="h-4 w-4 mr-1" />
                          {new Date(notification.created_at).toLocaleString()}
                        </span>
                        <span className="flex items-center">
                          <Users className="h-4 w-4 mr-1" />
                          {recipientCount} recipients
                        </span>
                        <span className="flex items-center">
                          <Eye className="h-4 w-4 mr-1" />
                          {readCount} read
                        </span>
                        {notification.metadata?.requires_acknowledgment && (
                          <span className="flex items-center">
                            <CheckCircle className="h-4 w-4 mr-1" />
                            {acknowledgedCount} acknowledged
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {!isRead && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => markAsRead(notification.id)}
                        className="text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                        title="Mark as read"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    )}
                    {notification.metadata?.requires_acknowledgment && !isAcknowledged && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => acknowledgeNotification(notification.id)}
                        className="text-green-600 hover:text-green-800 hover:bg-green-50"
                        title="Acknowledge"
                      >
                        <CheckCircle className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => archiveNotification(notification.id)}
                      className="text-yellow-600 hover:text-yellow-800 hover:bg-yellow-50"
                      title="Archive"
                    >
                      <Archive className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteNotification(notification.id)}
                      className="text-red-600 hover:text-red-800 hover:bg-red-50"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {filteredNotifications.length === 0 && (
          <Card className="p-12 text-center">
            <Bell className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Notifications Found</h3>
            <p className="text-gray-600 mb-6">No notifications match your current filters.</p>
            <div className="flex justify-center space-x-4">
              <Button
                onClick={() => {
                  setSearchTerm('');
                  setFilterType('all');
                  setFilterPriority('all');
                  setFilterStatus('all');
                  setSelectedTab('all');
                }}
                variant="outline"
              >
                Clear Filters
              </Button>
              <Button
                onClick={() => setShowCreateModal(true)}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Notification
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* Create Notification Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Create New Notification</h2>
              <div className="flex items-center space-x-2">
                <Button
                  onClick={saveAsTemplate}
                  variant="outline"
                  size="sm"
                >
                  <Copy className="h-4 w-4 mr-1" />
                  Save Template
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowCreateModal(false);
                    resetNewNotification();
                  }}
                >
                  <XCircle className="h-6 w-6" />
                </Button>
              </div>
            </div>
            
            <form onSubmit={createNotification} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Title *</label>
                  <Input
                    value={newNotification.title}
                    onChange={(e) => setNewNotification({...newNotification, title: e.target.value})}
                    placeholder="Enter notification title"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                  <select
                    value={newNotification.type}
                    onChange={(e) => setNewNotification({...newNotification, type: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {notificationTypes.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Message *</label>
                <textarea
                  value={newNotification.message}
                  onChange={(e) => setNewNotification({...newNotification, message: e.target.value})}
                  placeholder="Enter detailed notification message..."
                  className="w-full px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 h-32 resize-none"
                  required
                />
                <div className="flex justify-between items-center mt-2">
                  <span className="text-sm text-gray-500">
                    {newNotification.message.length}/500 characters
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const templates = [
                        "Important update regarding school transportation.",
                        "Weather alert: Changes to pickup/dropoff schedules.",
                        "Reminder: Parent-teacher meeting scheduled.",
                        "Emergency notification: School closure information."
                      ];
                      const randomTemplate = templates[Math.floor(Math.random() * templates.length)];
                      setNewNotification({...newNotification, message: randomTemplate});
                    }}
                    className="text-sm text-blue-600 hover:text-blue-800"
                  >
                    Use template
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                  <select
                    value={newNotification.priority}
                    onChange={(e) => setNewNotification({...newNotification, priority: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {priorityLevels.map(priority => (
                      <option key={priority.value} value={priority.value}>{priority.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Delivery Channels</label>
                  <div className="flex flex-wrap gap-2">
                    {channels.map(channel => (
                      <label key={channel.value} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={newNotification.channels.includes(channel.value)}
                          onChange={(e) => {
                            const updatedChannels = e.target.checked
                              ? [...newNotification.channels, channel.value]
                              : newNotification.channels.filter(c => c !== channel.value);
                            setNewNotification({...newNotification, channels: updatedChannels});
                          }}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <channel.icon className="h-4 w-4" />
                        <span className="text-sm">{channel.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Recipients *</label>
                  <select
                    multiple
                    value={newNotification.recipients}
                    onChange={(e) => setNewNotification({
                      ...newNotification, 
                      recipients: Array.from(e.target.selectedOptions, option => option.value)
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 h-24"
                    required
                  >
                    {recipientGroups.map(group => (
                      <option key={group.value} value={group.value}>
                        {group.label} ({group.count})
                      </option>
                    ))}
                  </select>
                  <div className="flex justify-between mt-1">
                    <span className="text-sm text-gray-500">
                      {newNotification.recipients.length} groups selected
                    </span>
                    <button
                      type="button"
                      onClick={() => setNewNotification({...newNotification, recipients: ['all_parents', 'all_students']})}
                      className="text-sm text-blue-600 hover:text-blue-800"
                    >
                      Select all
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-4">
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={newNotification.send_immediately}
                      onChange={(e) => setNewNotification({...newNotification, send_immediately: e.target.checked})}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <span className="text-sm font-medium text-gray-700">Send immediately</span>
                      <p className="text-sm text-gray-500">Send notification right away</p>
                    </div>
                  </label>

                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={newNotification.requires_acknowledgment}
                      onChange={(e) => setNewNotification({...newNotification, requires_acknowledgment: e.target.checked})}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <span className="text-sm font-medium text-gray-700">Require acknowledgment</span>
                      <p className="text-sm text-gray-500">Recipients must confirm receipt</p>
                    </div>
                  </label>
                </div>

                {!newNotification.send_immediately && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Schedule Time</label>
                    <input
                      type="datetime-local"
                      value={newNotification.scheduled_time || ''}
                      onChange={(e) => setNewNotification({...newNotification, scheduled_time: e.target.value})}
                      min={new Date().toISOString().slice(0, 16)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-4 pt-6 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowCreateModal(false);
                    resetNewNotification();
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                  <Send className="h-4 w-4 mr-2" />
                  Send Notification
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Analytics Modal */}
      {showAnalyticsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Notification Analytics</h2>
              <Button
                variant="ghost"
                onClick={() => setShowAnalyticsModal(false)}
              >
                <XCircle className="h-6 w-6" />
              </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              <Card className="p-6 text-center">
                <BarChart3 className="h-12 w-12 text-blue-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Total Sent</h3>
                <p className="text-3xl font-bold text-gray-900">{analytics.total}</p>
              </Card>
              
              <Card className="p-6 text-center">
                <MailOpen className="h-12 w-12 text-green-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Engagement Rate</h3>
                <p className="text-3xl font-bold text-gray-900">{Math.round(analytics.engagementRate)}%</p>
              </Card>
              
              <Card className="p-6 text-center">
                <CheckCircle className="h-12 w-12 text-purple-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Acknowledgment Rate</h3>
                <p className="text-3xl font-bold text-gray-900">{Math.round(analytics.acknowledgmentRate)}%</p>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="p-6">
                <EngagementChart />
              </Card>

              <Card className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Notifications by Type</h3>
                <div className="space-y-3">
                  {notificationTypes.map(type => {
                    const count = notifications.filter(n => n.type === type.value).length;
                    const percentage = analytics.total > 0 ? (count / analytics.total) * 100 : 0;
                    return (
                      <div key={type.value} className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <type.icon className={`h-5 w-5 text-${type.color}-500`} />
                          <span className="text-sm font-medium text-gray-700">{type.label}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-24 bg-gray-200 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full bg-${type.color}-500`}
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                          <span className="text-sm text-gray-600 w-12 text-right">
                            {Math.round(percentage)}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* Templates Modal */}
      {showTemplatesModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Notification Templates</h2>
              <Button
                variant="ghost"
                onClick={() => setShowTemplatesModal(false)}
              >
                <XCircle className="h-6 w-6" />
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
              {templates.map(template => {
                const typeInfo = getTypeInfo(template.type);
                return (
                  <Card key={template.id} className="p-4 cursor-pointer hover:shadow-lg transition-shadow">
                    <div onClick={() => useTemplate(template)}>
                      <div className="flex items-center space-x-2 mb-3">
                        <typeInfo.icon className={`h-5 w-5 text-${typeInfo.color}-500`} />
                        <h3 className="font-semibold text-gray-900">{template.title}</h3>
                      </div>
                      <p className="text-gray-600 text-sm line-clamp-3 mb-3">{template.message}</p>
                      <div className="flex justify-between items-center">
                        <Badge variant="outline" className="text-xs">
                          {getPriorityInfo(template.priority).label}
                        </Badge>
                        <span className="text-gray-500 text-xs">
                          {new Date(template.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            {templates.length === 0 && (
              <div className="text-center py-12">
                <Copy className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Templates Available</h3>
                <p className="text-gray-600 mb-6">Create your first template to save time on frequent notifications.</p>
                <Button
                  onClick={() => {
                    setShowTemplatesModal(false);
                    setShowCreateModal(true);
                  }}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Template
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Notification Settings</h2>
              <Button
                variant="ghost"
                onClick={() => setShowSettings(false)}
              >
                <XCircle className="h-6 w-6" />
              </Button>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Delivery Channels</h3>
                <div className="space-y-3">
                  {channels.map(channel => (
                    <label key={channel.value} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                      <div className="flex items-center space-x-3">
                        <channel.icon className={`h-5 w-5 text-${channel.color}-500`} />
                        <div>
                          <span className="font-medium text-gray-700">{channel.label}</span>
                          <p className="text-sm text-gray-500">Receive notifications via {channel.label.toLowerCase()}</p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={userPreferences[`${channel.value}_notifications`] !== false}
                        onChange={(e) => updateUserPreferences({
                          [`${channel.value}_notifications`]: e.target.checked
                        })}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Notification Categories</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {notificationTypes.map(type => (
                    <label key={type.value} className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                      <input
                        type="checkbox"
                        checked={userPreferences.categories?.includes(type.value) !== false}
                        onChange={(e) => {
                          const currentCategories = userPreferences.categories || [];
                          const updatedCategories = e.target.checked
                            ? [...currentCategories, type.value]
                            : currentCategories.filter(c => c !== type.value);
                          updateUserPreferences({ categories: updatedCategories });
                        }}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <type.icon className={`h-5 w-5 text-${type.color}-500`} />
                      <div>
                        <span className="font-medium text-gray-700">{type.label}</span>
                        <p className="text-sm text-gray-500">{type.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Quiet Hours</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Start Time</label>
                    <input
                      type="time"
                      value={userPreferences.quiet_hours?.start || '22:00'}
                      onChange={(e) => updateUserPreferences({
                        quiet_hours: { ...userPreferences.quiet_hours, start: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">End Time</label>
                    <input
                      type="time"
                      value={userPreferences.quiet_hours?.end || '07:00'}
                      onChange={(e) => updateUserPreferences({
                        quiet_hours: { ...userPreferences.quiet_hours, end: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  Notifications will be delayed during quiet hours (except for urgent alerts)
                </p>
              </div>
            </div>

            <div className="flex justify-end space-x-4 pt-6 border-t mt-6">
              <Button
                onClick={() => setShowSettings(false)}
                variant="outline"
              >
                Close
              </Button>
              <Button
                onClick={() => {
                  updateUserPreferences({
                    email_notifications: true,
                    push_notifications: true,
                    sms_notifications: false,
                    quiet_hours: { start: '22:00', end: '07:00' },
                    categories: ['transport', 'attendance', 'academic', 'safety']
                  });
                }}
                variant="outline"
              >
                Reset to Defaults
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationsDashboard;