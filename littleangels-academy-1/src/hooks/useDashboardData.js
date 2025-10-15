import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export const useDashboardData = (schoolId) => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalStudents: 0,
    presentToday: 0,
    totalVehicles: 0,
    onlineVehicles: 0,
    totalRoutes: 0,
    activeRoutes: 0,
    totalStaff: 0,
    unreadMessages: 0,
    totalMessages: 0,
    systemHealth: 100
  });

  const subscriptionRef = useRef(null);

  const fetchAll = useCallback(async () => {
    if (!isSupabaseConfigured() || !schoolId) return;
    setLoading(true);

    try {
      const todayISO = new Date().toISOString().split('T')[0];
      const fifteenAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();

      const [
        studentsRes,
        presentRes,
        vehiclesRes,
        routesRes,
        activeRoutesRes,
        staffRes,
        unreadMessagesRes,
        messagesRes,
        liveRecent
      ] = await Promise.all([
        supabase.from('students').select('id', { count: 'exact', head: true }).eq('school_id', schoolId),
        supabase.from('attendance').select('id', { count: 'exact', head: true }).eq('school_id', schoolId).eq('date', todayISO).eq('status', 'present'),
        supabase.from('vehicles').select('id', { count: 'exact', head: true }).eq('school_id', schoolId),
        supabase.from('routes').select('id', { count: 'exact', head: true }).eq('school_id', schoolId),
        supabase.from('routes').select('id', { count: 'exact', head: true }).eq('school_id', schoolId).eq('is_active', true),
        supabase.from('users').select('id', { count: 'exact', head: true }).eq('school_id', schoolId),
        supabase.from('messages').select('id', { count: 'exact', head: true }).eq('school_id', schoolId).eq('read', false),
        supabase.from('messages').select('id', { count: 'exact', head: true }).eq('school_id', schoolId),
        // fetch recent live_tracking entries within the last 15 minutes
        supabase.from('live_tracking').select('vehicle_id').eq('school_id', schoolId).gte('timestamp', fifteenAgo)
      ]);

      const uniqueOnline = Array.from(new Set((liveRecent.data || []).map(r => r.vehicle_id))).length;

      setStats(prev => ({
        ...prev,
        totalStudents: studentsRes.count || 0,
        presentToday: presentRes.count || 0,
        totalVehicles: vehiclesRes.count || 0,
        onlineVehicles: uniqueOnline || 0,
        totalRoutes: routesRes.count || 0,
        activeRoutes: activeRoutesRes.count || 0,
        totalStaff: staffRes.count || 0,
        unreadMessages: unreadMessagesRes.count || 0,
        totalMessages: messagesRes.count || 0
      }));

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, [schoolId]);

  useEffect(() => {
    if (!schoolId || !isSupabaseConfigured()) return;

    fetchAll();

    // Subscribe to important tables for real-time updates
    const channel = supabase
      .channel('dashboard-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', tables: ['students', 'attendance', 'vehicles', 'routes', 'users', 'messages'], filter: `school_id=eq.${schoolId}` }, (payload) => {
        // Lightweight updates: refetch counts when relevant tables change
        // We could do more fine-grained updates, but a quick refetch keeps things consistent
        fetchAll();
      })
      .subscribe();

    subscriptionRef.current = channel;

    return () => {
      try { channel.unsubscribe(); } catch (e) { /* ignore */ }
    };
  }, [schoolId, fetchAll]);

  return {
    loading,
    stats,
    refresh: fetchAll
  };
};

export default useDashboardData;
