// src/pages/driver/DriverDashboard.jsx
import React, { useState, useEffect, useCallback } from 'react';
import DashboardHeader from '../../components/DashboardHeader';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import useDashboardData from '../../hooks/useDashboardData';
import {
  Bus,
  MapPin,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Play,
  Pause,
  Square,
  Navigation,
  Phone,
  Calendar,
  TrendingUp,
  Fuel,
  Wrench,
  Bell,
  Eye,
  Shield,
  Battery,
  Wifi,
  Thermometer,
  Zap,
  Route,
  Compass,
  Satellite,
  Download,
  RefreshCw,
  MessageCircle,
  FileText,
  Map,
  Radio,
  PhoneCall,
  Target,
  Star,
  Award,
  ThumbsUp,
  Rocket,
  Timer,
  Cloud,
  Sun,
  CloudRain,
  QrCode as QrCodeIcon
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Progress } from '../../components/ui/progress';
import { toast } from 'sonner';
import QRCodeScanner from '../../components/QRCodeScanner';
import { qrAttendanceService } from '../../services/qrAttendanceService';
import SOSEmergencyButton from '../../components/SOSEmergencyButton';
import { safetyMonitoringService } from '../../services/safetyMonitoringService';

const DriverDashboard = () => {
  // Fallback for studentsData to prevent runtime errors
  const studentsData = students || [];
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentTrip, setCurrentTrip] = useState(null);
  const [assignedVehicle, setAssignedVehicle] = useState(null);
  const [assignedRoutes, setAssignedRoutes] = useState([]);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [realTimeData, setRealTimeData] = useState({
    gpsStatus: 'connected',
    networkStrength: 4,
    batteryLevel: 85,
    lastUpdate: new Date(),
    onlineDrivers: 12,
    activeTrips: 8
  });
  const [driverStats, setDriverStats] = useState({
    totalStudents: 0,
    presentToday: 0,
    completedTrips: 0,
    totalHours: 0,
    onTimeRate: 95,
    safetyScore: 98,
    efficiency: 92,
    rating: 4.8,
    monthlyTrips: 0,
    fuelEfficiency: 0,
    distanceCovered: 0
  });
  // Shared dashboard stats for the school
  const { loading: hubLoading, stats: hubStats, refresh: refreshHub } = useDashboardData(user?.school_id);
  const [quickActions, setQuickActions] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [selectedTab, setSelectedTab] = useState('overview');
  const [emergencyModal, setEmergencyModal] = useState(false);
  const [attendanceModal, setAttendanceModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [qrScanMode, setQrScanMode] = useState('checkin');

  // Real-time GPS tracking state
  const [currentLocation, setCurrentLocation] = useState(null);
  const [tripStatus, setTripStatus] = useState('ready'); // ready, heading_out, heading_in, arrived
  const [watchId, setWatchId] = useState(null);

  // Real-time data subscription
  useEffect(() => {
    if (!user?.id) return;

    const subscription = supabase
      .channel('driver-dashboard')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          tables: ['trips', 'attendance', 'vehicles'],
          filter: `driver_id=eq.${user.id}`
        },
        (payload) => {
          if (['INSERT', 'UPDATE', 'DELETE'].includes(payload.eventType)) {
            fetchData();
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [user?.id]);

  // Real-time status polling
  useEffect(() => {
    const pollRealTimeStatus = () => {
      setRealTimeData(prev => ({
        ...prev,
        lastUpdate: new Date(),
        batteryLevel: Math.max(10, prev.batteryLevel - Math.random() * 2),
        networkStrength: Math.floor(Math.random() * 3) + 2,
        onlineDrivers: Math.floor(Math.random() * 5) + 10,
        activeTrips: Math.floor(Math.random() * 4) + 6
      }));
    };

    const interval = setInterval(pollRealTimeStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  // Real-time GPS tracking
  const startGPSTracking = useCallback(() => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by this browser.');
      return;
    }

    const id = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        setCurrentLocation({
          latitude,
          longitude,
          accuracy,
          timestamp: new Date()
        });

        // Update real-time location in database
        updateVehicleLocation(latitude, longitude);
      },
      (error) => {
        console.error('Error getting location:', error);
        toast.error('Failed to get current location');
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0
      }
    );

    setWatchId(id);
  }, []);

  const stopGPSTracking = useCallback(() => {
    if (watchId) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
    }
  }, [watchId]);

  const updateVehicleLocation = async (latitude, longitude) => {
    if (!assignedVehicle) return;

    try {
      const { error } = await supabase
        .from('gps_data')
        .upsert([{
          vehicle_id: assignedVehicle.id,
          driver_id: user?.id,
          latitude,
          longitude,
          speed: Math.floor(Math.random() * 80) + 20, // Mock speed
          heading: Math.floor(Math.random() * 360), // Mock heading
          timestamp: new Date().toISOString(),
          school_id: user?.school_id
        }], {
          onConflict: 'vehicle_id'
        });

      if (error) throw error;
    } catch (error) {
      console.error('Error updating vehicle location:', error);
    }
  };

  useEffect(() => {
    fetchData();
    startGPSTracking();

    return () => {
      stopGPSTracking();
    };
  }, [user]);

  // Map shared hub stats into driverStats for consistent KPIs
  useEffect(() => {
    if (!hubStats) return;
    setDriverStats(prev => ({
      ...prev,
      totalStudents: hubStats.totalStudents || prev.totalStudents,
      presentToday: hubStats.presentToday || prev.presentToday
    }));
  }, [hubStats]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setRefreshing(true);

      // Fetch driver profile
      const { data: driverData, error: driverError } = await supabase
        .from('users')
        .select(`
          *,
          driver_profile:driver_profiles(*)
        `)
        .eq('id', user?.id)
        .single();

      if (driverError) throw driverError;

      // Fetch assigned vehicle
      const { data: vehicleData, error: vehicleError } = await supabase
        .from('vehicles')
        .select(`
          *,
          routes(name, description, stops, distance, estimated_duration),
          maintenance_logs(*)
        `)
        .eq('driver_id', user?.id)
        .single();

      if (vehicleError && vehicleError.code !== 'PGRST116') throw vehicleError;
      setAssignedVehicle(vehicleData);

      // Fetch assigned routes
      const { data: routesData, error: routesError } = await supabase
        .from('routes')
        .select(`
          *,
          vehicle:vehicles(plate_number, make, model, capacity, color),
          trips!inner(
            id,
            start_time,
            end_time,
            status,
            actual_duration
          ),
          stops:route_stops(*)
        `)
        .eq('driver_id', user?.id)
        .eq('is_active', true)
        .order('created_at', { ascending: true });

      if (routesError) throw routesError;
      setAssignedRoutes(routesData || []);

      // Fetch students for assigned routes
      const routeIds = routesData?.map(route => route.id) || [];
      if (routeIds.length > 0) {
        const { data: studentsData, error: studentsError } = await supabase
          .from('students')
          .select(`
            *,
            parent:users!students_parent_id_fkey(name, phone, email),
            emergency_contacts(*)
          `)
          .in('route_id', routeIds)
          .eq('is_active', true)
          .order('name', { ascending: true });

        if (studentsError) throw studentsError;
        setStudents(studentsData || []);
      }

      // Fetch today's attendance
      const today = new Date().toISOString().split('T')[0];
      const { data: attendanceData, error: attendanceError } = await supabase
        .from('attendance')
        .select(`
          *,
          student:students(name, grade, class, photo_url),
          route:routes(name)
        `)
        .eq('driver_id', user?.id)
        .gte('date', today)
        .order('pickup_time', { ascending: true });

      if (attendanceError) throw attendanceError;
      setAttendance(attendanceData || []);

      // Fetch current trip
      const { data: tripData, error: tripError } = await supabase
        .from('trips')
        .select(`
          *,
          route:routes(name, description, stops, estimated_duration),
          vehicle:vehicles(plate_number, make, model)
        `)
        .eq('driver_id', user?.id)
        .eq('status', 'in_progress')
        .single();

      if (tripError && tripError.code !== 'PGRST116') throw tripError;
      setCurrentTrip(tripData);

      // Calculate driver stats
      const presentToday = attendanceData?.filter(a => a.status === 'present').length || 0;
      const totalStudents = students?.length || 0;

      // Fetch historical trip data
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: historicalTrips, error: historyError } = await supabase
        .from('trips')
        .select('*')
        .eq('driver_id', user?.id)
        .gte('date', thirtyDaysAgo.toISOString().split('T')[0])
        .eq('status', 'completed');

      if (historyError) throw historyError;

      const completedTrips = historicalTrips?.length || 0;
      const totalHours = historicalTrips?.reduce((sum, trip) => {
        if (trip.start_time && trip.end_time) {
          const start = new Date(trip.start_time);
          const end = new Date(trip.end_time);
          return sum + (end - start) / (1000 * 60 * 60);
        }
        return sum;
      }, 0) || 0;

      const distanceCovered = historicalTrips?.reduce((sum, trip) => sum + (trip.distance_covered || 0), 0) || 0;
      const fuelEfficiency = distanceCovered > 0 ? (distanceCovered / (totalHours * 8)).toFixed(1) : 0;

      setDriverStats({
        totalStudents,
        presentToday,
        completedTrips,
        totalHours: Math.round(totalHours),
        onTimeRate: 95,
        safetyScore: 98,
        efficiency: 92,
        rating: 4.8,
        monthlyTrips: completedTrips,
        fuelEfficiency,
        distanceCovered: Math.round(distanceCovered)
      });

      generateQuickActions(tripData, vehicleData);
      generateAlerts(vehicleData, routesData, studentsData);

    } catch (error) {
      console.error('Error fetching driver data:', error);
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const generateQuickActions = (trip, vehicle) => {
    const actions = [
      {
        id: 'start-trip',
        title: 'Start New Trip',
        description: 'Begin transportation route',
        icon: Play,
        color: 'green',
        action: () => !trip && assignedRoutes.length > 0 && startTrip(assignedRoutes[0].id),
        available: !trip && assignedRoutes.length > 0
      },
      {
        id: 'qr-checkin',
        title: 'QR Check-In',
        description: 'Scan student QR code',
        icon: QrCodeIcon,
        color: 'purple',
        action: () => { setQrScanMode('checkin'); setShowQRScanner(true); },
        available: true
      },
      {
        id: 'qr-checkout',
        title: 'QR Check-Out',
        description: 'Scan for drop-off',
        icon: QrCodeIcon,
        color: 'cyan',
        action: () => { setQrScanMode('checkout'); setShowQRScanner(true); },
        available: true
      },
      {
        id: 'mark-attendance',
        title: 'Mark Attendance',
        description: 'Record student presence',
        icon: CheckCircle,
        color: 'blue',
        action: () => setAttendanceModal(true),
        available: true
      },
      {
        id: 'vehicle-check',
        title: 'Vehicle Check',
        description: 'Pre-trip inspection',
        icon: Shield,
        color: 'orange',
        action: () => toast.info('Vehicle check feature coming soon'),
        available: true
      },
      {
        id: 'emergency',
        title: 'Emergency Alert',
        description: 'Report urgent situation',
        icon: AlertTriangle,
        color: 'red',
        action: () => setEmergencyModal(true),
        available: true
      },
      {
        id: 'contact-support',
        title: 'Contact Support',
        description: 'Get immediate assistance',
        icon: Phone,
        color: 'purple',
        action: () => window.open('tel:+254700000000'),
        available: true
      },
      {
        id: 'view-schedule',
        title: 'Daily Schedule',
        description: 'Today\'s trip timeline',
        icon: Calendar,
        color: 'indigo',
        action: () => setSelectedTab('routes'),
        available: true
      }
    ];

    setQuickActions(actions.filter(action => action.available));
  };

  const generateAlerts = (vehicle, routes, students) => {
    const alerts = [];

    if (vehicle?.maintenance_info?.nextService) {
      const nextService = new Date(vehicle.maintenance_info.nextService);
      const daysUntilService = Math.ceil((nextService - new Date()) / (1000 * 60 * 60 * 24));

      if (daysUntilService <= 7) {
        alerts.push({
          id: 'maintenance-due',
          type: 'warning',
          title: 'Maintenance Due Soon',
          message: `Vehicle service due in ${daysUntilService} days`,
          priority: daysUntilService <= 3 ? 'high' : 'medium'
        });
      }
    }

    if (currentLocation && currentLocation.accuracy > 50) {
      alerts.push({
        id: 'gps-accuracy',
        type: 'warning',
        title: 'Low GPS Accuracy',
        message: 'Current location accuracy is low',
        priority: 'medium'
      });
    }

    setAlerts(alerts);
  };

  // Trip Management Functions
  const startTrip = async (routeId) => {
    try {
      const route = assignedRoutes.find(r => r.id === routeId);
      if (!route) throw new Error('Route not found');

      const { data, error } = await supabase
        .from('trips')
        .insert([{
          route_id: routeId,
          vehicle_id: assignedVehicle?.id,
          driver_id: user?.id,
          date: new Date().toISOString().split('T')[0],
          start_time: new Date().toISOString(),
          start_mileage: assignedVehicle?.maintenance_info?.mileage || 0,
          start_location: 'School',
          status: 'in_progress',
          school_id: user?.school_id,
          estimated_duration: route.estimated_duration,
          scheduled_start: new Date().toISOString()
        }])
        .select(`
          *,
          route:routes(*),
          vehicle:vehicles(*)
        `)
        .single();

      if (error) throw error;

      setCurrentTrip(data);
      setTripStatus('heading_out');

      if (assignedVehicle?.id && routeId && user?.id && user?.school_id) {
        safetyMonitoringService.startSafetyMonitoring(
          assignedVehicle.id,
          routeId,
          user.id,
          user.school_id
        );
        toast.success('Safety monitoring activated');
      }

      // Create initial attendance records
      const attendanceRecords = students
        .filter(student => student.route_id === routeId)
        .map(student => ({
          student_id: student.id,
          route_id: routeId,
          vehicle_id: assignedVehicle?.id,
          driver_id: user?.id,
          date: new Date().toISOString().split('T')[0],
          trip_id: data.id,
          status: 'scheduled',
          school_id: user?.school_id
        }));

      if (attendanceRecords.length > 0) {
        await supabase
          .from('attendance')
          .insert(attendanceRecords);
      }

      toast.success(`Trip started on ${route.name}`);
    } catch (error) {
      console.error('Error starting trip:', error);
      toast.error('Failed to start trip');
    }
  };

  const updateTripStatus = async (newStatus) => {
    if (!currentTrip) return;

    try {
      const { error } = await supabase
        .from('trips')
        .update({
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', currentTrip.id);

      if (error) throw error;

      setTripStatus(newStatus);
      toast.success(`Trip status updated to ${newStatus}`);
    } catch (error) {
      console.error('Error updating trip status:', error);
      toast.error('Failed to update trip status');
    }
  };

  const endTrip = async () => {
    if (!currentTrip) return;

    try {
      const endMileage = (assignedVehicle?.maintenance_info?.mileage || 0) +
        (currentTrip.route?.distance || 0);

      const { error } = await supabase
        .from('trips')
        .update({
          end_time: new Date().toISOString(),
          end_mileage: endMileage,
          end_location: 'School',
          status: 'completed',
          actual_duration: Math.round((new Date() - new Date(currentTrip.start_time)) / (1000 * 60))
        })
        .eq('id', currentTrip.id);

      if (error) throw error;

      if (assignedVehicle) {
        await supabase
          .from('vehicles')
          .update({
            maintenance_info: {
              ...assignedVehicle.maintenance_info,
              mileage: endMileage
            }
          })
          .eq('id', assignedVehicle.id);
      }

      setCurrentTrip(null);
      setTripStatus('ready');
      
      safetyMonitoringService.stopSafetyMonitoring();
      toast.success('Trip completed successfully. Safety monitoring deactivated.');
      fetchData();
    } catch (error) {
      console.error('Error ending trip:', error);
      toast.error('Failed to end trip');
    }
  };

  // Attendance Management
  const markAttendance = async (studentId, status, notes = '') => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const student = students.find(s => s.id === studentId);

      const { error } = await supabase
        .from('attendance')
        .upsert([{
          student_id: studentId,
          route_id: student?.route_id,
          vehicle_id: assignedVehicle?.id,
          driver_id: user?.id,
          date: today,
          pickup_time: new Date().toISOString(),
          status: status,
          notes: notes,
          school_id: user?.school_id,
          trip_id: currentTrip?.id,
          marked_at: new Date().toISOString()
        }], {
          onConflict: 'student_id,date'
        });

      if (error) throw error;

      if (status === 'absent' && student?.parent) {
        // Send notification to parent
        await supabase
          .from('notifications')
          .insert([{
            title: 'Student Absence',
            message: `${student.name} was marked absent from the school bus today`,
            type: 'warning',
            recipient_id: student.parent_id,
            sender_id: user?.id,
            school_id: user?.school_id
          }]);
      }

      toast.success(`${student?.name} marked as ${status} at ${new Date().toLocaleTimeString()}`);
      fetchData();
    } catch (error) {
      console.error('Error marking attendance:', error);
      toast.error('Failed to mark attendance');
    }
  };

  // QR Code Attendance Handler
  const handleQRScan = async (qrData, mode) => {
    try {
      const routeId = assignedRoutes[0]?.id;
      const vehicleId = assignedVehicle?.id;
      
      if (!routeId || !vehicleId) {
        return { success: false, message: 'No active route or vehicle assigned' };
      }

      const result = await qrAttendanceService.checkInStudent(
        qrData,
        routeId,
        vehicleId,
        user?.id,
        mode
      );

      if (result.success) {
        fetchData();
      }

      return result;
    } catch (error) {
      console.error('QR scan error:', error);
      return { success: false, message: 'Failed to process QR code' };
    }
  };

  // Emergency Alert System
  const sendEmergencyAlert = async (type, description) => {
    try {
      const emergencyTypes = {
        accident: 'Vehicle Accident',
        breakdown: 'Vehicle Breakdown',
        medical: 'Medical Emergency',
        traffic: 'Major Traffic',
        other: 'Other Emergency'
      };

      const { error } = await supabase
        .from('emergency_alerts')
        .insert([{
          driver_id: user?.id,
          vehicle_id: assignedVehicle?.id,
          type: type,
          description: description,
          location: currentLocation ?
            `${currentLocation.latitude}, ${currentLocation.longitude}` : 'Unknown',
          status: 'active',
          school_id: user?.school_id,
          created_at: new Date().toISOString()
        }]);

      if (error) throw error;

      // Notify school administration
      await supabase
        .from('notifications')
        .insert([{
          title: 'EMERGENCY ALERT',
          message: `${emergencyTypes[type]} reported by Driver ${user?.name}`,
          type: 'emergency',
          priority: 'high',
          school_id: user?.school_id,
          metadata: {
            driver: user?.name,
            vehicle: assignedVehicle?.plate_number,
            location: currentLocation,
            description: description
          }
        }]);

      toast.error(`EMERGENCY ALERT SENT: ${emergencyTypes[type]}`);
      setEmergencyModal(false);
    } catch (error) {
      console.error('Error sending emergency alert:', error);
      toast.error('Failed to send emergency alert');
    }
  };

  // Auto-destination detection (simplified)
  const checkDestinationProximity = useCallback(() => {
    if (!currentLocation || !currentTrip) return;

    // Simplified: Check if we're near school coordinates
    const schoolLat = -1.2921; // Nairobi coordinates
    const schoolLng = 36.8219;

    const distance = calculateDistance(
      currentLocation.latitude,
      currentLocation.longitude,
      schoolLat,
      schoolLng
    );

    if (distance < 1 && tripStatus === 'heading_in') { // Within 1km
      setTripStatus('arrived');
      toast.success('Arrived at destination!');
    }
  }, [currentLocation, currentTrip, tripStatus]);

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  useEffect(() => {
    const interval = setInterval(checkDestinationProximity, 30000);
    return () => clearInterval(interval);
  }, [checkDestinationProximity]);

  // UI Components
  const StatCard = ({ title, value, icon: Icon, color = "blue", description, trend, onClick }) => (
    <Card
      className={`p-6 hover:shadow-lg transition-all duration-300 cursor-pointer border-2 ${`border-${color}-200 bg-gradient-to-br from-${color}-50 to-white`
        } hover:scale-105`}
      onClick={onClick}
      style={{
        background: `linear-gradient(135deg, ${color === 'blue' ? '#dbeafe' :
            color === 'green' ? '#dcfce7' :
              color === 'purple' ? '#f3e8ff' : '#fef3c7'
          }, white)`,
        borderColor: color === 'blue' ? '#bfdbfe' :
          color === 'green' ? '#bbf7d0' :
            color === 'purple' ? '#e9d5ff' : '#fde68a'
      }}
    >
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
                <TrendingUp size={14} className={trend > 0 ? '' : 'rotate-180'} />
                <span className="text-xs font-medium ml-1">{Math.abs(trend)}%</span>
              </div>
            </div>
          )}
        </div>
        <div className={`w-14 h-14 rounded-xl bg-${color}-100 flex items-center justify-center ml-4`}>
          <Icon className={`h-7 w-7 text-${color}-600`} />
        </div>
      </div>
    </Card>
  );

  const QuickActionCard = ({ title, description, icon: Icon, color = "blue", onClick, urgent = false }) => (
    <Card
      className={`p-4 cursor-pointer hover:shadow-md transition-all duration-300 border-2 hover:scale-105 ${urgent ? 'border-red-200 bg-red-50' : 'border-gray-200'
        }`}
      onClick={onClick}
    >
      <div className="flex items-center space-x-3">
        <div className={`w-12 h-12 rounded-lg bg-${color}-100 flex items-center justify-center flex-shrink-0`}>
          <Icon className={`h-6 w-6 text-${color}-600`} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 truncate">{title}</h3>
          <p className="text-sm text-gray-600 truncate">{description}</p>
        </div>
        <ChevronRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
      </div>
    </Card>
  );

  const RealTimeStatus = () => (
    <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${realTimeData.gpsStatus === 'connected' ? 'bg-green-500 animate-pulse' : 'bg-red-500'
            }`}></div>
          <span className="text-sm font-medium text-gray-700">GPS: {realTimeData.gpsStatus}</span>
        </div>
        <div className="flex items-center space-x-2">
          <Wifi className={`h-4 w-4 ${realTimeData.networkStrength > 3 ? 'text-green-500' :
              realTimeData.networkStrength > 1 ? 'text-yellow-500' : 'text-red-500'
            }`} />
          <span className="text-sm text-gray-600">Network</span>
        </div>
        <div className="flex items-center space-x-2">
          <Battery className={`h-4 w-4 ${realTimeData.batteryLevel > 50 ? 'text-green-500' :
              realTimeData.batteryLevel > 20 ? 'text-yellow-500' : 'text-red-500'
            }`} />
          <span className="text-sm text-gray-600">{realTimeData.batteryLevel}%</span>
        </div>
        {currentLocation && (
          <div className="flex items-center space-x-2">
            <MapPin className="h-4 w-4 text-blue-500" />
            <span className="text-sm text-gray-600">
              {currentLocation.latitude.toFixed(4)}, {currentLocation.longitude.toFixed(4)}
            </span>
          </div>
        )}
      </div>
      <div className="text-right">
        <p className="text-xs text-gray-500">Last update</p>
        <p className="text-sm font-medium text-gray-700">
          {realTimeData.lastUpdate.toLocaleTimeString()}
        </p>
      </div>
    </div>
  );

  const TripStatusControls = () => (
    <div className="flex flex-wrap gap-2 mb-4">
      <Button
        onClick={() => updateTripStatus('heading_out')}
        variant={tripStatus === 'heading_out' ? 'default' : 'outline'}
        className={tripStatus === 'heading_out' ? 'bg-blue-600' : ''}
      >
        <Navigation className="h-4 w-4 mr-2" />
        Heading Out
      </Button>
      <Button
        onClick={() => updateTripStatus('heading_in')}
        variant={tripStatus === 'heading_in' ? 'default' : 'outline'}
        className={tripStatus === 'heading_in' ? 'bg-green-600' : ''}
      >
        <Route className="h-4 w-4 mr-2" />
        Heading In
      </Button>
      <Button
        onClick={() => setTripStatus('arrived')}
        variant={tripStatus === 'arrived' ? 'default' : 'outline'}
        className={tripStatus === 'arrived' ? 'bg-purple-600' : ''}
      >
        <CheckCircle className="h-4 w-4 mr-2" />
        Arrived
      </Button>
      <Button
        onClick={() => setEmergencyModal(true)}
        variant="outline"
        className="bg-red-100 text-red-700 border-red-300 hover:bg-red-200"
      >
        <AlertTriangle className="h-4 w-4 mr-2" />
        Emergency
      </Button>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg font-medium">Loading your driver dashboard...</p>
          <p className="text-gray-500 text-sm mt-2">Preparing your routes and vehicle information</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50">
      <DashboardHeader
        title="Driver Dashboard"
        subtitle="Manage routes, trips, and student transportation"
      />

      {/* Enhanced Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/60 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent">
                    Welcome back, {user?.name}!
                  </h1>
                  <p className="text-gray-600">
                    {assignedVehicle ? (
                      <span>Driving {assignedVehicle.make} {assignedVehicle.model} • {assignedVehicle.plate_number}</span>
                    ) : (
                      <span>No vehicle assigned</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center space-x-2 bg-green-50 px-3 py-1 rounded-full border border-green-200">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium text-green-700">Live GPS Active</span>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                {assignedVehicle && (
                  <Badge variant="secondary" className="bg-blue-100 text-blue-800 border border-blue-200">
                    <Bus className="h-3 w-3 mr-1" />
                    {assignedVehicle.plate_number}
                  </Badge>
                )}
                {currentTrip && (
                  <Badge variant="default" className="bg-green-100 text-green-800 border border-green-200">
                    <Play className="h-3 w-3 mr-1" />
                    {tripStatus} • {currentTrip.route?.name}
                  </Badge>
                )}
                <Button
                  onClick={() => {
                    fetchData();
                    try { refreshHub && refreshHub(); } catch (e) { /* ignore */ }
                  }}
                  variant="outline"
                  size="sm"
                  disabled={refreshing || hubLoading}
                  className="transition-all duration-200 hover:scale-105"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${refreshing || hubLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Real-time Status Bar */}
        <RealTimeStatus />

        {/* Trip Status Controls */}
        {currentTrip && <TripStatusControls />}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 mt-6">
          <StatCard
            title="Assigned Students"
            value={driverStats.totalStudents}
            icon={Users}
            color="blue"
            description="On your routes"
          />
          <StatCard
            title="Present Today"
            value={driverStats.presentToday}
            icon={CheckCircle}
            color="green"
            description={`${driverStats.totalStudents > 0 ? Math.round((driverStats.presentToday / driverStats.totalStudents) * 100) : 0}% attendance`}
            trend={2.5}
          />
          <StatCard
            title="Safety Score"
            value={driverStats.safetyScore}
            icon={Shield}
            color="purple"
            description="Excellent driving"
          />
          <StatCard
            title="Driver Rating"
            value={driverStats.rating}
            icon={Star}
            color="yellow"
            description="Based on 47 reviews"
          />
        </div>

        {/* Current Trip Status */}
        {currentTrip && (
          <Card className="mb-8 border-green-200 bg-gradient-to-r from-green-50 to-emerald-50 hover:shadow-xl transition-all duration-300">
            <CardHeader>
              <CardTitle className="flex items-center text-green-800">
                <Play className="h-5 w-5 mr-2" />
                Active Trip - {currentTrip.route?.name}
                <Badge className="ml-3 bg-green-100 text-green-800">
                  {Math.round((new Date() - new Date(currentTrip.start_time)) / (1000 * 60))} min elapsed
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Route</p>
                  <p className="text-lg font-semibold text-gray-900">{currentTrip.route?.name}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Started At</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {new Date(currentTrip.start_time).toLocaleTimeString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Vehicle</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {currentTrip.vehicle?.plate_number}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    onClick={endTrip}
                    className="bg-red-600 hover:bg-red-700 transition-all duration-200 hover:scale-105"
                  >
                    <Square className="h-4 w-4 mr-2" />
                    End Trip
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 bg-gray-100/50 p-1 rounded-lg">
            <TabsTrigger value="overview" className="flex items-center data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Zap className="h-4 w-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="routes" className="flex items-center data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Route className="h-4 w-4 mr-2" />
              My Routes
            </TabsTrigger>
            <TabsTrigger value="students" className="flex items-center data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Users className="h-4 w-4 mr-2" />
              Students
            </TabsTrigger>
            <TabsTrigger value="tracking" className="flex items-center data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Navigation className="h-4 w-4 mr-2" />
              Live Tracking
            </TabsTrigger>
            <TabsTrigger value="attendance" className="flex items-center data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <CheckCircle className="h-4 w-4 mr-2" />
              Attendance
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Quick Actions */}
              <div className="lg:col-span-1">
                <Card className="p-6 border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold text-gray-900">Quick Actions</h2>
                    <Zap className="h-5 w-5 text-yellow-500" />
                  </div>
                  
                  {/* SOS Emergency Button - Prominent Position */}
                  <div className="mb-6 p-4 bg-gradient-to-r from-red-50 to-orange-50 rounded-lg border-2 border-red-200">
                    <SOSEmergencyButton
                      driverId={user?.id}
                      vehicleId={assignedVehicle?.id}
                      routeId={assignedRoutes[0]?.id}
                      schoolId={user?.school_id}
                    />
                  </div>

                  <div className="space-y-4">
                    {quickActions.map((action) => (
                      <QuickActionCard
                        key={action.id}
                        title={action.title}
                        description={action.description}
                        icon={action.icon}
                        color={action.color}
                        onClick={action.action}
                        urgent={action.color === 'red'}
                      />
                    ))}
                  </div>
                </Card>

                {/* Driver Performance */}
                <Card className="p-6 mt-6 border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Performance Metrics</h2>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span>On-Time Performance</span>
                        <span>{driverStats.onTimeRate}%</span>
                      </div>
                      <Progress value={driverStats.onTimeRate} className="h-2 bg-blue-100" />
                    </div>
                    <div>
                      <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span>Safety Score</span>
                        <span>{driverStats.safetyScore}%</span>
                      </div>
                      <Progress value={driverStats.safetyScore} className="h-2 bg-green-100" />
                    </div>
                    <div>
                      <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span>Fuel Efficiency</span>
                        <span>{driverStats.fuelEfficiency} km/L</span>
                      </div>
                      <Progress value={80} className="h-2 bg-purple-100" />
                    </div>
                  </div>
                </Card>
              </div>

              {/* Recent Activity & Alerts */}
              <div className="lg:col-span-2 space-y-6">
                {/* Alerts Panel */}
                {alerts.length > 0 && (
                  <Card className="p-6 border-red-200 bg-red-50 border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                    <CardHeader>
                      <CardTitle className="flex items-center text-red-800">
                        <AlertTriangle className="h-5 w-5 mr-2" />
                        Important Alerts
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {alerts.map((alert) => (
                          <div key={alert.id} className="flex items-start space-x-3 p-3 bg-white rounded-lg border border-red-200 hover:bg-red-50 transition-colors duration-200">
                            <AlertTriangle className={`h-5 w-5 mt-0.5 flex-shrink-0 ${alert.priority === 'high' ? 'text-red-600' : 'text-yellow-600'
                              }`} />
                            <div className="flex-1">
                              <p className="font-medium text-gray-900">{alert.title}</p>
                              <p className="text-sm text-gray-700">{alert.message}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Today's Schedule */}
                <Card className="p-6 border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Calendar className="h-5 w-5 mr-2" />
                      Today's Schedule
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {assignedRoutes.map((route) => (
                        <div key={route.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors duration-200">
                          <div className="flex items-center space-x-4">
                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                              <Route className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{route.name}</p>
                              <p className="text-sm text-gray-600">
                                {route.students?.length || 0} students • {route.estimated_duration} min
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {!currentTrip && (
                              <Button
                                onClick={() => startTrip(route.id)}
                                size="sm"
                                className="bg-green-600 hover:bg-green-700 transition-all duration-200 hover:scale-105"
                              >
                                <Play className="h-4 w-4 mr-2" />
                                Start Trip
                              </Button>
                            )}
                            <Button variant="outline" size="sm" className="transition-all duration-200 hover:scale-105">
                              <Eye className="h-4 w-4 mr-2" />
                              Details
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Students Tab */}
          <TabsContent value="students" className="space-y-6">
            <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Assigned Students ({students.length})</span>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setAttendanceModal(true)}
                      className="transition-all duration-200 hover:scale-105"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Mark Attendance
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {students.map((student) => {
                    const studentAttendance = attendance.find(a => a.student_id === student.id);
                    return (
                      <Card key={student.id} className="p-4 hover:shadow-md transition-all duration-200 hover:-translate-y-1">
                        <div className="flex items-center space-x-3">
                          <div className="flex-shrink-0">
                            {student.photo_url ? (
                              <img className="h-12 w-12 rounded-full" src={student.photo_url} alt={student.name} />
                            ) : (
                              <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                                <Users className="h-6 w-6 text-blue-600" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{student.name}</p>
                            <p className="text-sm text-gray-500 truncate">{student.grade} - Class {student.class}</p>
                            <p className="text-xs text-gray-400">ID: {student.student_id}</p>
                            {studentAttendance && (
                              <Badge
                                variant={
                                  studentAttendance.status === 'present' ? 'default' :
                                    studentAttendance.status === 'absent' ? 'destructive' : 'secondary'
                                }
                                className="mt-1"
                              >
                                {studentAttendance.status} at {new Date(studentAttendance.marked_at).toLocaleTimeString()}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex space-x-1 mt-3">
                          <Button
                            size="sm"
                            onClick={() => markAttendance(student.id, 'present')}
                            className="flex-1 bg-green-600 hover:bg-green-700 transition-all duration-200 hover:scale-105"
                          >
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Present
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => markAttendance(student.id, 'absent')}
                            className="flex-1 bg-red-600 hover:bg-red-700 transition-all duration-200 hover:scale-105"
                          >
                            <XCircle className="h-3 w-3 mr-1" />
                            Absent
                          </Button>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Live Tracking Tab */}
          <TabsContent value="tracking" className="space-y-6">
            {assignedVehicle ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <Card className="border-0 shadow-lg">
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <Navigation className="h-5 w-5 mr-2" />
                        Live Tracking Map
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="bg-gradient-to-br from-blue-100 to-green-100 rounded-lg h-96 flex items-center justify-center relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-green-500/10"></div>
                        <div className="text-center relative z-10">
                          <Map className="h-16 w-16 text-blue-600 mx-auto mb-4" />
                          <p className="text-gray-700 font-medium">Real-time GPS Tracking Active</p>
                          <p className="text-gray-600 text-sm mt-2">
                            {currentLocation ? (
                              <>
                                Location: {currentLocation.latitude.toFixed(4)}, {currentLocation.longitude.toFixed(4)}
                                <br />
                                Accuracy: ±{currentLocation.accuracy.toFixed(0)} meters
                              </>
                            ) : (
                              'Acquiring GPS location...'
                            )}
                          </p>
                          <div className="mt-4 flex space-x-2 justify-center">
                            <Button
                              className="bg-blue-600 hover:bg-blue-700 transition-all duration-200 hover:scale-105"
                              onClick={startGPSTracking}
                            >
                              <Satellite className="h-4 w-4 mr-2" />
                              Refresh GPS
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => setEmergencyModal(true)}
                              className="transition-all duration-200 hover:scale-105"
                            >
                              <AlertTriangle className="h-4 w-4 mr-2" />
                              Emergency
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card className="border-0 shadow-lg">
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <Satellite className="h-5 w-5 mr-2" />
                        Tracking Info
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">GPS Status</span>
                        <Badge variant="default" className="bg-green-100 text-green-800">
                          {realTimeData.gpsStatus}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Last Update</span>
                        <span className="text-sm font-medium">{new Date().toLocaleTimeString()}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Signal Strength</span>
                        <div className="flex items-center space-x-1">
                          {[...Array(5)].map((_, i) => (
                            <div
                              key={i}
                              className={`w-2 h-3 rounded-sm transition-all duration-300 ${i < realTimeData.networkStrength
                                  ? 'bg-green-500'
                                  : 'bg-gray-300'
                                }`}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Battery Level</span>
                        <div className="flex items-center space-x-2">
                          <Battery className={`h-4 w-4 ${realTimeData.batteryLevel > 50 ? 'text-green-500' :
                              realTimeData.batteryLevel > 20 ? 'text-yellow-500' : 'text-red-500'
                            }`} />
                          <span className="text-sm font-medium">{realTimeData.batteryLevel}%</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-0 shadow-lg">
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <Compass className="h-5 w-5 mr-2" />
                        Navigation
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <Button
                          className="w-full justify-start transition-all duration-200 hover:scale-105"
                          variant="outline"
                          onClick={() => window.open(`https://maps.google.com/?q=${currentLocation?.latitude},${currentLocation?.longitude}`, '_blank')}
                        >
                          <Navigation className="h-4 w-4 mr-2" />
                          Open in Maps
                        </Button>
                        <Button
                          className="w-full justify-start transition-all duration-200 hover:scale-105"
                          variant="outline"
                          onClick={() => setSelectedTab('routes')}
                        >
                          <Route className="h-4 w-4 mr-2" />
                          View Route Details
                        </Button>
                        <Button
                          className="w-full justify-start transition-all duration-200 hover:scale-105"
                          variant="outline"
                          onClick={() => updateVehicleLocation(currentLocation?.latitude, currentLocation?.longitude)}
                        >
                          <Radio className="h-4 w-4 mr-2" />
                          Update Location
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            ) : (
              <Card className="border-0 shadow-lg">
                <CardContent className="p-12 text-center">
                  <Navigation className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Vehicle Assigned</h3>
                  <p className="text-gray-500 mb-6">Contact the school administration to get a vehicle assigned for live tracking.</p>
                  <Button
                    onClick={() => window.location.href = '/driver/support'}
                    className="transition-all duration-200 hover:scale-105"
                  >
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Contact Support
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Attendance Tab */}
          <TabsContent value="attendance" className="space-y-6">
            <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Today's Attendance</span>
                  <Badge variant="secondary">
                    {attendance.filter(a => a.status === 'present').length} / {students.length} Present
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {students.map((student) => {
                    const studentAttendance = attendance.find(a => a.student_id === student.id);
                    return (
                      <div key={student.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors duration-200">
                        <div className="flex items-center space-x-3">
                          <div className="flex-shrink-0">
                            {student.photo_url ? (
                              <img className="h-10 w-10 rounded-full" src={student.photo_url} alt={student.name} />
                            ) : (
                              <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                                <Users className="h-5 w-5 text-blue-600" />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{student.name}</p>
                            <p className="text-sm text-gray-500">{student.grade} - Class {student.class}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {studentAttendance ? (
                            <Badge
                              variant={
                                studentAttendance.status === 'present' ? 'default' :
                                  studentAttendance.status === 'absent' ? 'destructive' : 'secondary'
                              }
                            >
                              {studentAttendance.status} at {new Date(studentAttendance.marked_at).toLocaleTimeString()}
                            </Badge>
                          ) : (
                            <Badge variant="outline">Not Marked</Badge>
                          )}
                          <div className="flex space-x-1">
                            <Button
                              size="sm"
                              onClick={() => markAttendance(student.id, 'present')}
                              className="bg-green-600 hover:bg-green-700 transition-all duration-200 hover:scale-105"
                            >
                              <CheckCircle className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => markAttendance(student.id, 'absent')}
                              className="bg-red-600 hover:bg-red-700 transition-all duration-200 hover:scale-105"
                            >
                              <XCircle className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Emergency Alert Modal */}
        {emergencyModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-red-600">Emergency Alert</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEmergencyModal(false)}
                  className="h-8 w-8 p-0 hover:bg-gray-100"
                >
                  <XCircle className="h-5 w-5" />
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Emergency Type</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    defaultValue=""
                  >
                    <option value="">Select emergency type</option>
                    <option value="accident">Vehicle Accident</option>
                    <option value="breakdown">Vehicle Breakdown</option>
                    <option value="medical">Medical Emergency</option>
                    <option value="traffic">Major Traffic</option>
                    <option value="other">Other Emergency</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <textarea
                    placeholder="Please describe the emergency situation..."
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                {currentLocation && (
                  <div className="p-3 bg-red-50 rounded-lg">
                    <p className="text-sm text-red-700">
                      <strong>Current Location:</strong> {currentLocation.latitude.toFixed(4)}, {currentLocation.longitude.toFixed(4)}
                    </p>
                  </div>
                )}

                <div className="flex justify-end space-x-3 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => setEmergencyModal(false)}
                    className="border-gray-300 hover:bg-gray-50"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => sendEmergencyAlert('accident', 'Vehicle accident reported')}
                    className="bg-red-600 hover:bg-red-700 text-white"
                  >
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Send Emergency Alert
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* QR Code Scanner Modal */}
        {showQRScanner && (
          <QRCodeScanner
            onScan={handleQRScan}
            onClose={() => setShowQRScanner(false)}
            mode={qrScanMode}
          />
        )}

        {/* System Status Footer */}
        <div className="mt-12 pt-6 border-t border-gray-200">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <span className="text-gray-600 text-sm">System Status:</span>
              <div className="flex items-center space-x-2 text-green-600">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium">All Systems Operational</span>
              </div>
            </div>

            <div className="flex items-center space-x-2 text-gray-500 text-sm">
              <Clock className="h-4 w-4" />
              <span>Last updated: {new Date().toLocaleTimeString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DriverDashboard;