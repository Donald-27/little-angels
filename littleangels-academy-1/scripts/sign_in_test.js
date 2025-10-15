import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://zvkfuljxidxtuqrmquso.supabase.co'
const ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY

if (!SUPABASE_URL || !ANON_KEY) {
  console.error('Missing frontend env (VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY)')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, ANON_KEY)

async function run() {
  const email = 'dev.admin+demo@littleangels.ac.ke'
  const password = 'admin123'
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      console.error('Sign in failed:', error.message)
      process.exit(1)
    }
    console.log('Signed in as:', data.user.email, data.user.id)
    process.exit(0)
  } catch (e) {
    console.error('Sign in exception:', e.message || e)
    process.exit(1)
  }
}

run()
