import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://zvkfuljxidxtuqrmquso.supabase.co'
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SERVICE_ROLE_KEY in env')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })

async function inspect() {
  const tables = ['users', 'students', 'vehicles', 'routes', 'notifications', 'attendance', 'payments', 'settings']
  for (const t of tables) {
    try {
      const { data, error, count } = await supabase.from(t).select('*', { count: 'exact', head: false }).limit(5)
      if (error) {
        console.log(`Table: ${t} -> ERROR:`, error.message || error)
        continue
      }
      const { data: allCountRes, error: cErr } = await supabase.from(t).select('*', { count: 'exact', head: true })
      const total = allCountRes ? allCountRes : 'unknown'
      console.log('\n---')
      console.log(`Table: ${t}`)
      console.log('Sample rows (up to 5):')
      console.dir(data, { depth: 2 })
      // Since head:true returns null data but counts, fallback: query count via select('id', { count: 'exact', head: true })
      try {
        const { count } = await supabase.from(t).select('id', { count: 'exact', head: true })
        console.log('Count:', count)
      } catch (e) {
        console.log('Count unknown')
      }
    } catch (e) {
      console.error('Inspect error for', t, e.message || e)
    }
  }
}

inspect().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1) })
