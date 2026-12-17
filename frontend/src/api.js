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

http.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.data?.message) error.message = error.response.data.message
    return Promise.reject(error)
  }
)

const read = () => {
  const saved = localStorage.getItem('lams_demo_data')
  if (!saved) {
    const data = structuredClone(initialData)
    data.recurringAvailability ||= {}
    data.availabilityOverrides ||= {}
    localStorage.setItem('lams_demo_data', JSON.stringify(data))
    return data
  }
  const data = JSON.parse(saved)
  data.recurringAvailability ||= {}
  data.availabilityOverrides ||= {}
  return data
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
  const data = read()
  let changed = false
  for (const lecturerId of Object.keys(data.recurringAvailability)) {
    changed = reconcileDemoAvailability(data, Number(lecturerId)) || changed
  }
  if (changed) write(data)
  return data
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
  if (account.role === 'STUDENT') {
    const studyYear = Number(account.studyYear)
    if (!Number.isInteger(studyYear) || studyYear < 1 || studyYear > 4) {
      throw new Error('Study year must be 1, 2, 3, or 4.')
    }
  }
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
  const studentName = data.users.find(user => Number(user.id) === Number(studentId))?.name || 'A student'
  data.notifications.push({
    id: Date.now() + 1,
    userId: slot.lecturerId,
    message: `New appointment request #${appointment.id} from ${studentName}.`,
    read: false,
    createdAt: new Date().toISOString()
  })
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
  data.notifications.push({ id: Date.now(), userId: recipient, message: `Appointment #${id} status changed to ${status}.${reasonText}`, read: false, createdAt: new Date().toISOString() })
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

const dateKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const validDateKey = value => /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  dateKey(new Date(`${value}T12:00:00`)) === value
const minutesOf = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5))
const timeOf = value => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`
const overlaps = (a, b) => a.date === b.date && a.start < b.end && b.start < a.end
const isFutureSlot = slot => new Date(`${slot.date}T${slot.start}:00`).getTime() > Date.now()
const slotKey = slot => `${slot.date}|${slot.start}`
const sameSlotConfiguration = (a, b) =>
  a.date === b.date &&
  a.start === b.start &&
  a.end === b.end &&
  a.mode === b.mode &&
  a.location === b.location &&
  Number(a.capacity) === Number(b.capacity)
const sameSlotState = (a, b) =>
  sameSlotConfiguration(a, b) && Boolean(a.dateOverride) === Boolean(b.dateOverride)

function validateDemoRanges(ranges) {
  const sorted = ranges.slice().sort((a, b) => a.start.localeCompare(b.start))
  for (let index = 0; index < sorted.length; index += 1) {
    const range = sorted[index]
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(range.start) ||
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(range.end) ||
        range.end <= range.start) {
      throw new Error('Each time range must have a valid start and a later end time.')
    }
    if (index && range.start < sorted[index - 1].end) {
      throw new Error('Time ranges for the same date cannot overlap.')
    }
  }
}

function demoRangesForDate(weekly, overrides, date) {
  const day = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][date.getDay()]
  const ranges = weekly.weeklyRanges.filter(range => range.day === day).map(({ start, end }) => ({ start, end }))
  const override = overrides.find(item => item.date === dateKey(date))
  if (!override) return ranges
  if (override.type === 'UNAVAILABLE') return []
  if (override.type === 'REPLACE') return override.ranges
  const combined = [...ranges, ...override.ranges]
  validateDemoRanges(combined)
  return combined.sort((a, b) => a.start.localeCompare(b.start))
}

function isDemoDateOverrideSlot(weekly, overrides, date, start, end) {
  const override = overrides.find(item => item.date === dateKey(date))
  if (!override || override.type === 'UNAVAILABLE') return false
  if (override.type === 'REPLACE') return true
  const day = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][date.getDay()]
  return !weekly.weeklyRanges.some(range =>
    range.day === day && start >= range.start && end <= range.end
  )
}

function reconcileDemoAvailability(data, lecturerId) {
  const weekly = data.recurringAvailability[lecturerId]
  if (!weekly) return false
  if (!Number.isInteger(Number(weekly.slotMinutes)) || weekly.slotMinutes < 10 || weekly.slotMinutes > 240 ||
      !Number.isInteger(Number(weekly.capacity)) || weekly.capacity < 1 || weekly.capacity > 20 ||
      !weekly.location?.trim() || !['Physical', 'Online'].includes(weekly.mode) ||
      !Array.isArray(weekly.weeklyRanges) ||
      weekly.weeklyRanges.some(range => !['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'].includes(range.day))) {
    throw new Error('Check the appointment length, capacity, meeting mode, and location.')
  }
  for (const day of ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']) {
    validateDemoRanges(weekly.weeklyRanges.filter(range => range.day === day))
  }
  const overrides = data.availabilityOverrides[lecturerId] || []
  for (const override of overrides) {
    if (!['UNAVAILABLE', 'REPLACE', 'ADD'].includes(override.type)) {
      throw new Error('Choose a valid type for each date change.')
    }
    if (!validDateKey(override.date)) throw new Error('Date changes must use a valid calendar date.')
    if (override.type === 'UNAVAILABLE' && override.ranges.length) {
      throw new Error('An unavailable date cannot include time ranges.')
    }
    if (override.type !== 'UNAVAILABLE') validateDemoRanges(override.ranges)
  }
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)
  const endDate = new Date(today)
  endDate.setDate(endDate.getDate() + 90)
  for (const override of overrides) {
    if (override.date >= dateKey(today)) {
      demoRangesForDate(weekly, overrides, new Date(`${override.date}T12:00:00`))
    }
  }
  const planned = []

  for (let date = new Date(today); date < endDate; date.setDate(date.getDate() + 1)) {
    for (const range of demoRangesForDate(weekly, overrides, date)) {
      const start = minutesOf(range.start)
      const end = minutesOf(range.end)
      for (let minute = start; minute + Number(weekly.slotMinutes) <= end; minute += Number(weekly.slotMinutes)) {
        const slot = {
          lecturerId,
          date: dateKey(date),
          start: timeOf(minute),
          end: timeOf(minute + Number(weekly.slotMinutes)),
          mode: weekly.mode,
          location: weekly.location,
          capacity: Number(weekly.capacity),
          booked: 0,
          active: true,
          recurring: true,
          settingsOverride: false,
          dateOverride: isDemoDateOverrideSlot(
            weekly, overrides, date, timeOf(minute), timeOf(minute + Number(weekly.slotMinutes)))
        }
        if (isFutureSlot(slot)) planned.push(slot)
      }
    }
  }

  const futureExisting = data.slots.filter(slot =>
    slot.lecturerId === lecturerId && slot.recurring && isFutureSlot(slot)
  )
  const customizedSlots = futureExisting.filter(slot => slot.active && slot.settingsOverride)
  for (let index = planned.length - 1; index >= 0; index -= 1) {
    const candidate = planned[index]
    const isCustomizedSlot = customizedSlots.some(slot => slotKey(slot) === slotKey(candidate))
    if (!isCustomizedSlot && customizedSlots.some(slot =>
      slot.date === candidate.date && overlaps(slot, candidate)
    )) {
      planned.splice(index, 1)
    }
  }
  const plannedByKey = new Map(planned.map(slot => [slotKey(slot), slot]))

  for (const current of futureExisting) {
    if (current.booked > 0) {
      const replacement = plannedByKey.get(slotKey(current))
      if (!replacement || (!current.settingsOverride && !sameSlotConfiguration(current, replacement))) {
        throw new Error('This change would affect a booked appointment. Cancel or move that appointment first.')
      }
    }
  }

  for (const candidate of planned) {
    const conflict = data.slots.some(current =>
      current.lecturerId === lecturerId &&
      current.active &&
      !current.recurring &&
      overlaps(candidate, current)
    )
    if (conflict) throw new Error(`The recurring schedule overlaps an existing slot on ${candidate.date}.`)
  }

  let changed = false
  const retained = new Set()
  for (const candidate of planned) {
    const matches = futureExisting.filter(current => slotKey(current) === slotKey(candidate))
    const current = matches.find(slot => slot.booked > 0) || matches[0]
    if (current) {
      retained.add(current.id)
      if (current.settingsOverride) {
        if (current.booked === 0 && !current.active) {
          current.active = true
          changed = true
        }
        if (Boolean(current.dateOverride) !== Boolean(candidate.dateOverride)) {
          current.dateOverride = candidate.dateOverride
          changed = true
        }
      } else if (current.booked === 0 && (
        !sameSlotState(current, candidate) ||
        !current.active
      )) {
        Object.assign(current, candidate, { id: current.id })
        changed = true
      }
      for (const duplicate of matches) {
        if (duplicate.id !== current.id && duplicate.booked === 0 && duplicate.active) {
          duplicate.active = false
          changed = true
        }
      }
    } else {
      candidate.id = Date.now() + data.slots.length + planned.indexOf(candidate)
      data.slots.push(candidate)
      changed = true
    }
  }

  for (const current of futureExisting) {
    if (!retained.has(current.id) && current.booked === 0 && current.active) {
      current.active = false
      changed = true
    }
  }
  return changed
}

export async function getRecurringSchedule(lecturerId) {
  if (useApi) return (await http.get('/availability-slots/schedule')).data
  const data = read()
  reconcileDemoAvailability(data, Number(lecturerId))
  write(data)
  return {
    weekly: data.recurringAvailability[lecturerId] || null,
    exceptions: (data.availabilityOverrides[lecturerId] || [])
      .filter(item => item.date >= dateKey(new Date()))
      .sort((a, b) => a.date.localeCompare(b.date))
  }
}

export async function saveWeeklyAvailability(lecturerId, weekly) {
  if (useApi) return (await http.put('/availability-slots/weekly', weekly)).data
  const data = read()
  const previous = data.recurringAvailability[lecturerId]
  data.recurringAvailability[lecturerId] = weekly
  try {
    reconcileDemoAvailability(data, Number(lecturerId))
  } catch (error) {
    if (previous) data.recurringAvailability[lecturerId] = previous
    else delete data.recurringAvailability[lecturerId]
    throw error
  }
  write(data)
  return {
    weekly,
    exceptions: (data.availabilityOverrides[lecturerId] || [])
      .filter(item => item.date >= dateKey(new Date()))
      .sort((a, b) => a.date.localeCompare(b.date))
  }
}

export async function saveDateOverride(lecturerId, date, override) {
  if (useApi) return (await http.put(`/availability-slots/exceptions/${date}`, override)).data
  const data = read()
  if (!data.recurringAvailability[lecturerId]) throw new Error('Save a weekly schedule before adding date changes.')
  if (!validDateKey(date) || date < dateKey(new Date())) {
    throw new Error('Availability date changes must be scheduled for today or later.')
  }
  if (!['UNAVAILABLE', 'REPLACE', 'ADD'].includes(override.type)) {
    throw new Error('Choose unavailable, replace, or add availability for this date.')
  }
  if (override.type === 'UNAVAILABLE' && override.ranges.length) {
    throw new Error('An unavailable date cannot include time ranges.')
  }
  if (override.type !== 'UNAVAILABLE') {
    if (!override.ranges.length) throw new Error('Add at least one time range for this date change.')
    validateDemoRanges(override.ranges)
  }
  const existing = data.availabilityOverrides[lecturerId] || []
  const next = [...existing.filter(item => item.date !== date), { ...override, date }]
  data.availabilityOverrides[lecturerId] = next
  try {
    reconcileDemoAvailability(data, Number(lecturerId))
  } catch (error) {
    data.availabilityOverrides[lecturerId] = existing
    throw error
  }
  write(data)
  return {
    weekly: data.recurringAvailability[lecturerId],
    exceptions: next.filter(item => item.date >= dateKey(new Date())).sort((a, b) => a.date.localeCompare(b.date))
  }
}

export async function removeDateOverride(lecturerId, date) {
  if (useApi) return (await http.delete(`/availability-slots/exceptions/${date}`)).data
  const data = read()
  const existing = data.availabilityOverrides[lecturerId] || []
  const next = existing.filter(item => item.date !== date)
  data.availabilityOverrides[lecturerId] = next
  try {
    reconcileDemoAvailability(data, Number(lecturerId))
  } catch (error) {
    data.availabilityOverrides[lecturerId] = existing
    throw error
  }
  write(data)
  return {
    weekly: data.recurringAvailability[lecturerId] || null,
    exceptions: next.filter(item => item.date >= dateKey(new Date())).sort((a, b) => a.date.localeCompare(b.date))
  }
}

export async function updateSlot(id, slot) {
  if (useApi) return (await http.patch(`/availability-slots/${id}`, slot)).data
  const data = read()
  const current = data.slots.find(existing => existing.id === Number(id))
  if (!current) throw new Error('Availability slot not found.')
  if (current.booked > 0) throw new Error('A slot with existing bookings cannot be edited.')
  if (current.recurring) {
    const weekly = data.recurringAvailability[current.lecturerId]
    if (!weekly) throw new Error('Save a weekly schedule before editing recurring slots.')
    const overrides = data.availabilityOverrides[current.lecturerId] || []
    const date = new Date(`${slot.date}T12:00:00`)
    const ranges = demoRangesForDate(weekly, overrides, date)
    if (!ranges.some(range => slot.start >= range.start && slot.end <= range.end)) {
      throw new Error('A customized slot must stay within its scheduled availability range.')
    }
  }
  const conflict = data.slots.some(existing =>
    existing.id !== current.id &&
    existing.lecturerId === current.lecturerId &&
    existing.date === slot.date &&
    existing.active &&
    slot.start < existing.end &&
    existing.start < slot.end
  )
  if (conflict) throw new Error('This availability overlaps an existing slot.')
  Object.assign(current, slot, {
    settingsOverride: current.recurring ? true : Boolean(current.settingsOverride)
  })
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
