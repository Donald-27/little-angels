import React, { useEffect, useState, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet'
import L from 'leaflet'
import { supabase } from '../lib/supabase'
import 'leaflet/dist/leaflet.css'

// Fix default marker icons for leaflet
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
})

const LiveTrackingMap = ({ schoolId, height = 380, currentUser = null }) => {
  const [tracking, setTracking] = useState([])
  const [routes, setRoutes] = useState([])
  const [vehicles, setVehicles] = useState({})
  const [drivers, setDrivers] = useState({})
  const channelRef = useRef(null)

  useEffect(() => {
    if (!schoolId) return
    let mounted = true

    const fetchInitial = async () => {
      try {
        const { data: gpsRows } = await supabase
          .from('gps_data')
          .select('*')
          .eq('school_id', schoolId)
          .order('timestamp', { ascending: false })
          .limit(500)

        // reduce to latest per vehicle
        const latest = {}
        (gpsRows || []).forEach(r => {
          const vid = r.vehicle_id
          if (!latest[vid] || new Date(r.timestamp) > new Date(latest[vid].timestamp)) latest[vid] = r
        })
        if (mounted) setTracking(Object.values(latest))

        const { data: routeRows } = await supabase
          .from('routes')
          .select('*')
          .eq('school_id', schoolId)
        if (mounted) setRoutes(routeRows || [])

        // fetch vehicles and drivers for richer popups
        const { data: vehicleRows } = await supabase.from('vehicles').select('id, plate_number, driver_id').eq('school_id', schoolId)
        const vehiclesMap = (vehicleRows || []).reduce((acc, v) => { acc[v.id] = v; return acc }, {})
        if (mounted) setVehicles(vehiclesMap)

        // fetch drivers for those vehicles
        const driverIds = Array.from(new Set((vehicleRows || []).map(v => v.driver_id).filter(Boolean)))
        if (driverIds.length > 0) {
          const { data: driverRows } = await supabase.from('users').select('id, name, phone').in('id', driverIds)
          const driversMap = (driverRows || []).reduce((acc, d) => { acc[d.id] = d; return acc }, {})
          if (mounted) setDrivers(driversMap)
        }
      } catch (e) {
        console.error('LiveTrackingMap fetch error', e)
      }
    }

    fetchInitial()

    // subscribe to realtime gps_data and live_tracking changes
    const channelA = supabase
      .channel(`live-tracking-gps-${schoolId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'gps_data', filter: `school_id=eq.${schoolId}` }, payload => {
        try {
          const newRow = payload.record
          setTracking(prev => {
            const copy = [...prev]
            const idx = copy.findIndex(r => r.vehicle_id === newRow.vehicle_id)
            if (idx === -1) copy.push(newRow)
            else copy[idx] = newRow
            return copy
          })
        } catch (e) { console.error('rt err', e) }
      })
      .subscribe()

    const channelB = supabase
      .channel(`live-tracking-live-${schoolId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'live_tracking', filter: `school_id=eq.${schoolId}` }, payload => {
        try {
          const newRow = payload.record
          setTracking(prev => {
            const copy = [...prev]
            const idx = copy.findIndex(r => r.vehicle_id === newRow.vehicle_id)
            if (idx === -1) copy.push(newRow)
            else copy[idx] = newRow
            return copy
          })
        } catch (e) { console.error('rt err', e) }
      })
      .subscribe()

    channelRef.current = [channelA, channelB]

    return () => {
      mounted = false
      try {
        channelRef.current?.forEach?.(c => c.unsubscribe && c.unsubscribe())
      } catch (e) {}
    }
  }, [schoolId])

  // store vehicles map in state (id -> vehicle) for quick lookup
  // vehicles state is declared earlier; keep single declaration to avoid duplicate block-scoped variable

  const markBoardingAction = async (vehicleId, action) => {
    try {
      const payload = {
        vehicle_id: vehicleId,
        action: action, // 'arrival' or 'departure'
        timestamp: new Date().toISOString(),
        school_id: schoolId,
        notes: `${action} marked via admin map`
      }
      const { error } = await supabase.from('boarding_logs').insert([payload])
      if (error) throw error
      alert(`${action} recorded for vehicle ${vehicleId}`)
    } catch (e) {
      console.error('Error marking boarding action', e)
      alert('Failed to record action')
    }
  }

  const center = tracking.length > 0 ? [tracking[0].latitude || tracking[0].lat || -0.5, tracking[0].longitude || tracking[0].lng || 35.2] : [ -0.5, 35.2 ]

  return (
    <div className="rounded-lg overflow-hidden shadow bg-white">
      <div className="p-4 border-b flex items-center justify-between">
        <h3 className="text-lg font-semibold">Live Vehicle Map</h3>
        <div className="text-sm text-gray-500">Vehicles: {tracking.length}</div>
      </div>
      <div style={{ height }}>
        <MapContainer center={center} zoom={11} style={{ height: '100%', width: '100%' }}>
          <TileLayer url="https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}@2x.png" attribution="&copy; OpenStreetMap & CartoDB" />

          {routes.map(route => (
            route.stops && route.stops.length > 1 ? (
              <Polyline key={route.id} positions={route.stops.map(s => [s.lat, s.lng])} color="#2b6cb0" weight={3} opacity={0.6} />
            ) : null
          ))}

          {tracking.map(loc => (
            (loc.latitude || loc.lat) && (loc.longitude || loc.lng) ? (
              <Marker key={loc.vehicle_id} position={[loc.latitude || loc.lat, loc.longitude || loc.lng]}>
                <Popup>
                  <div className="text-sm">
                    <div className="font-semibold">{loc.vehicle_plate || loc.vehicle_id}</div>
                    <div>Speed: {loc.speed ?? loc.speed_kmh ?? 'N/A'} km/h</div>
                    <div>Last: {new Date(loc.timestamp).toLocaleTimeString()}</div>
                    {vehicles[loc.vehicle_id] && (
                      <div className="mt-2">
                        <div className="text-sm">Plate: {vehicles[loc.vehicle_id].plate_number}</div>
                        {drivers[vehicles[loc.vehicle_id].driver_id] && (
                          <div className="text-sm">Driver: {drivers[vehicles[loc.vehicle_id].driver_id].name} — {drivers[vehicles[loc.vehicle_id].driver_id].phone}</div>
                        )}
                      </div>
                    )}
                    {/* If currentUser passed and admin/driver, show mark buttons */}
                    {currentUser && (currentUser.role === 'admin' || currentUser.role === 'driver') && (
                      <div className="mt-3 space-x-2">
                        <button onClick={() => markBoardingAction(loc.vehicle_id, 'arrival')} className="px-2 py-1 bg-green-600 text-white rounded">Mark Arrival</button>
                        <button onClick={() => markBoardingAction(loc.vehicle_id, 'departure')} className="px-2 py-1 bg-red-600 text-white rounded">Mark Departure</button>
                      </div>
                    )}
                  </div>
                </Popup>
              </Marker>
            ) : null
          ))}
        </MapContainer>
      </div>
    </div>
  )
}

export default LiveTrackingMap
