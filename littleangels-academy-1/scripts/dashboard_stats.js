import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://zvkfuljxidxtuqrmquso.supabase.co'
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })

async function run() {
  // Allow overriding the school id via env for targeted checks
  const overrideSchool = process.env.SCHOOL_ID
  let school = null
  if (overrideSchool) {
    const { data: s, error: sErr } = await supabase.from('schools').select('id,name').eq('id', overrideSchool).limit(1)
    if (sErr || !s || s.length === 0) {
      console.error('Could not find school for SCHOOL_ID=', overrideSchool, sErr)
      process.exit(1)
    }
    school = s[0]
  } else {
    // pick a school (first)
    const { data: schools, error: sErr } = await supabase.from('schools').select('id,name').limit(1).order('created_at', { ascending: true })
    if (sErr || !schools || schools.length === 0) {
      console.error('Could not find any schools', sErr)
      process.exit(1)
    }
    school = schools[0]
  }
  const schoolId = school.id
  console.log('Using school:', school.name, schoolId)

  const todayISO = new Date().toISOString().split('T')[0]
  const fifteenAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString()

  // Helper to try selects and handle missing columns
  async function count(table, filterFn) {
    try {
      let q = supabase.from(table).select('id', { count: 'exact', head: true })
      if (filterFn) q = filterFn(q)
      const { count, error } = await q
      if (error) return { error: error.message }
      return { count }
    } catch (e) {
      return { error: e.message }
    }
  }

  const students = await count('students', q => q.eq('school_id', schoolId))
  const present = await count('attendance', q => q.eq('school_id', schoolId).eq('date', todayISO).eq('status', 'present'))
  const vehicles = await count('vehicles', q => q.eq('school_id', schoolId))

  // online vehicles: try to select ids updated within the last 15 minutes
  // online vehicles: count distinct vehicle_id entries in live_tracking within time windows
  let onlineVehicles = { error: 'unknown' }
  try {
    const { data: recent, error: rErr } = await supabase.from('live_tracking').select('vehicle_id').eq('school_id', schoolId).gte('timestamp', fifteenAgo)
    if (rErr) onlineVehicles = { error: rErr.message }
    else onlineVehicles = { count: Array.from(new Set((recent || []).map(r => r.vehicle_id))).length }
  } catch (e) {
    onlineVehicles = { error: e.message }
  }

  const routes = await count('routes', q => q.eq('school_id', schoolId))
  const activeRoutes = await count('routes', q => q.eq('school_id', schoolId).eq('is_active', true))
  const staff = await count('users', q => q.eq('school_id', schoolId))
  const unread = await count('messages', q => q.eq('school_id', schoolId).eq('read', false))
  const totalMessages = await count('messages', q => q.eq('school_id', schoolId))

  console.log('\n--- Dashboard KPIs (computed from DB) ---')
  console.log('totalStudents:', students.count ?? students.error)
  console.log('presentToday:', present.count ?? present.error)
  console.log('totalVehicles:', vehicles.count ?? vehicles.error)
  console.log('onlineVehicles:', onlineVehicles.count ?? onlineVehicles.error)
  console.log('totalRoutes:', routes.count ?? routes.error)
  console.log('activeRoutes:', activeRoutes.count ?? activeRoutes.error)
  console.log('totalStaff:', staff.count ?? staff.error)
  console.log('unreadMessages:', unread.count ?? unread.error)
  console.log('totalMessages:', totalMessages.count ?? totalMessages.error)

  process.exit(0)
}

run().catch(e => { console.error(e); process.exit(1) })
