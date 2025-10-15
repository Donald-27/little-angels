import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const SCHOOL_ID = process.env.SCHOOL_ID || 'ce8dc810-594b-4e1d-81d4-0d6d6b57b09b'

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing env vars')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })

async function run() {
  const { data, error } = await supabase.from('users').select('id,email,name,role,school_id').eq('school_id', SCHOOL_ID).limit(20)
  if (error) {
    console.error('Error fetching users:', error.message || error)
    process.exit(1)
  }
  console.log('Users found:', data.length)
  console.dir(data, { depth: 2 })
  process.exit(0)
}

run().catch(e => { console.error(e); process.exit(1) })
