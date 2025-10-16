import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://zvkfuljxidxtuqrmquso.supabase.co'
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })

async function countForSchool(schoolId) {
  const tables = ['students', 'vehicles', 'routes', 'messages']
  const res = {}
  for (const t of tables) {
    try {
      const { count, error } = await supabase.from(t).select('id', { count: 'exact', head: true }).eq('school_id', schoolId)
      if (error) res[t] = `ERROR: ${error.message}`
      else res[t] = count
    } catch (e) {
      res[t] = `EX: ${e.message}`
    }
  }
  return res
}

async function run() {
  const { data: schools, error } = await supabase.from('schools').select('id,name').order('created_at', { ascending: true })
  if (error) { console.error('Failed to fetch schools:', error.message); process.exit(1) }
  console.log('Found', schools.length, 'schools')
  for (const s of schools) {
    const counts = await countForSchool(s.id)
    console.log('\nSchool:', s.name, s.id)
    console.table(counts)
  }
  process.exit(0)
}

run().catch(e => { console.error(e); process.exit(1) })
