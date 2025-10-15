import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing env vars')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })

async function run() {
  try {
    const { data, error } = await supabase.auth.admin.listUsers()
    if (error) {
      console.error('listUsers error:', error.message || error)
      process.exit(1)
    }
    const found = data.users.find(u => u.email && u.email.includes('dev.admin+demo@littleangels.ac.ke'))
    console.log('Auth users total:', data.users.length)
    console.log('Found:', !!found)
    if (found) console.dir({ id: found.id, email: found.email, confirmed_at: found.confirmed_at }, { depth: 2 })
    process.exit(0)
  } catch (e) {
    console.error('Exception:', e.message || e)
    process.exit(1)
  }
}

run()
