import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://zvkfuljxidxtuqrmquso.supabase.co'
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
const SCHOOL_ID = process.env.SCHOOL_ID || 'ce8dc810-594b-4e1d-81d4-0d6d6b57b09b'

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })

async function run() {
  // pick a sender user in the school
  const { data: userRows, error: userErr } = await supabase.from('users').select('id,email,role').eq('school_id', SCHOOL_ID).limit(5)
  if (userErr || !userRows || userRows.length === 0) {
    console.error('Could not find a user in school:', userErr ? userErr.message : 'none')
    process.exit(1)
  }
  const user = userRows[0]
  console.log('Using sender:', user.email || user.id)

  const { data: before, error: bErr } = await supabase.from('messages').select('*', { count: 'exact', head: true }).eq('school_id', SCHOOL_ID)
  if (bErr) console.warn('Failed to get before count:', bErr.message)
  const beforeCount = before ?? 'unknown'
  console.log('Messages before:', beforeCount)

  const payload = {
    chat_id: null,
    sender_id: user.id,
    content: `Smoke test message from script at ${new Date().toISOString()}`,
    message_type: 'text',
    created_at: new Date().toISOString(),
    school_id: SCHOOL_ID
  }

  // Try to find a chat for the school
  const { data: chat, error: chatErr } = await supabase.from('chats').select('id').eq('school_id', SCHOOL_ID).limit(1).single()
  if (chatErr || !chat) {
    console.log('No chat found, will insert as chat_id null (or create a test chat)')
  } else {
    payload.chat_id = chat.id
    console.log('Posting to chat id:', chat.id)
  }

  const { data: inserted, error: insertErr } = await supabase.from('messages').insert(payload).select('*').single()
  if (insertErr) {
    console.error('Insert failed:', insertErr.message || insertErr)
    process.exit(1)
  }
  console.log('Inserted message id:', inserted.id)

  const { data: after, error: aErr } = await supabase.from('messages').select('*', { count: 'exact', head: true }).eq('school_id', SCHOOL_ID)
  if (aErr) console.warn('Failed to get after count:', aErr.message)
  const afterCount = after ?? 'unknown'
  console.log('Messages after:', afterCount)

  process.exit(0)
}

run().catch(e => { console.error(e); process.exit(1) })
