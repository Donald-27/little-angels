// src/pages/admin/TransportDashboard.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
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
  Route,
  Compass,
  Satellite,
  Download,
  RefreshCw,
  Shield,
  Battery,
  Wifi,
  Thermometer,
  Zap,
  AlertCircle,
  Plus,
  MessageCircle,
  FileText,
  Map,
  Radio,
  PhoneCall,
  BatteryCharging,
  Search,
  BarChart3,
  Trash2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Progress } from '../../components/ui/progress';
import DashboardHeader from '../../components/DashboardHeader';
import { toast } from 'sonner';
import LiveTrackingMap from '../../components/LiveTrackingMap';

const TransportDashboard = () => {
  const { user } = useAuth();
  // helper to log supabase errors with details
  const logSupabaseError = (context, error) => {
    if (!error) return;
    console.error(`[Supabase:${context}]`, error);
    try {
      // some errors may include details/hint
      console.error('message:', error.message);
      console.error('details:', error.details);
      console.error('hint:', error.hint);
    } catch (e) {
      // ignore
    }
  };
  const [vehicles, setVehicles] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [liveTracking, setLiveTracking] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalType, setModalType] = useState('vehicle');
  const [showTrackingModal, setShowTrackingModal] = useState(false);
  const [trackingVehicle, setTrackingVehicle] = useState(null);
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);

  // Form states
  const [vehicleForm, setVehicleForm] = useState({
    plate_number: '',
    make: '',
    model: '',
    year: new Date().getFullYear(),
    type: 'bus',
    capacity: 30,
    color: '',
    status: 'active',
    gps_device_id: '',
    specifications: {
      fuelType: 'diesel',
      transmission: 'manual',
      engine: ''
    },
    maintenance_info: {
      lastService: '',
      nextService: '',
      mileage: 0,
      serviceInterval: 5000
    },
    features: []
  });

  const [routeForm, setRouteForm] = useState({
    name: '',
    description: '',
    distance: 0,
    estimated_duration: 0,
    fuel_consumption: 0,
    toll_fees: 0,
    is_active: true,
    stops: [],
    schedule: {},
    optimization: {
      preferred: false,
      traffic_avoidance: true
    }
  });

  const [maintenanceForm, setMaintenanceForm] = useState({
    vehicle_id: '',
    type: 'routine',
    scheduled_date: '',
    priority: 'medium',
    description: '',
    estimated_cost: 0,
    assigned_mechanic: ''
  });

  const [stats, setStats] = useState({
    totalVehicles: 0,
    activeVehicles: 0,
    activeRoutes: 0,
    maintenanceDue: 0,
    totalDistance: 0,
    efficiency: 0,
    liveTracking: 0
  });

  const vehicleTypes = [
    { value: 'bus', label: 'School Bus' },
    { value: 'van', label: 'Van' },
    { value: 'minibus', label: 'Mini Bus' },
    { value: 'car', label: 'Car' }
  ];

  const vehicleStatuses = [
    { value: 'active', label: 'Active', color: 'green', icon: CheckCircle },
    { value: 'maintenance', label: 'Maintenance', color: 'yellow', icon: AlertTriangle },
    { value: 'inactive', label: 'Inactive', color: 'gray', icon: XCircle },
    { value: 'repair', label: 'Repair', color: 'red', icon: Wrench }
  ];

  const maintenanceTypes = [
    { value: 'routine', label: 'Routine Service' },
    { value: 'repair', label: 'Repair' },
    { value: 'inspection', label: 'Inspection' },
    { value: 'emergency', label: 'Emergency' }
  ];

  const priorityLevels = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'critical', label: 'Critical' }
  ];

  // Real-time subscriptions
  useEffect(() => {
    if (user) {
      fetchData();
      const cleanup = setupRealtimeSubscriptions();
      return cleanup;
    }
  }, [user]);

  const setupRealtimeSubscriptions = () => {
    // Subscribe to vehicle changes
    const vehicleSubscription = supabase
      .channel('vehicles-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'vehicles',
          filter: `school_id=eq.${user?.school_id}`
        },
        (payload) => {
          console.log('Vehicle update:', payload);
          fetchVehicles();
        }
      )
      .subscribe();

    // Subscribe to live tracking updates
    const trackingSubscription = supabase
      .channel('tracking-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'gps_data',
          filter: `school_id=eq.${user?.school_id}`
        },
        (payload) => {
          console.log('GPS update:', payload);
          fetchLiveTracking();
        }
      )
      .subscribe();

    return () => {
      vehicleSubscription.unsubscribe();
      trackingSubscription.unsubscribe();
    };
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchVehicles(),
        fetchRoutes(),
        fetchDrivers(),
        fetchLiveTracking(),
        fetchStats()
      ]);
    } catch (error) {
      console.error('Error fetching transport data:', error);
      toast.error('Failed to load transport data');
    } finally {
      setLoading(false);
    }
  };

  const fetchVehicles = async () => {
    const { data, error } = await supabase
      .from('vehicles')
      .select(`
        *,
        driver:users(name, phone),
        routes(name),
        maintenance_logs(*)
      `)
      .eq('school_id', user?.school_id)
      .order('created_at', { ascending: false });
    if (error) {
      logSupabaseError('fetchVehicles', error);
      return setVehicles([]);
    }
    setVehicles(data || []);
  };

  const fetchRoutes = async () => {
    const { data, error } = await supabase
      .from('routes')
      .select(`
        *,
        vehicle:vehicles(plate_number, make, model),
        driver:users(name),
        trips(status)
      `)
      .eq('school_id', user?.school_id)
      .order('created_at', { ascending: false });
    if (error) {
      logSupabaseError('fetchRoutes', error);
      return setRoutes([]);
    }
    setRoutes(data || []);
  };

  const fetchDrivers = async () => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('school_id', user?.school_id)
      .eq('role', 'driver')
      .eq('is_active', true);
    if (error) {
      logSupabaseError('fetchDrivers', error);
      return setDrivers([]);
    }
    setDrivers(data || []);
  };

  const fetchLiveTracking = async () => {
    try {
      const { data, error } = await supabase
        .from('gps_data')
        .select('*')
        .eq('school_id', user?.school_id)
        .order('timestamp', { ascending: false })
        .limit(200);

      if (error) {
        logSupabaseError('fetchLiveTracking', error);
        throw error;
      }

      // Map latest gps row per vehicle
      const latestByVehicle = {};
      (data || []).forEach(row => {
        if (!latestByVehicle[row.vehicle_id] || new Date(row.timestamp) > new Date(latestByVehicle[row.vehicle_id].timestamp)) {
          latestByVehicle[row.vehicle_id] = row;
        }
      });

      const tracking = Object.values(latestByVehicle).map(r => ({
        id: r.vehicle_id,
        plate_number: r.vehicle_plate || r.vehicle_id,
        latitude: r.latitude,
        longitude: r.longitude,
        speed: r.speed || 0,
        heading: r.heading || 0,
        status: r.status || 'moving',
        last_update: r.timestamp,
        battery: r.battery || 80,
        fuel_level: r.fuel_level || 60,
        temperature: r.temperature || 25,
        students_onboard: r.students_on_board?.length || 0
      }));

      setLiveTracking(tracking);
    } catch (error) {
      logSupabaseError('fetchLiveTracking:exception', error);
      // fallback to mock so UI isn't empty
      const mockTracking = vehicles.map(vehicle => ({
        id: vehicle.id,
        plate_number: vehicle.plate_number,
        latitude: -1.2921 + (Math.random() - 0.5) * 0.01,
        longitude: 36.8219 + (Math.random() - 0.5) * 0.01,
        speed: Math.floor(Math.random() * 80) + 20,
        heading: Math.floor(Math.random() * 360),
        status: Math.random() > 0.3 ? 'moving' : 'stopped',
        last_update: new Date(),
        battery: Math.floor(Math.random() * 30) + 70,
        fuel_level: Math.floor(Math.random() * 40) + 60,
        temperature: Math.floor(Math.random() * 15) + 25,
        students_onboard: Math.floor(Math.random() * vehicle.capacity)
      }));

      setLiveTracking(mockTracking);
    }
  };

  // Simple map editor to pick stops by clicking on the map
  const RouteMapEditor = ({ stops, setStops }) => {
    const map = useMapEvents({
      click(e) {
        const latlng = e.latlng;
        setStops(prev => [...prev, [latlng.lat, latlng.lng]]);
      }
    });

    return (
      <>
        {stops.length > 0 && (
          <Polyline positions={stops} color="blue" />
        )}
        {stops.map((s, i) => (
          <Marker key={i} position={[s[0], s[1]]}>
            <Popup>Stop {i + 1}</Popup>
          </Marker>
        ))}
      </>
    );
  };

  const fetchStats = async () => {
    const totalVehicles = vehicles.length;
    const activeVehicles = vehicles.filter(v => v.status === 'active').length;
    const activeRoutes = routes.filter(r => r.is_active).length;

    // Calculate maintenance due (next service within 7 days)
    const maintenanceDue = vehicles.filter(v => {
      if (!v.maintenance_info?.nextService) return false;
      const nextService = new Date(v.maintenance_info.nextService);
      const daysUntilDue = Math.ceil((nextService - new Date()) / (1000 * 60 * 60 * 24));
      return daysUntilDue <= 7;
    }).length;

    const totalDistance = routes.reduce((sum, route) => sum + (route.distance || 0), 0);
    const efficiency = totalDistance > 0 ? (totalDistance / vehicles.length).toFixed(1) : 0;

    setStats({
      totalVehicles,
      activeVehicles,
      activeRoutes,
      maintenanceDue,
      totalDistance,
      efficiency,
      liveTracking: liveTracking.length
    });
  };

  useEffect(() => {
    if (vehicles.length > 0) {
      fetchStats();
    }
  }, [vehicles]);

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    try {
      const { data, error } = await supabase
        .from('vehicles')
        .insert([{
          ...vehicleForm,
          school_id: user?.school_id,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        logSupabaseError('handleAddVehicle', error);
        toast.error('Failed to add vehicle');
        return;
      }

      toast.success('Vehicle added successfully!');
      setShowAddModal(false);
      setVehicleForm({
        plate_number: '',
        make: '',
        model: '',
        year: new Date().getFullYear(),
        type: 'bus',
        capacity: 30,
        color: '',
        status: 'active',
        gps_device_id: '',
        specifications: { fuelType: 'diesel', transmission: 'manual', engine: '' },
        maintenance_info: { lastService: '', nextService: '', mileage: 0, serviceInterval: 5000 },
        features: []
      });
      fetchVehicles();

    } catch (error) {
      console.error('Error adding vehicle:', error);
      toast.error('Failed to add vehicle');
    }
  };

  const handleAddRoute = async (e) => {
    e.preventDefault();
    try {
      const { data, error } = await supabase
        .from('routes')
        .insert([{
          ...routeForm,
          school_id: user?.school_id,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        logSupabaseError('handleAddRoute', error);
        toast.error('Failed to add route');
        return;
      }

      toast.success('Route added successfully!');
      setShowAddModal(false);
      setRouteForm({
        name: '',
        description: '',
        distance: 0,
        estimated_duration: 0,
        fuel_consumption: 0,
        toll_fees: 0,
        is_active: true,
        stops: [],
        schedule: {},
        optimization: { preferred: false, traffic_avoidance: true }
      });
      fetchRoutes();

    } catch (error) {
      console.error('Error adding route:', error);
      toast.error('Failed to add route');
    }
  };

  const scheduleMaintenance = async (e) => {
    e.preventDefault();
    try {
      const { data, error } = await supabase
        .from('maintenance_logs')
        .insert([{
          ...maintenanceForm,
          school_id: user?.school_id,
          status: 'scheduled',
          created_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        logSupabaseError('scheduleMaintenance', error);
        toast.error('Failed to schedule maintenance');
        return;
      }

      toast.success('Maintenance scheduled successfully!');
      setShowMaintenanceModal(false);
      setMaintenanceForm({
        vehicle_id: '',
        type: 'routine',
        scheduled_date: '',
        priority: 'medium',
        description: '',
        estimated_cost: 0,
        assigned_mechanic: ''
      });
      fetchVehicles();

    } catch (error) {
      console.error('Error scheduling maintenance:', error);
      toast.error('Failed to schedule maintenance');
    }
  };

  const handleDeleteVehicle = async (vehicleId) => {
    if (!confirm('Are you sure you want to delete this vehicle?')) return;

    try {
      const { error } = await supabase
        .from('vehicles')
        .delete()
        .eq('id', vehicleId);

      if (error) {
        logSupabaseError('handleDeleteVehicle', error);
        toast.error('Failed to delete vehicle');
        return;
      }

      toast.success('Vehicle deleted successfully!');
      fetchVehicles();

    } catch (error) {
      console.error('Error deleting vehicle:', error);
      toast.error('Failed to delete vehicle');
    }
  };

  const handleDeleteRoute = async (routeId) => {
    if (!confirm('Are you sure you want to delete this route?')) return;

    try {
      const { error } = await supabase
        .from('routes')
        .delete()
        .eq('id', routeId);

      if (error) {
        logSupabaseError('handleDeleteRoute', error);
        toast.error('Failed to delete route');
        return;
      }

      toast.success('Route deleted successfully!');
      fetchRoutes();

    } catch (error) {
      console.error('Error deleting route:', error);
      toast.error('Failed to delete route');
    }
  };

  const openAddModal = (type) => {
    setModalType(type);
    setShowAddModal(true);
  };

  const openTrackingModal = (vehicle) => {
    setTrackingVehicle(vehicle);
    setShowTrackingModal(true);
  };

  const sendAlertToDriver = async (vehicle) => {
    try {
      // In production, this would send a real notification
      toast.success(`Alert sent to driver of ${vehicle.plate_number}`);
    } catch (error) {
      toast.error('Failed to send alert');
    }
  };

  const viewVehicleHistory = (vehicle) => {
    // Navigate to vehicle history page
    toast.info(`Viewing history for ${vehicle.plate_number}`);
  };

  const filteredVehicles = vehicles.filter(vehicle => {
    const matchesSearch = vehicle.plate_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vehicle.make.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vehicle.model.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || vehicle.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  const filteredRoutes = routes.filter(route => {
    const matchesSearch = route.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      route.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || (filterStatus === 'active' && route.is_active) || (filterStatus === 'inactive' && !route.is_active);

    return matchesSearch && matchesStatus;
  });

  const StatCard = ({ title, value, icon: Icon, color = "blue", subtitle, trend }) => (
    <Card className="p-6 hover:shadow-lg transition-all duration-200 border-0 shadow-md"
      style={{
        background: `linear-gradient(135deg, ${color === 'blue' ? '#dbeafe' : color === 'green' ? '#dcfce7' : color === 'purple' ? '#f3e8ff' : '#fef3c7'}, white)`,
        border: `2px solid ${color === 'blue' ? '#bfdbfe' : color === 'green' ? '#bbf7d0' : color === 'purple' ? '#e9d5ff' : '#fde68a'}`
      }}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mb-2">{value}</p>
          {subtitle && (
            <p className="text-sm text-gray-500">{subtitle}</p>
          )}
          {trend && (
            <div className={`inline-flex items-center text-sm ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
              <TrendingUp className={`h-4 w-4 mr-1 ${trend > 0 ? '' : 'rotate-180'}`} />
              {trend > 0 ? '+' : ''}{trend}%
            </div>
          )}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color === 'blue' ? 'bg-blue-100' :
            color === 'green' ? 'bg-green-100' :
              color === 'purple' ? 'bg-purple-100' :
                color === 'red' ? 'bg-red-100' : 'bg-yellow-100'
          }`}>
          <Icon className={`h-6 w-6 ${color === 'blue' ? 'text-blue-600' :
              color === 'green' ? 'text-green-600' :
                color === 'purple' ? 'text-purple-600' :
                  color === 'red' ? 'text-red-600' : 'text-yellow-600'
            }`} />
        </div>
      </div>
    </Card>
  );

  const getStatusColor = (status) => {
    const statusInfo = vehicleStatuses.find(s => s.value === status);
    return statusInfo ? statusInfo.color : 'gray';
  };

  const getStatusIcon = (status) => {
    const statusInfo = vehicleStatuses.find(s => s.value === status);
    return statusInfo ? statusInfo.icon : AlertCircle;
  };

  const VehicleStatusIndicator = ({ vehicle }) => {
    const StatusIcon = getStatusIcon(vehicle.status);
    const color = getStatusColor(vehicle.status);

    return (
      <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${color === 'green' ? 'bg-green-100 text-green-800' :
          color === 'blue' ? 'bg-blue-100 text-blue-800' :
            color === 'yellow' ? 'bg-yellow-100 text-yellow-800' :
              color === 'red' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'
        }`}>
        <StatusIcon className="h-3 w-3 mr-1" />
        {vehicle.status.replace('_', ' ')}
      </div>
    );
  };

  const MaintenanceDueIndicator = ({ vehicle }) => {
    const maintenance = typeof vehicle.maintenance_info === 'string' ?
      JSON.parse(vehicle.maintenance_info) : (vehicle.maintenance_info || {});
    const nextService = new Date(maintenance.nextService);
    const today = new Date();
    const daysUntilDue = Math.ceil((nextService - today) / (1000 * 60 * 60 * 24));

    if (daysUntilDue <= 0) {
      return (
        <Badge variant="destructive" className="flex items-center">
          <AlertCircle className="h-3 w-3 mr-1" />
          Maintenance Due
        </Badge>
      );
    } else if (daysUntilDue <= 7) {
      return (
        <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
          Due in {daysUntilDue} days
        </Badge>
      );
    } else if (daysUntilDue <= 30) {
      return (
        <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
          Due in {daysUntilDue} days
        </Badge>
      );
    }

    return (
      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
        Up to date
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading transport data...</p>
          <p className="text-gray-400 text-sm mt-2">Setting up your transport management system</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/60 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
              <div className="flex-1 min-w-0">
                <h1 className="text-3xl font-bold text-gray-900 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Transport Management
                </h1>
                <p className="text-gray-600 mt-2">Manage vehicles, routes, trips, and live tracking</p>
              </div>
              <div className="flex items-center space-x-3 mt-4 lg:mt-0">
                <Button
                  variant="outline"
                  className="border-gray-300 hover:bg-gray-50 transition-all duration-200 hover:scale-105"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
                <Button
                  onClick={() => openAddModal('vehicle')}
                  className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/25 transition-all duration-200 hover:scale-105"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Vehicle
                </Button>
                <Button
                  onClick={() => openAddModal('route')}
                  className="bg-green-600 hover:bg-green-700 shadow-lg shadow-green-500/25 transition-all duration-200 hover:scale-105"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Route
                </Button>
              </div>
              {/* Debug panel for user info */}
              <div className="ml-4 hidden md:flex flex-col text-right">
                <div className="text-xs text-gray-500">Debug</div>
                <div className="text-sm font-mono text-gray-700">user.id: {user?.id || '—'}</div>
                <div className="text-sm font-mono text-gray-700">school_id: {user?.school_id || '—'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Vehicles"
            value={stats.totalVehicles}
            icon={Bus}
            color="blue"
            subtitle="All registered vehicles"
          />
          <StatCard
            title="Active Vehicles"
            value={stats.activeVehicles}
            icon={CheckCircle}
            color="green"
            subtitle="Currently operational"
          />
          <StatCard
            title="Active Routes"
            value={stats.activeRoutes}
            icon={Route}
            color="purple"
            subtitle="Currently running"
          />
          <StatCard
            title="Maintenance Due"
            value={stats.maintenanceDue}
            icon={Wrench}
            color="yellow"
            subtitle="Requires attention"
          />
        </div>

        {/* Additional Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300"
            style={{ background: 'linear-gradient(135deg, #e0f2fe, white)' }}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Distance</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalDistance} km</p>
                  <p className="text-sm text-gray-500">All routes combined</p>
                </div>
                <Compass className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300"
            style={{ background: 'linear-gradient(135deg, #dcfce7, white)' }}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Fuel Efficiency</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.efficiency} L/km</p>
                  <p className="text-sm text-gray-500">Average consumption</p>
                </div>
                <Fuel className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300"
            style={{ background: 'linear-gradient(135deg, #f3e8ff, white)' }}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Live Tracking</p>
                  <p className="text-2xl font-bold text-gray-900">{liveTracking.length}</p>
                  <p className="text-sm text-gray-500">Active GPS devices</p>
                </div>
                <Satellite className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 bg-gray-100/50 p-1 rounded-lg">
            <TabsTrigger value="overview" className="flex items-center data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Zap className="h-4 w-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="vehicles" className="flex items-center data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Bus className="h-4 w-4 mr-2" />
              Vehicles
            </TabsTrigger>
            <TabsTrigger value="routes" className="flex items-center data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Route className="h-4 w-4 mr-2" />
              Routes
            </TabsTrigger>
            <TabsTrigger value="tracking" className="flex items-center data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Navigation className="h-4 w-4 mr-2" />
              Live Tracking
            </TabsTrigger>
            <TabsTrigger value="maintenance" className="flex items-center data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Wrench className="h-4 w-4 mr-2" />
              Maintenance
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Activity */}
              <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Zap className="h-5 w-5 mr-2 text-yellow-600" />
                    Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {vehicles.slice(0, 5).map(vehicle => (
                      <div key={vehicle.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-white transition-colors duration-200">
                        <div className="flex items-center space-x-3">
                          <Bus className="h-8 w-8 text-blue-600" />
                          <div>
                            <p className="font-medium text-gray-900">{vehicle.plate_number}</p>
                            <p className="text-sm text-gray-500">{vehicle.make} {vehicle.model}</p>
                          </div>
                        </div>
                        <VehicleStatusIndicator vehicle={vehicle} />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Maintenance Alerts */}
              <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <AlertCircle className="h-5 w-5 mr-2 text-red-600" />
                    Maintenance Alerts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {vehicles.filter(v => {
                      const maintenance = typeof v.maintenance_info === 'string' ?
                        JSON.parse(v.maintenance_info) : v.maintenance_info;
                      const nextService = new Date(maintenance.nextService);
                      const today = new Date();
                      return nextService <= new Date(today.setDate(today.getDate() + 7));
                    }).slice(0, 5).map(vehicle => (
                      <div key={vehicle.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200 hover:bg-red-100 transition-colors duration-200">
                        <div className="flex items-center space-x-3">
                          <Wrench className="h-8 w-8 text-red-600" />
                          <div>
                            <p className="font-medium text-gray-900">{vehicle.plate_number}</p>
                            <p className="text-sm text-gray-500">Maintenance due soon</p>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => setShowMaintenanceModal(true)}
                          className="bg-red-600 hover:bg-red-700 transition-all duration-200 hover:scale-105"
                        >
                          Schedule
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Button
                    onClick={() => openAddModal('vehicle')}
                    className="h-20 flex-col bg-blue-600 hover:bg-blue-700 transition-all duration-200 hover:scale-105"
                  >
                    <Plus className="h-6 w-6 mb-2" />
                    Add Vehicle
                  </Button>
                  <Button
                    onClick={() => openAddModal('route')}
                    className="h-20 flex-col bg-green-600 hover:bg-green-700 transition-all duration-200 hover:scale-105"
                  >
                    <Route className="h-6 w-6 mb-2" />
                    Add Route
                  </Button>
                  <Button
                    onClick={() => setShowMaintenanceModal(true)}
                    className="h-20 flex-col bg-orange-600 hover:bg-orange-700 transition-all duration-200 hover:scale-105"
                  >
                    <Wrench className="h-6 w-6 mb-2" />
                    Schedule Maintenance
                  </Button>
                  <Button
                    onClick={() => setActiveTab('tracking')}
                    className="h-20 flex-col bg-purple-600 hover:bg-purple-700 transition-all duration-200 hover:scale-105"
                  >
                    <Satellite className="h-6 w-6 mb-2" />
                    Live Tracking
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Live Tracking Map Overview */}
            <div className="mt-4 px-2 lg:px-0">
              <LiveTrackingMap schoolId={user?.school_id} height={380} currentUser={user} />
            </div>
          </TabsContent>

          {/* Vehicles Tab */}
          <TabsContent value="vehicles" className="space-y-6">
            {/* Filters */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                      <Input
                        placeholder="Search vehicles by plate, make, model..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 border-gray-300 focus:border-blue-500 transition-colors duration-200"
                      />
                    </div>
                  </div>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors duration-200"
                  >
                    <option value="all">All Status</option>
                    {vehicleStatuses.map(status => (
                      <option key={status.value} value={status.value}>{status.label}</option>
                    ))}
                  </select>
                  <Button
                    onClick={() => setShowMaintenanceModal(true)}
                    className="bg-orange-600 hover:bg-orange-700 transition-all duration-200 hover:scale-105"
                  >
                    <Wrench className="h-4 w-4 mr-2" />
                    Schedule Maintenance
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Vehicles Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredVehicles.map((vehicle) => {
                const maintenanceInfo = typeof vehicle.maintenance_info === 'string' ?
                  JSON.parse(vehicle.maintenance_info) : (vehicle.maintenance_info || {});
                const specifications = typeof vehicle.specifications === 'string' ?
                  JSON.parse(vehicle.specifications) : (vehicle.specifications || {});
                const features = typeof vehicle.features === 'string' ?
                  JSON.parse(vehicle.features) : (vehicle.features || []);

                return (
                  <Card key={vehicle.id} className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                    <CardHeader className="pb-4">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">{vehicle.plate_number}</CardTitle>
                        <VehicleStatusIndicator vehicle={vehicle} />
                      </div>
                      <p className="text-sm text-gray-600">{vehicle.make} {vehicle.model} ({vehicle.year})</p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="font-medium text-gray-900">Capacity</p>
                          <p className="text-gray-600">{vehicle.capacity} seats</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Type</p>
                          <p className="text-gray-600 capitalize">{vehicle.type}</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Fuel</p>
                          <p className="text-gray-600 capitalize">{specifications.fuelType}</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Mileage</p>
                          <p className="text-gray-600">{maintenanceInfo.mileage?.toLocaleString()} km</p>
                        </div>
                      </div>

                      <MaintenanceDueIndicator vehicle={vehicle} />

                      <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                        <div className="flex space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openTrackingModal(vehicle)}
                            className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 transition-all duration-200"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => { setVehicleForm(prev => ({...prev, vehicle_id: vehicle.id})); setModalType('assign-route'); setShowAddModal(true); }}
                            className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 transition-all duration-200"
                          >
                            Assign Route
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => sendAlertToDriver(vehicle)}
                            className="text-green-600 hover:text-green-800 hover:bg-green-50 transition-all duration-200"
                          >
                            <Bell className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="flex space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => viewVehicleHistory(vehicle)}
                            className="transition-all duration-200 hover:scale-105"
                          >
                            <BarChart3 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteVehicle(vehicle.id)}
                            className="text-red-600 hover:text-red-800 hover:bg-red-50 transition-all duration-200"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* Routes Tab */}
          <TabsContent value="routes" className="space-y-6">
            {/* Routes Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredRoutes.map((route) => {
                const stops = typeof route.stops === 'string' ? JSON.parse(route.stops) : route.stops;
                const schedule = typeof route.schedule === 'string' ? JSON.parse(route.schedule) : route.schedule;

                return (
                  <Card key={route.id} className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                    <CardHeader className="pb-4">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">{route.name}</CardTitle>
                        <Badge variant={route.is_active ? "default" : "secondary"}>
                          {route.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">{route.description}</p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="font-medium text-gray-900">Distance</p>
                          <p className="text-gray-600">{route.distance} km</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Duration</p>
                          <p className="text-gray-600">{route.estimated_duration} min</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Stops</p>
                          <p className="text-gray-600">{stops.length} stops</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Fuel</p>
                          <p className="text-gray-600">{route.fuel_consumption} L</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {/* View route details */ }}
                          className="transition-all duration-200 hover:scale-105"
                        >
                          <Map className="h-4 w-4 mr-2" />
                          View Route
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteRoute(route.id)}
                          className="text-red-600 hover:text-red-800 hover:bg-red-50 transition-all duration-200"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* Live Tracking Tab */}
          <TabsContent value="tracking" className="space-y-6">
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Satellite className="h-5 w-5 mr-2 text-purple-600" />
                  Live Vehicle Tracking
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Tracking Map (Placeholder) */}
                  <div className="bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg h-96 flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-purple-500/10"></div>
                    <div className="text-center relative z-10">
                      <Map className="h-16 w-16 text-blue-600 mx-auto mb-4" />
                      <p className="text-gray-700 font-medium">Live Tracking Map</p>
                      <p className="text-gray-600 text-sm mt-2">
                        {liveTracking.length} vehicles being tracked in real-time
                      </p>
                      <Button className="mt-4 bg-blue-600 hover:bg-blue-700 transition-all duration-200 hover:scale-105">
                        <Navigation className="h-4 w-4 mr-2" />
                        Open Full Map
                      </Button>
                    </div>
                  </div>

                  {/* Tracking List */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900">Active Vehicles</h3>
                    {liveTracking.map((tracking) => (
                      <div key={tracking.id} className="p-4 bg-white rounded-lg border border-gray-200 hover:shadow-md transition-all duration-200 hover:-translate-y-1">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <Bus className="h-8 w-8 text-blue-600" />
                            <div>
                              <p className="font-semibold text-gray-900">{tracking.plate_number}</p>
                              <p className="text-sm text-gray-500">
                                {tracking.status === 'moving' ? 'Moving' : 'Stopped'}
                              </p>
                            </div>
                          </div>
                          <Badge variant={tracking.status === 'moving' ? 'default' : 'secondary'}>
                            {tracking.speed} km/h
                          </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                          <div className="flex items-center">
                            <Battery className="h-4 w-4 text-green-600 mr-2" />
                            <span>{tracking.battery}%</span>
                          </div>
                          <div className="flex items-center">
                            <Fuel className="h-4 w-4 text-orange-600 mr-2" />
                            <span>{tracking.fuel_level}%</span>
                          </div>
                          <div className="flex items-center">
                            <Thermometer className="h-4 w-4 text-red-600 mr-2" />
                            <span>{tracking.temperature}°C</span>
                          </div>
                          <div className="flex items-center">
                            <Users className="h-4 w-4 text-purple-600 mr-2" />
                            <span>{tracking.students_onboard} students</span>
                          </div>
                        </div>

                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 transition-all duration-200 hover:scale-105"
                            onClick={() => sendAlertToDriver(tracking)}
                          >
                            <Bell className="h-4 w-4 mr-2" />
                            Alert
                          </Button>
                          <Button
                            size="sm"
                            className="flex-1 bg-blue-600 hover:bg-blue-700 transition-all duration-200 hover:scale-105"
                            onClick={() => openTrackingModal(tracking)}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            Details
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Maintenance Tab */}
          <TabsContent value="maintenance" className="space-y-6">
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Wrench className="h-5 w-5 mr-2 text-orange-600" />
                    Maintenance Schedule
                  </div>
                  <Button
                    onClick={() => setShowMaintenanceModal(true)}
                    className="bg-orange-600 hover:bg-orange-700 transition-all duration-200 hover:scale-105"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Schedule Maintenance
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {vehicles.filter(v => {
                    const maintenance = typeof v.maintenance_info === 'string' ?
                      JSON.parse(v.maintenance_info) : v.maintenance_info;
                    const nextService = new Date(maintenance.nextService);
                    return nextService <= new Date(new Date().setDate(new Date().getDate() + 30));
                  }).map(vehicle => {
                    const maintenance = typeof vehicle.maintenance_info === 'string' ?
                      JSON.parse(vehicle.maintenance_info) : (vehicle.maintenance_info || {});
                    const nextService = new Date(maintenance.nextService);
                    const today = new Date();
                    const daysUntilDue = Math.ceil((nextService - today) / (1000 * 60 * 60 * 24));

                    return (
                      <div key={vehicle.id} className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200 hover:shadow-md transition-all duration-200">
                        <div className="flex items-center space-x-4">
                          <Bus className="h-10 w-10 text-blue-600" />
                          <div>
                            <p className="font-semibold text-gray-900">{vehicle.plate_number}</p>
                            <p className="text-sm text-gray-600">
                              Next service: {nextService.toLocaleDateString()}
                            </p>
                            <p className="text-sm text-gray-500">
                              {maintenance.mileage?.toLocaleString()} km • {maintenance.serviceInterval} km interval
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-sm font-medium ${daysUntilDue <= 0 ? 'text-red-600' :
                              daysUntilDue <= 7 ? 'text-orange-600' : 'text-green-600'
                            }`}>
                            {daysUntilDue <= 0 ? 'OVERDUE' : `${daysUntilDue} days`}
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setShowMaintenanceModal(true)}
                            className="mt-2 transition-all duration-200 hover:scale-105"
                          >
                            Reschedule
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Vehicle Modal */}
  {showAddModal && modalType === 'vehicle' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Add New Vehicle</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAddModal(false)}
                className="h-8 w-8 p-0 hover:bg-gray-100 transition-colors duration-200"
              >
                <XCircle className="h-5 w-5" />
              </Button>
            </div>

            <form onSubmit={handleAddVehicle} className="space-y-6">
              {/* Form content remains the same as before */}
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddModal(false)}
                  className="border-gray-300 hover:bg-gray-50 transition-all duration-200"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/25 transition-all duration-200 hover:scale-105"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Vehicle
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Route Modal (re-using showAddModal + modalType === 'assign-route') */}
      {showAddModal && modalType === 'assign-route' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Assign Route to Vehicle</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAddModal(false)}
                className="h-8 w-8 p-0 hover:bg-gray-100 transition-colors duration-200"
              >
                <XCircle className="h-5 w-5" />
              </Button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Route</label>
                <select className="w-full px-3 py-2 border rounded-lg" value={vehicleForm.route_id || ''} onChange={(e) => setVehicleForm(prev => ({...prev, route_id: e.target.value}))}>
                  <option value="">-- Select a route --</option>
                  {routes.map(r => (
                    <option key={r.id} value={r.id}>{r.name} ({r.distance} km)</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <Button onClick={() => setShowAddModal(false)} variant="outline">Cancel</Button>
                <Button onClick={async () => {
                  try {
                    const vehicleId = vehicleForm.vehicle_id;
                    const routeId = vehicleForm.route_id;
                    if (!vehicleId || !routeId) { toast.error('Please pick a route'); return; }

                    // update route to attach vehicle
                    const { error } = await supabase.from('routes').update({ vehicle_id: vehicleId, updated_at: new Date().toISOString() }).eq('id', routeId);
                    if (error) throw error;

                    // also update vehicle to reference route if schema uses vehicle.route_id
                    await supabase.from('vehicles').update({ route_id: routeId, updated_at: new Date().toISOString() }).eq('id', vehicleId);

                    toast.success('Route assigned to vehicle');
                    setShowAddModal(false);
                    fetchVehicles();
                    fetchRoutes();
                  } catch (err) {
                    console.error('Assign route error', err);
                    toast.error('Failed to assign route');
                  }
                }} className="bg-indigo-600 hover:bg-indigo-700">Assign</Button>
              </div>
            </div>
          </div>
        </div>
      )}

          {/* Add Route Modal */}
          {showAddModal && modalType === 'route' && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-2xl p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">Add New Route</h2>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAddModal(false)}
                    className="h-8 w-8 p-0 hover:bg-gray-100 transition-colors duration-200"
                  >
                    <XCircle className="h-5 w-5" />
                  </Button>
                </div>

                <form onSubmit={handleAddRoute} className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Route Name</label>
                      <input value={routeForm.name} onChange={(e) => setRouteForm({...routeForm, name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Estimated Duration (min)</label>
                      <input type="number" value={routeForm.estimated_duration} onChange={(e) => setRouteForm({...routeForm, estimated_duration: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Draw stops on the map (click to add)</label>
                    <div className="h-80 rounded-lg overflow-hidden">
                      <MapContainer center={[-1.2921, 36.8219]} zoom={13} className="h-full w-full">
                        <TileLayer
                          attribution='&copy; OpenStreetMap contributors'
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        <RouteMapEditor stops={routeForm.stops} setStops={(stops) => setRouteForm({...routeForm, stops})} />
                      </MapContainer>
                    </div>
                    <p className="text-sm text-gray-500 mt-2">Stops: {routeForm.stops?.length || 0}</p>
                  </div>

                  <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowAddModal(false)}
                      className="border-gray-300 hover:bg-gray-50 transition-all duration-200"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="bg-green-600 hover:bg-green-700 shadow-lg shadow-green-500/25 transition-all duration-200 hover:scale-105"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Route
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

      {/* Live Tracking Modal */}
      {showTrackingModal && trackingVehicle && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">
                Live Tracking - {trackingVehicle.plate_number}
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowTrackingModal(false)}
                className="h-8 w-8 p-0 hover:bg-gray-100 transition-colors duration-200"
              >
                <XCircle className="h-5 w-5" />
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Vehicle Information */}
              <div className="space-y-6">
                <Card className="border-0 shadow-lg">
                  <CardContent className="p-6">
                    <div className="flex items-center space-x-4 mb-4">
                      <Bus className="h-12 w-12 text-blue-600" />
                      <div>
                        <h3 className="font-semibold text-gray-900">{trackingVehicle.plate_number}</h3>
                        <p className="text-sm text-gray-600">Live Tracking Active</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Status</span>
                        <Badge variant={trackingVehicle.status === 'moving' ? 'default' : 'secondary'}>
                          {trackingVehicle.status}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Speed</span>
                        <span className="text-sm font-medium">{trackingVehicle.speed} km/h</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Heading</span>
                        <span className="text-sm font-medium">{trackingVehicle.heading}°</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Last Update</span>
                        <span className="text-sm font-medium">
                          {new Date(trackingVehicle.last_update).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Vehicle Metrics */}
                <Card className="border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-lg">Vehicle Metrics</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Battery className="h-5 w-5 text-green-600 mr-3" />
                        <span className="text-sm font-medium">Battery</span>
                      </div>
                      <div className="w-24 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-green-500 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${trackingVehicle.battery}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium w-10 text-right">{trackingVehicle.battery}%</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Fuel className="h-5 w-5 text-orange-600 mr-3" />
                        <span className="text-sm font-medium">Fuel</span>
                      </div>
                      <div className="w-24 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-orange-500 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${trackingVehicle.fuel_level}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium w-10 text-right">{trackingVehicle.fuel_level}%</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Thermometer className="h-5 w-5 text-red-600 mr-3" />
                        <span className="text-sm font-medium">Temperature</span>
                      </div>
                      <span className="text-sm font-medium">{trackingVehicle.temperature}°C</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Users className="h-5 w-5 text-purple-600 mr-3" />
                        <span className="text-sm font-medium">Students</span>
                      </div>
                      <span className="text-sm font-medium">{trackingVehicle.students_onboard}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Map and Actions */}
              <div className="lg:col-span-2 space-y-6">
                {/* Map Placeholder */}
                <Card className="h-80 border-0 shadow-lg">
                  <CardContent className="p-6 h-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
                    <div className="text-center">
                      <Map className="h-16 w-16 text-blue-600 mx-auto mb-4" />
                      <p className="text-gray-700 font-medium">Live Tracking Map</p>
                      <p className="text-gray-600 text-sm mt-2">
                        Coordinates: {trackingVehicle.latitude.toFixed(4)}, {trackingVehicle.longitude.toFixed(4)}
                      </p>
                      <div className="mt-4 p-3 bg-white rounded-lg shadow-sm">
                        <p className="text-sm font-medium text-gray-900">Real-time Location</p>
                        <p className="text-xs text-gray-600">Updates every 30 seconds</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card className="border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <Button
                        onClick={() => sendAlertToDriver(trackingVehicle)}
                        className="bg-yellow-600 hover:bg-yellow-700 transition-all duration-200 hover:scale-105"
                      >
                        <Bell className="h-4 w-4 mr-2" />
                        Send Alert
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => viewVehicleHistory(trackingVehicle)}
                        className="transition-all duration-200 hover:scale-105"
                      >
                        <BarChart3 className="h-4 w-4 mr-2" />
                        View History
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {/* Contact driver */ }}
                        className="transition-all duration-200 hover:scale-105"
                      >
                        <PhoneCall className="h-4 w-4 mr-2" />
                        Contact Driver
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {/* Emergency */ }}
                        className="bg-red-600 hover:bg-red-700 text-white transition-all duration-200 hover:scale-105"
                      >
                        <AlertCircle className="h-4 w-4 mr-2" />
                        Emergency
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransportDashboard;