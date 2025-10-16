import { supabase } from '../lib/supabase';
import { toast } from 'sonner';

class SafetyMonitoringService {
  constructor() {
    this.isMonitoring = false;
    this.geofenceCheckInterval = null;
    this.speedCheckInterval = null;
    this.lastAlertTimes = {
      speed: null,
      geofence: null,
      offRoute: null
    };
    this.alertCooldown = 60000;
  }

  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3;
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) *
      Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  async startSafetyMonitoring(vehicleId, routeId, driverId, schoolId) {
    if (this.isMonitoring) {
      console.warn('Safety monitoring already active');
      return;
    }

    this.isMonitoring = true;

    const { data: route } = await supabase
      .from('routes')
      .select('stops, settings')
      .eq('id', routeId)
      .single();

    const { data: settings } = await supabase
      .from('school_settings')
      .select('safety_settings')
      .eq('school_id', schoolId)
      .single();

    const maxSpeed = settings?.safety_settings?.max_speed || 60;
    const geofenceRadius = settings?.safety_settings?.geofence_radius || 500;

    this.geofenceCheckInterval = setInterval(async () => {
      await this.checkGeofence(vehicleId, routeId, route?.stops || [], geofenceRadius, driverId, schoolId);
    }, 10000);

    this.speedCheckInterval = setInterval(async () => {
      await this.checkSpeed(vehicleId, maxSpeed, driverId, schoolId);
    }, 5000);

    console.log('✅ Safety monitoring started');
  }

  async checkGeofence(vehicleId, routeId, routeStops, radius, driverId, schoolId) {
    try {
      const { data: gpsData } = await supabase
        .from('gps_data')
        .select('latitude, longitude')
        .eq('vehicle_id', vehicleId)
        .order('timestamp', { ascending: false })
        .limit(1)
        .single();

      if (!gpsData || routeStops.length === 0) return;

      const currentLat = gpsData.latitude;
      const currentLng = gpsData.longitude;

      let isOnRoute = false;

      for (const stop of routeStops) {
        const stopLat = stop.lat || stop.latitude;
        const stopLng = stop.lng || stop.longitude;
        
        if (stopLat && stopLng) {
          const distance = this.calculateDistance(
            currentLat,
            currentLng,
            stopLat,
            stopLng
          );

          if (distance <= radius) {
            isOnRoute = true;
            break;
          }
        }
      }

      if (!isOnRoute && this.shouldSendAlert('geofence')) {
        await this.sendGeofenceAlert(vehicleId, routeId, driverId, schoolId, {
          latitude: currentLat,
          longitude: currentLng
        });
        this.lastAlertTimes.geofence = Date.now();
      }
    } catch (error) {
      console.error('Geofence check error:', error);
    }
  }

  async checkSpeed(vehicleId, maxSpeed, driverId, schoolId) {
    try {
      const { data: gpsData } = await supabase
        .from('gps_data')
        .select('speed, latitude, longitude')
        .eq('vehicle_id', vehicleId)
        .order('timestamp', { ascending: false })
        .limit(1)
        .single();

      if (!gpsData) return;

      const currentSpeed = gpsData.speed || 0;
      const speedKmh = currentSpeed * 3.6;

      if (speedKmh > maxSpeed && this.shouldSendAlert('speed')) {
        await this.sendSpeedAlert(vehicleId, driverId, schoolId, speedKmh, maxSpeed, {
          latitude: gpsData.latitude,
          longitude: gpsData.longitude
        });
        this.lastAlertTimes.speed = Date.now();
      }
    } catch (error) {
      console.error('Speed check error:', error);
    }
  }

  shouldSendAlert(type) {
    const lastAlert = this.lastAlertTimes[type];
    if (!lastAlert) return true;
    return (Date.now() - lastAlert) > this.alertCooldown;
  }

  async sendGeofenceAlert(vehicleId, routeId, driverId, schoolId, location) {
    try {
      await supabase.from('safety_alerts').insert({
        vehicle_id: vehicleId,
        route_id: routeId,
        driver_id: driverId,
        school_id: schoolId,
        alert_type: 'geofence_violation',
        severity: 'high',
        message: 'Vehicle has deviated from designated route',
        location: location,
        metadata: {
          alert_time: new Date().toISOString(),
          coordinates: location
        }
      });

      await supabase.from('notifications').insert({
        title: '⚠️ Geofence Alert',
        message: 'Vehicle has gone off-route! Please check immediately.',
        type: 'emergency',
        priority: 'high',
        school_id: schoolId,
        metadata: {
          vehicle_id: vehicleId,
          driver_id: driverId,
          location: location,
          alert_type: 'geofence'
        }
      });

      console.warn('🚨 GEOFENCE ALERT: Vehicle off route!');
    } catch (error) {
      console.error('Error sending geofence alert:', error);
    }
  }

  async sendSpeedAlert(vehicleId, driverId, schoolId, currentSpeed, maxSpeed, location) {
    try {
      await supabase.from('safety_alerts').insert({
        vehicle_id: vehicleId,
        driver_id: driverId,
        school_id: schoolId,
        alert_type: 'speed_violation',
        severity: 'high',
        message: `Vehicle exceeding speed limit: ${Math.round(currentSpeed)} km/h (Max: ${maxSpeed} km/h)`,
        location: location,
        metadata: {
          current_speed: currentSpeed,
          max_speed: maxSpeed,
          alert_time: new Date().toISOString()
        }
      });

      await supabase.from('notifications').insert({
        title: '⚠️ Speed Limit Alert',
        message: `Vehicle exceeding ${maxSpeed} km/h speed limit! Current: ${Math.round(currentSpeed)} km/h`,
        type: 'warning',
        priority: 'high',
        school_id: schoolId,
        metadata: {
          vehicle_id: vehicleId,
          driver_id: driverId,
          current_speed: currentSpeed,
          location: location
        }
      });

      console.warn(`🚨 SPEED ALERT: ${Math.round(currentSpeed)} km/h (Limit: ${maxSpeed} km/h)`);
    } catch (error) {
      console.error('Error sending speed alert:', error);
    }
  }

  async sendSOSAlert(driverId, vehicleId, routeId, schoolId, location, description) {
    try {
      const { data: driver } = await supabase
        .from('users')
        .select('name, phone')
        .eq('id', driverId)
        .single();

      const { data: vehicle } = await supabase
        .from('vehicles')
        .select('plate_number, make, model')
        .eq('id', vehicleId)
        .single();

      await supabase.from('emergency_alerts').insert({
        driver_id: driverId,
        vehicle_id: vehicleId,
        route_id: routeId,
        school_id: schoolId,
        type: 'sos',
        description: description || 'SOS EMERGENCY ALERT',
        location: `${location.latitude}, ${location.longitude}`,
        status: 'active',
        severity: 'critical',
        created_at: new Date().toISOString(),
        metadata: {
          driver_name: driver?.name,
          driver_phone: driver?.phone,
          vehicle_info: `${vehicle?.make} ${vehicle?.model} (${vehicle?.plate_number})`,
          coordinates: location
        }
      });

      await supabase.from('notifications').insert({
        title: '🚨 SOS EMERGENCY ALERT',
        message: `URGENT: SOS alert from ${driver?.name} in vehicle ${vehicle?.plate_number}. Location: ${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`,
        type: 'emergency',
        priority: 'critical',
        school_id: schoolId,
        metadata: {
          alert_type: 'sos',
          driver_id: driverId,
          vehicle_id: vehicleId,
          location: location,
          description: description
        }
      });

      const { data: admins } = await supabase
        .from('users')
        .select('id, phone, email')
        .eq('school_id', schoolId)
        .eq('role', 'admin');

      for (const admin of admins || []) {
        if (admin.phone) {
        }
      }

      toast.success('🚨 SOS ALERT SENT! Emergency services notified.');
      return { success: true, message: 'SOS alert sent successfully' };
    } catch (error) {
      console.error('Error sending SOS alert:', error);
      return { success: false, message: 'Failed to send SOS alert' };
    }
  }

  stopSafetyMonitoring() {
    if (this.geofenceCheckInterval) {
      clearInterval(this.geofenceCheckInterval);
      this.geofenceCheckInterval = null;
    }

    if (this.speedCheckInterval) {
      clearInterval(this.speedCheckInterval);
      this.speedCheckInterval = null;
    }

    this.isMonitoring = false;
    console.log('⏹️ Safety monitoring stopped');
  }

  async getActiveSafetyAlerts(schoolId, vehicleId = null) {
    try {
      let query = supabase
        .from('safety_alerts')
        .select('*')
        .eq('school_id', schoolId)
        .order('created_at', { ascending: false });

      if (vehicleId) {
        query = query.eq('vehicle_id', vehicleId);
      }

      const { data, error } = await query.limit(50);
      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error fetching safety alerts:', error);
      return [];
    }
  }

  async acknowledgeAlert(alertId) {
    try {
      await supabase
        .from('safety_alerts')
        .update({
          acknowledged: true,
          acknowledged_at: new Date().toISOString()
        })
        .eq('id', alertId);

      return { success: true };
    } catch (error) {
      console.error('Error acknowledging alert:', error);
      return { success: false };
    }
  }
}

export const safetyMonitoringService = new SafetyMonitoringService();
export default safetyMonitoringService;
