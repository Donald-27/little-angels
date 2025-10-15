import React, { useState } from 'react';
import { Button } from './ui/button';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';

const DebugPanel = () => {
  const { user } = useAuth();
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    if (!user?.school_id) return;
    setLoading(true);
    try {
      const [s, r, v, m] = await Promise.all([
        supabase.from('students').select('id', { count: 'exact', head: true }).eq('school_id', user.school_id),
        supabase.from('routes').select('id', { count: 'exact', head: true }).eq('school_id', user.school_id),
        supabase.from('vehicles').select('id', { count: 'exact', head: true }).eq('school_id', user.school_id),
        supabase.from('messages').select('id', { count: 'exact', head: true }).eq('school_id', user.school_id)
      ]);
      setCounts({ students: s.count || 0, routes: r.count || 0, vehicles: v.count || 0, messages: m.count || 0 });
    } catch (e) {
      console.error('DebugPanel refresh error', e);
      setCounts({ error: e.message || String(e) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="hidden lg:flex items-center space-x-3">
      <div className="text-xs text-gray-500">
        <div>user: <span className="font-medium text-gray-900">{user?.email || '—'}</span></div>
        <div>school: <span className="font-medium text-gray-900">{user?.school_id || '—'}</span></div>
      </div>
      <div>
        <Button size="sm" variant="ghost" onClick={refresh} disabled={!user?.school_id || loading}>
          {loading ? 'Refreshing…' : 'Refresh counts'}
        </Button>
      </div>
      {counts && (
        <div className="text-xs text-gray-500">
          <div>students: <span className="font-medium text-gray-900">{counts.students ?? '—'}</span></div>
          <div>routes: <span className="font-medium text-gray-900">{counts.routes ?? '—'}</span></div>
          <div>vehicles: <span className="font-medium text-gray-900">{counts.vehicles ?? '—'}</span></div>
          <div>messages: <span className="font-medium text-gray-900">{counts.messages ?? '—'}</span></div>
        </div>
      )}
    </div>
  );
};

export default DebugPanel;
