import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing env vars VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })

async function run() {
  try {
    const { data, error } = await supabase.from('students').select('*').limit(1)
    if (error) {
      console.error('Select error:', error.message || error)
      process.exit(1)
    }
    if (!data || data.length === 0) {
      console.log('No student rows found')
      process.exit(0)
    }
    console.log('Sample student keys:')
    console.dir(Object.keys(data[0]))
    console.log('\nSample student row:')
    console.dir(data[0], { depth: 2 })
    process.exit(0)
  } catch (e) {
    console.error('Run error:', e.message || e)
    process.exit(1)
  }
}

run()
