import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'
import { faker } from '@faker-js/faker'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing env vars VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })

const SCHOOL_ID = process.env.SCHOOL_ID || 'ce8dc810-594b-4e1d-81d4-0d6d6b57b09b'

// Helpers (borrowed logic from seed.js)
async function createAuthUser(email, password, name, role, schoolId) {
  try {
    let authRes = null
    try {
      const res = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name },
        app_metadata: { role, school_id: schoolId }
      })
      authRes = res?.data ? res.data : res
      if (res?.error) throw res.error
    } catch (createErr) {
      const msg = createErr?.message || String(createErr)
      if (createErr?.status === 422 || msg.toLowerCase().includes('already') || msg.toLowerCase().includes('email_exists') || msg.toLowerCase().includes('user with this email')) {
        // try to locate existing user
        try {
          const { data: listRes, error: listErr } = await supabase.auth.admin.listUsers()
          if (!listErr) {
            const existing = listRes?.users?.find(u => u.email === email)
            if (existing) {
              try {
                await supabase.auth.admin.updateUserById(existing.id, { email_confirm: true, user_metadata: { name }, app_metadata: { role, school_id: schoolId } })
              } catch (e) { /* best-effort */ }
              const { data: profile } = await supabase.from('users').upsert({ id: existing.id, email, name, role, school_id: schoolId, is_active: true }).select().single()
              return profile
            }
          }
        } catch (e) { /* ignore */ }
        // fallback to users table lookup
        try {
          const { data: userRow } = await supabase.from('users').select('*').eq('email', email).limit(1).single()
          if (userRow) {
            try { await supabase.auth.admin.updateUserById(userRow.id, { email_confirm: true, user_metadata: { name }, app_metadata: { role, school_id: schoolId } }) } catch (e) { }
            const { data: profile } = await supabase.from('users').upsert({ id: userRow.id, email, name, role, school_id: schoolId, is_active: true }).select().single()
            return profile
          }
        } catch (e) { }
        throw createErr
      }
      throw createErr
    }

    const userId = authRes?.user?.id || authRes?.data?.user?.id || authRes?.id || authRes?.user_id || null
    if (!userId) throw new Error('Could not determine created user id')

    const { data: profile } = await supabase.from('users').upsert({ id: userId, email, name, role, school_id: schoolId, is_active: true }).select().single()
    return profile
  } catch (err) {
    console.error('createAuthUser error:', err.message || err)
    throw err
  }
}

function randomEldoretCoord() {
  // Rough bounding box around Eldoret (-0.530 to 0.130 lat, 35.0 to 35.5 lng) but we'll center near downtown
  const lat = -0.530 + Math.random() * 0.66
  const lng = 35.05 + Math.random() * 0.5
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }
}

function makeStudent(i, parentId, teacherId, routeId) {
  const suffix = String(1000 + i)
  const coords = randomEldoretCoord()
  return {
    student_id: `LAS${suffix}`,
    name: faker.person.fullName(),
    date_of_birth: faker.date.between('2010-01-01', '2018-12-31').toISOString().slice(0, 10),
    grade: `Grade ${faker.datatype.number({ min: 1, max: 8 })}`,
    class: `${faker.datatype.number({ min: 1, max: 4 })}${String.fromCharCode(65 + (i % 4))}`,
    gender: (faker.person.sex && faker.person.sex() ? (faker.person.sex() === 'male' ? 'male' : 'female') : (Math.random() > 0.5 ? 'male' : 'female')),
    qr_code: `QR-${suffix}`,
    parent_id: parentId,
    teacher_id: teacherId,
    route_id: routeId,
    address: {
      street: faker.address.streetAddress(),
      city: 'Eldoret',
      county: 'Uasin Gishu',
      postalCode: faker.address.zipCode('#####'),
      coordinates: coords
    },
    medical_info: { allergies: [], medications: [], conditions: [], bloodType: null, doctorContact: null },
    emergency_contacts: [{ name: 'Parent', phone: '+2547' + faker.string.numeric(8), relationship: 'Parent' }],
    transport_info: { needsTransport: true, pickupPoint: 'Main Stop', dropoffPoint: 'Main Stop' },
    academic_info: { admissionDate: new Date().toISOString().slice(0, 10), previousSchool: null },
    is_active: true,
    school_id: SCHOOL_ID
  }
}

async function run() {
  try {
    console.log('Seeding large demo dataset...')

    // ensure school exists
    const { data: school } = await supabase.from('schools').upsert({ id: SCHOOL_ID, name: 'Little Angels School', address: 'Eldoret, Kenya', motto: "Nurturing Tomorrow's Leaders" }).select().single()

    // create admin if missing
    const admin = await createAuthUser('dev.admin+demo@littleangels.ac.ke', 'admin123', 'Dev Admin', 'admin', SCHOOL_ID)
    console.log('Admin ready:', admin.email)

    // create accounts person
    const accounts = await createAuthUser('accounts.demo@littleangels.ac.ke', 'accounts123', 'Accounts Person', 'accounts', SCHOOL_ID)

    // create teachers
    const teacherProfiles = []
    for (let t = 1; t <= 9; t++) {
      const email = `teacher${t}.demo+${Date.now() % 10000}@littleangels.ac.ke`
      const prof = await createAuthUser(email, 'teacher123', `Teacher ${t}`, 'teacher', SCHOOL_ID)
      teacherProfiles.push(prof)
    }
    console.log('Teachers created:', teacherProfiles.length)

    // create drivers
    const driverProfiles = []
    for (let d = 1; d <= 7; d++) {
      const email = `driver${d}.demo+${Date.now() % 10000}@littleangels.ac.ke`
      const prof = await createAuthUser(email, 'driver123', `Driver ${d}`, 'driver', SCHOOL_ID)
      driverProfiles.push(prof)
    }
    console.log('Drivers created:', driverProfiles.length)

    // create other staff
    const staffProfiles = []
    for (let s = 1; s <= 5; s++) {
      const email = `staff${s}.demo+${Date.now() % 10000}@littleangels.ac.ke`
      const prof = await createAuthUser(email, 'staff123', `Staff ${s}`, 'staff', SCHOOL_ID)
      staffProfiles.push(prof)
    }

    // create parents pool
    const parentProfiles = []
    for (let p = 1; p <= 60; p++) {
      const email = `parent${p}.demo+${Date.now() % 10000}@example.com`
      const prof = await createAuthUser(email, 'parent123', `Parent ${p}`, 'parent', SCHOOL_ID)
      parentProfiles.push(prof)
    }
    console.log('Parents created:', parentProfiles.length)

    // Vehicles + Routes (create 7)
    const vehicleUpserts = []
    for (let v = 1; v <= 7; v++) {
      vehicleUpserts.push({
        plate_number: `EVE ${100 + v}`,
        make: 'Isuzu',
        model: 'NQR',
        year: 2016 + v % 4,
        capacity: 30,
        type: 'bus',
        color: 'White',
        driver_id: driverProfiles[v - 1]?.id,
        gps_device_id: `GPS-${v}`,
        current_location: randomEldoretCoord(),
        status: 'active',
        insurance: {},
        licenses: [],
        school_id: SCHOOL_ID
      })
    }
    const { data: vehicles, error: vehiclesErr } = await supabase.from('vehicles').upsert(vehicleUpserts, { onConflict: 'plate_number' }).select()
    if (vehiclesErr) {
      console.error('Vehicles upsert error:', vehiclesErr)
      throw vehiclesErr
    }
    console.log('Vehicles upserted:', (vehicles || []).length)

    const routeUpserts = vehicles.map((veh, idx) => ({ name: `Eldoret Route ${idx + 1}`, description: `Demo route ${idx + 1}`, vehicle_id: veh.id, driver_id: driverProfiles[idx]?.id, stops: [{ name: `Stop ${idx + 1}A`, lat: -0.5 + idx * 0.01, lng: 35.1 + idx * 0.01, time: '06:30' }, { name: `Stop ${idx + 1}B`, lat: -0.49 + idx * 0.01, lng: 35.11 + idx * 0.01, time: '06:45' }, { name: `Little Angels School`, lat: -0.5, lng: 35.2, time: '07:30' }], distance: 12 + idx, estimated_duration: 30 + idx, is_active: true, school_id: SCHOOL_ID }))
    // upsert routes (no ON CONFLICT clause because the routes table may lack a unique constraint on name)
    const { data: routes, error: routesErr } = await supabase.from('routes').upsert(routeUpserts).select()
    if (routesErr) {
      console.error('Routes upsert error:', routesErr)
      throw routesErr
    }
    if (!routes || routes.length === 0) {
      throw new Error('No routes returned from upsert')
    }
    console.log('Routes upserted:', (routes || []).length)

    // Create students (130) distributing across parents, teachers, routes
    const studentsBatch = []
    for (let i = 1; i <= 130; i++) {
      const parent = parentProfiles[(i - 1) % parentProfiles.length]
      const teacher = teacherProfiles[(i - 1) % teacherProfiles.length]
      const route = routes[(i - 1) % routes.length]
      studentsBatch.push(makeStudent(i, parent.id, teacher.id, route.id))
    }

    // Insert in chunks to avoid payload size issues
    const chunkSize = 25
    for (let k = 0; k < studentsBatch.length; k += chunkSize) {
      const chunk = studentsBatch.slice(k, k + chunkSize)
      const { data: ins, error: insErr } = await supabase.from('students').upsert(chunk, { onConflict: 'student_id' }).select()
      if (insErr) throw insErr
      console.log(`Inserted students ${k + 1}-${Math.min(k + chunkSize, studentsBatch.length)}`)
    }

    console.log('✅ Large demo dataset seeded successfully.')
    process.exit(0)
  } catch (e) {
    console.error('Seeding failed:', e.message || e)
    if (e && e.stack) console.error(e.stack)
    process.exit(1)
  }
}

run()
