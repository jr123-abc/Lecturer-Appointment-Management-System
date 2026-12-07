import axios from 'axios'
import { initialData } from './data'

const useApi = import.meta.env.VITE_USE_API === 'true'
const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  headers: { 'Content-Type': 'application/json' }
})

http.interceptors.request.use(config => {
  const token = localStorage.getItem('lams_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

const read = () => {
  const saved = localStorage.getItem('lams_demo_data')
  if (!saved) {
    localStorage.setItem('lams_demo_data', JSON.stringify(initialData))
    return structuredClone(initialData)
  }
  return JSON.parse(saved)
}
const write = data => localStorage.setItem('lams_demo_data', JSON.stringify(data))

const passwordHash = async password => {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const digest = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
    key,
    256
  ))
  return `${Array.from(salt, byte => byte.toString(16).padStart(2, '0')).join('')}:${Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('')}`
}

const verifyDemoPassword = async (password, storedHash) => {
  const [saltHex, expected] = storedHash.split(':')
  const salt = new Uint8Array(saltHex.match(/.{2}/g).map(byte => parseInt(byte, 16)))
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const digest = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
    key,
    256
  ))
  const actual = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('')
  return actual === expected
}

export async function getData() {
  if (useApi) return (await http.get('/dashboard/overview')).data
  return read()
}
export async function login(email, password, role) {
  if (useApi) return (await http.post('/auth/login', { email, password })).data
  const user = read().users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.role === role)
  const storedHash = JSON.parse(localStorage.getItem('lams_demo_credentials') || '{}')[email.toLowerCase()]
  const validPassword = storedHash
    ? await verifyDemoPassword(password, storedHash)
    : password === 'demo123'
  if (!user || !validPassword) throw new Error('Invalid demo credentials.')
  return { user, token: 'demo-token' }
}
export async function registerAccount(account) {
  if (useApi) return (await http.post('/auth/register', account)).data
  const data = read()
  const email = account.email.trim().toLowerCase()
  if (data.users.some(user => user.email.toLowerCase() === email)) {
    throw new Error('An account with this email already exists.')
  }
  if (account.role === 'STUDENT' && data.users.some(user => user.studentNumber === account.studentNumber)) {
    throw new Error('This student number is already registered.')
  }
  const hashedPassword = await passwordHash(account.password)
  const id = Math.max(0, ...data.users.map(user => user.id), ...data.lecturers.map(lecturer => lecturer.id)) + 1
  const user = {
    id,
    name: account.name.trim(),
    email,
    role: account.role,
    department: account.department.trim(),
    phone: account.phone || ''
  }
  if (account.role === 'STUDENT') {
    user.studentNumber = account.studentNumber.trim()
    user.studyYear = Number(account.studyYear)
  } else {
    user.title = account.title.trim()
    user.bio = account.bio.trim()
    data.lecturers.push({
      id,
      name: user.name,
      title: user.title,
      department: user.department,
      email,
      bio: user.bio
    })
  }
  data.users.push(user)
  if (!data.departments.includes(user.department)) data.departments.push(user.department)
  write(data)
  const credentials = JSON.parse(localStorage.getItem('lams_demo_credentials') || '{}')
  credentials[email] = hashedPassword
  localStorage.setItem('lams_demo_credentials', JSON.stringify(credentials))
  return { message: 'Registration successful. You can now sign in to the local demo.' }
}
export async function forgotPassword(email) {
  if (useApi) return (await http.post('/auth/forgot-password', { email })).data
  return { message: 'Password reset email is available when the backend SMTP service is configured.' }
}
export async function verifyEmail(token) {
  if (!useApi) return { message: 'Email verification requires the backend service.' }
  return (await http.post('/auth/verify-email', { token })).data
}
export async function resetPassword(token, newPassword) {
  if (!useApi) throw new Error('Password reset requires the backend service.')
  return (await http.post('/auth/reset-password', { token, newPassword })).data
}
export async function bookAppointment(slotId, studentId, type, reason) {
  if (useApi) return (await http.post('/appointments', { slotId, appointmentType: type, purpose: reason })).data
  const data = read()
  const slot = data.slots.find(s => s.id === Number(slotId))
  if (!slot || !slot.active || slot.booked >= slot.capacity) throw new Error('This slot is no longer available.')
  const appointment = { id: Date.now(), slotId: slot.id, studentId, type, reason, status: 'PENDING', lecturerNote: '', requestedAt: new Date().toISOString(), participants: [studentId] }
  data.appointments.push(appointment)
  slot.booked += 1
  data.notifications.push({ id: Date.now() + 1, userId: slot.lecturerId, message: 'A new appointment request was received.', read: false })
  write(data)
  return appointment
}
export async function updateAppointment(id, status, note = '', cancellationReason = '') {
  if (useApi) return (await http.patch(`/appointments/${id}/status`, {
    status,
    lecturerNote: note,
    cancellationReason
  })).data
  const data = read()
  const appointment = data.appointments.find(a => a.id === Number(id))
  if (!appointment) throw new Error('Appointment not found.')
  if (!['APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED'].includes(status)) throw new Error('Invalid status.')
  const previous = appointment.status
  appointment.status = status
  appointment.lecturerNote = note
  appointment.cancellationReason = status === 'CANCELLED' ? cancellationReason.trim() : ''
  appointment.decidedAt = new Date().toISOString()
  if (['REJECTED', 'CANCELLED'].includes(status) && !['REJECTED', 'CANCELLED'].includes(previous)) {
    const slot = data.slots.find(s => s.id === appointment.slotId)
    if (slot) slot.booked = Math.max(0, slot.booked - 1)
  }
  const slot = data.slots.find(s => s.id === appointment.slotId)
  const recipient = status === 'CANCELLED' ? slot?.lecturerId : appointment.studentId
  const reasonText = status === 'CANCELLED' && cancellationReason.trim()
    ? ` Reason: ${cancellationReason.trim()}`
    : ''
  data.notifications.push({ id: Date.now(), userId: recipient, message: `Appointment #${id} status changed to ${status}.${reasonText}`, read: false })
  write(data)
  return appointment
}
export async function createSlot(slot) {
  if (useApi) return (await http.post('/availability-slots', slot)).data
  const data = read()
  data.slots.push({ ...slot, id: Date.now(), booked: 0, active: true })
  write(data)
}
export async function createWeeklyAvailability(availability) {
  if (useApi) return (await http.post('/availability-slots/week', availability)).data
  const data = read()
  const base = new Date(`${availability.weekStart}T12:00:00`)
  const start = Number(availability.start.slice(0, 2)) * 60 + Number(availability.start.slice(3))
  const end = Number(availability.end.slice(0, 2)) * 60 + Number(availability.end.slice(3))
  const duration = Number(availability.slotMinutes)
  if (end <= start) throw new Error('End time must be later than start time.')
  const created = []
  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(base)
    date.setDate(base.getDate() + offset)
    const day = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][date.getDay()]
    if (!availability.days.includes(day)) continue
    const dateString = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    for (let minute = start; minute + duration <= end; minute += duration) {
      const startTime = `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`
      const finish = minute + duration
      const endTime = `${String(Math.floor(finish / 60)).padStart(2, '0')}:${String(finish % 60).padStart(2, '0')}`
      const conflict = data.slots.some(slot =>
        slot.lecturerId === availability.lecturerId &&
        slot.date === dateString &&
        slot.active &&
        startTime < slot.end &&
        slot.start < endTime
      ) || created.some(slot =>
        slot.date === dateString && startTime < slot.end && slot.start < endTime
      )
      if (conflict) throw new Error(`The selected time overlaps an existing slot on ${dateString}.`)
      created.push({
        ...availability,
        id: Date.now() + created.length,
        date: dateString,
        start: startTime,
        end: endTime,
        booked: 0,
        active: true
      })
    }
  }
  if (!created.length) throw new Error('No appointment slots fit the selected week and time range.')
  data.slots.push(...created)
  write(data)
  return created
}
export async function updateSlot(id, slot) {
  if (useApi) return (await http.patch(`/availability-slots/${id}`, slot)).data
  const data = read()
  const current = data.slots.find(existing => existing.id === Number(id))
  if (!current) throw new Error('Availability slot not found.')
  if (current.booked > 0) throw new Error('A slot with existing bookings cannot be edited.')
  const conflict = data.slots.some(existing =>
    existing.id !== current.id &&
    existing.lecturerId === current.lecturerId &&
    existing.date === slot.date &&
    existing.active &&
    slot.start < existing.end &&
    existing.start < slot.end
  )
  if (conflict) throw new Error('This availability overlaps an existing slot.')
  Object.assign(current, slot)
  write(data)
  return current
}
export async function markNotificationRead(id) {
  if (useApi) return http.patch(`/notifications/${id}/read`)
  const data = read()
  const n = data.notifications.find(x => x.id === Number(id))
  if (n) n.read = true
  write(data)
}
export async function updateProfile(userId, name) {
  if (useApi) return (await http.patch('/users/me', { name })).data
  const data = read()
  const u = data.users.find(x => x.id === userId)
  if (u) u.name = name
  write(data)
}
export { http }
