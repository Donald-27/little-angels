import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing env vars VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })

const SCHOOL_ID = process.env.SCHOOL_ID || 'ce8dc810-594b-4e1d-81d4-0d6d6b57b09b'

function makeStudent() {
  const suffix = Date.now() % 10000
  return {
    student_id: `DEMO${suffix}`,
    name: `Demo Student ${suffix}`,
    date_of_birth: '2015-06-15',
    grade: 'Grade 1',
    class: '1A',
    gender: 'female',
    qr_code: `DEMO-${suffix}`,
    parent_id: null,
    teacher_id: null,
    route_id: null,
    address: {
      city: 'Demo Town',
      county: 'Demo County',
      street: '123 Example Rd',
      postalCode: '00000',
      coordinates: { lat: -1.2921, lng: 36.8219 }
    },
    medical_info: { allergies: [], bloodType: null, conditions: [], medications: [], doctorContact: null },
    emergency_contacts: [ { name: 'Demo Parent', phone: '+254700000000', relationship: 'Parent' } ],
    transport_info: { pickupPoint: 'Demo Stop', dropoffPoint: 'Demo Stop', needsTransport: false, specialInstructions: null },
    academic_info: { performance: null, admissionDate: new Date().toISOString().slice(0,10), previousSchool: null },
    is_active: true,
    school_id: SCHOOL_ID
  }
}

async function run() {
  try {
    // ensure a parent user exists for this school
    const parentEmail = `demo.parent+${Date.now() % 10000}@example.com`
    const { data: existingParents } = await supabase.from('users').select('*').eq('role', 'parent').limit(1)
    let parentId = existingParents && existingParents[0] && existingParents[0].id
    if (!parentId) {
      const { data: newParent, error: pErr } = await supabase.from('users').insert([{ email: parentEmail, name: 'Demo Parent', phone: '+254700000001', role: 'parent', school_id: SCHOOL_ID }]).select().limit(1)
      if (pErr) {
        console.error('Parent insert error:', pErr.message || pErr)
        process.exit(1)
      }
      parentId = newParent[0].id
      console.log('Created parent id:', parentId)
    } else {
      console.log('Using existing parent id:', parentId)
    }

    const demoStudent = makeStudent()
    demoStudent.parent_id = parentId
    const { data, error } = await supabase.from('students').insert(demoStudent).select().limit(1)
    if (error) {
      console.error('Insert error:', error.message || error)
      process.exit(1)
    }
    console.log('Inserted student id:', data && data[0] && data[0].id)
    console.dir(data && data[0], { depth: 3 })
    process.exit(0)
  } catch (e) {
    console.error('Run error:', e.message || e)
    process.exit(1)
  }
}

run()
