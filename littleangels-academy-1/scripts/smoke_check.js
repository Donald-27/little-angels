import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://zvkfuljxidxtuqrmquso.supabase.co'
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })

async function countTable(name) {
  try {
    const { count, error } = await supabase.from(name).select('id', { count: 'exact', head: true })
    if (error) {
      console.log(`${name}: ERROR ->`, error.message || error)
      return null
    }
    return count
  } catch (e) {
    console.log(`${name}: Exception ->`, e.message || e)
    return null
  }
}

async function smoke() {
  const tables = ['users', 'students', 'vehicles', 'routes', 'messages', 'notifications', 'attendance', 'payments', 'settings']
  const results = {}
  for (const t of tables) {
    results[t] = await countTable(t)
  }

  console.log('\n=== Smoke check results ===')
  for (const [k, v] of Object.entries(results)) {
    console.log(`${k.padEnd(14)} : ${v === null ? 'ERROR/UNKNOWN' : v}`)
  }

  // Quick sanity: list an admin user if available
  try {
    const { data, error } = await supabase.from('users').select('id,email,name,role,school_id').eq('role', 'admin').limit(1).single()
    if (error) console.log('admin user fetch ->', error.message || error)
    else console.log('\nAdmin user sample:', data)
  } catch (e) {
    console.log('admin user fetch exception ->', e.message || e)
  }
}

smoke().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1) })
