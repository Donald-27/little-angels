import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'crypto'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const SCHOOL_ID = process.env.SCHOOL_ID || 'ce8dc810-594b-4e1d-81d4-0d6d6b57b09b'

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing env vars')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })

async function run() {
  const email = 'dev.admin+demo@littleangels.ac.ke'
  const password = 'admin123'
  const name = 'Dev Admin (Demo)'

  // Try to create auth user via admin API
  try {
    console.log('Attempting to create auth user via admin.createUser...')
    const res = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name },
      app_metadata: { role: 'admin', school_id: SCHOOL_ID }
    })
    if (res?.error) throw res.error
    const created = res?.data || res
    const userId = created?.user?.id || created?.id
    console.log('Auth user created:', userId)

    // Ensure profile exists
    const { data: profile, error: pErr } = await supabase.from('users').upsert({
      id: userId,
      email,
      name,
      role: 'admin',
      school_id: SCHOOL_ID,
      is_active: true
    }).select('*').single()
    if (pErr) console.warn('Profile upsert error:', pErr.message)
    console.log('Profile created/updated:', profile?.id)
    process.exit(0)
  } catch (e) {
    console.warn('admin.createUser failed, falling back to profile-only insert:', e.message || e)
  }

  // Fallback: insert profile only with a generated id
  const fallbackId = randomUUID()
  const { data, error } = await supabase.from('users').upsert({
    id: fallbackId,
    email,
    name,
    role: 'admin',
    school_id: SCHOOL_ID,
    is_active: true
  }).select('*').single()

  if (error) {
    console.error('Failed to upsert profile fallback:', error.message || error)
    process.exit(1)
  }
  console.log('Profile created (no auth):', data.id, 'email:', data.email)
  console.log('\nNOTE: This creates only a profile row. To sign in via Supabase Auth you need a real auth user. The first admin.createUser attempt failed; if you want a real login, we can re-run with a valid service role and admin permissions.')
  process.exit(0)
}

run().catch(e => { console.error(e); process.exit(1) })
