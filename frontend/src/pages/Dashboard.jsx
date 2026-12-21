import React from 'react'
import { NavLink } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  Building2,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  GraduationCap,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  UserCheck,
  Users
} from 'lucide-react'
import { AppointmentTable, EmptyState, Status, roleLabel } from '../components/UI'

function todayKey() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export default function Dashboard({ session, data }) {
  if (session.role === 'LECTURER') {
    return <LecturerDashboard session={session} data={data} />
  }
  if (session.role === 'ADMIN') {
    return <AdminDashboard session={session} data={data} />
  }
  return <StudentDashboard session={session} data={data} />
}

function NotificationsPreview({ notifications }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h3>Notifications</h3>
          <p>Latest portal updates</p>
        </div>
        <NavLink to="/notifications" className="text-btn">
          View all <ArrowRight size={14} />
        </NavLink>
      </div>

      {notifications.length ? (
        <div className="mini-list">
          {notifications.slice(0, 4).map(n => (
            <div className="mini-item" key={n.id}>
              <div
                className="notification-dot"
                style={!n.read ? { background: 'var(--blue)' } : undefined}
                aria-hidden="true"
              />
              <div className="mini-item-main">
                <b>{n.message}</b>
                <small>{n.read ? 'Read' : 'Unread'}{n.createdAt ? ` · ${n.createdAt}` : ''}</small>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Bell}
          title="All caught up"
          description="You have no new notifications right now."
        />
      )}
    </section>
  )
}

function StudentDashboard({ session, data }) {
  const mine = data.appointments.filter(a => Number(a.studentId) === Number(session.id))
  const pending = mine.filter(a => a.status === 'PENDING')
  const upcoming = mine.filter(a => ['PENDING', 'APPROVED'].includes(a.status))
  const approvedCount = mine.filter(a => a.status === 'APPROVED').length
  const myNotifications = data.notifications
    .filter(n => Number(n.userId) === Number(session.id))
    .slice()
    .reverse()
  const unreadCount = myNotifications.filter(n => !n.read).length

  return (
    <>
      <section className="welcome-banner">
        <div>
          <span className="eyebrow light">STUDENT WORKSPACE</span>
          <h2>Welcome back, {session.name?.split(' ')[0] || 'Student'}</h2>
          <p>
            Browse faculty office hours, request consultations, and keep track of your upcoming appointments.
          </p>
          <div className="welcome-banner-meta">
            {session.department && (
              <span className="welcome-pill"><GraduationCap size={14} /> {session.department}</span>
            )}
            {session.studentNumber && (
              <span className="welcome-pill">ID: {session.studentNumber}</span>
            )}
            <span className="welcome-pill"><Bell size={14} /> {unreadCount} unread {unreadCount === 1 ? 'update' : 'updates'}</span>
          </div>
        </div>
        <div className="welcome-banner-actions">
          <NavLink to="/lecturers" className="primary">
            <Search size={16} /> Find Lecturers
          </NavLink>
          <NavLink to="/appointments" className="secondary">
            <CalendarDays size={16} /> My Appointments
          </NavLink>
        </div>
      </section>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span>Total Appointments</span>
            <span className="stat-icon"><CalendarDays size={18} /></span>
          </div>
          <strong>{mine.length}</strong>
          <small>All submitted requests</small>
        </div>

        <div className="stat-card accent-amber">
          <div className="stat-top">
            <span>Pending Response</span>
            <span className="stat-icon"><Clock3 size={18} /></span>
          </div>
          <strong>{pending.length}</strong>
          <small>Awaiting lecturer review</small>
        </div>

        <div className="stat-card accent-green">
          <div className="stat-top">
            <span>Approved &amp; Active</span>
            <span className="stat-icon"><CheckCircle2 size={18} /></span>
          </div>
          <strong>{approvedCount}</strong>
          <small>{upcoming.length} total upcoming</small>
        </div>

        <div className="stat-card accent-teal">
          <div className="stat-top">
            <span>Faculty Directory</span>
            <span className="stat-icon"><Users size={18} /></span>
          </div>
          <strong>{data.lecturers.length}</strong>
          <small>Lecturers across {data.departments.length} departments</small>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-stack">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Upcoming Appointments</h3>
                <p>Pending and approved academic sessions</p>
              </div>
              <NavLink to="/appointments" className="text-btn">
                Manage all <ArrowRight size={14} />
              </NavLink>
            </div>

            {upcoming.length ? (
              <div className="mini-list">
                {upcoming.slice().reverse().slice(0, 4).map(a => {
                  const slot = data.slots.find(s => Number(s.id) === Number(a.slotId))
                  const lecturer = data.lecturers.find(
                    l => Number(l.id) === Number(a.lecturerId ?? slot?.lecturerId)
                  )
                  return (
                    <div className="mini-item" key={a.id}>
                      <div className="mini-item-main">
                        <b>{lecturer?.name || `Appointment #${a.id}`} · {a.type || 'Individual'}</b>
                        <small>
                          {slot ? `${slot.date} · ${slot.start}–${slot.end} · ${slot.mode} (${slot.location})` : 'Slot details unavailable'}
                        </small>
                      </div>
                      <Status value={a.status} />
                    </div>
                  )
                })}
              </div>
            ) : (
              <EmptyState
                icon={CalendarCheck2}
                title="No upcoming appointments"
                description="Find a lecturer to book your next academic consultation."
                action={
                  <NavLink to="/lecturers" className="primary">
                    Browse lecturers
                  </NavLink>
                }
              />
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Recent Appointment History</h3>
                <p>Your latest requests and outcomes</p>
              </div>
              <span className="tag">LATEST</span>
            </div>
            <AppointmentTable
              appointments={mine.slice().reverse().slice(0, 5)}
              data={data}
              sessionRole="STUDENT"
            />
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Find Lecturers</h3>
                <p>Browse faculty members and open consultation slots</p>
              </div>
              <NavLink to="/lecturers" className="text-btn">
                Full directory <ArrowRight size={14} />
              </NavLink>
            </div>

            {data.lecturers.length ? (
              <div className="lecturer-mini-grid">
                {data.lecturers.slice(0, 3).map(lecturer => {
                  const today = todayKey()
                  const openSlots = data.slots.filter(
                    s => Number(s.lecturerId) === Number(lecturer.id) && s.active && s.booked < s.capacity && s.date >= today
                  ).length
                  return (
                    <div className="lecturer-mini-card" key={lecturer.id}>
                      <div className="lecturer-mini-top">
                        <div className="avatar small">
                          {lecturer.name.split(' ').filter(Boolean).slice(-1)[0]?.[0] || 'L'}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <b>{lecturer.name}</b>
                          <small>{lecturer.department}</small>
                        </div>
                      </div>
                      <span className="tag teal" style={{ width: 'fit-content' }}>
                        {openSlots} open {openSlots === 1 ? 'slot' : 'slots'}
                      </span>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="empty">No lecturers available yet.</div>
            )}
          </section>
        </div>

        <div className="dashboard-stack">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Quick Actions</h3>
                <p>Jump straight to common tasks</p>
              </div>
            </div>
            <div className="quick-links-list">
              <NavLink to="/lecturers" className="quick-link">
                <span className="quick-link-icon"><Search size={17} /></span>
                <span>Find a lecturer &amp; book</span>
                <ArrowRight size={16} className="quick-link-arrow" />
              </NavLink>
              <NavLink to="/appointments" className="quick-link">
                <span className="quick-link-icon"><CalendarDays size={17} /></span>
                <span>View my bookings</span>
                <ArrowRight size={16} className="quick-link-arrow" />
              </NavLink>
              <NavLink to="/notifications" className="quick-link">
                <span className="quick-link-icon"><Bell size={17} /></span>
                <span>Check notifications</span>
                <ArrowRight size={16} className="quick-link-arrow" />
              </NavLink>
              <NavLink to="/profile" className="quick-link">
                <span className="quick-link-icon"><Settings size={17} /></span>
                <span>Update my profile</span>
                <ArrowRight size={16} className="quick-link-arrow" />
              </NavLink>
            </div>
          </section>

          <NotificationsPreview notifications={myNotifications} />
        </div>
      </div>
    </>
  )
}

function LecturerDashboard({ session, data }) {
  const mine = data.appointments.filter(a =>
    data.slots.some(s => Number(s.id) === Number(a.slotId) && Number(s.lecturerId) === Number(session.id))
  )
  const pending = mine.filter(a => a.status === 'PENDING')
  const approved = mine.filter(a => a.status === 'APPROVED')
  const today = todayKey()
  const activeUpcomingSlots = data.slots
    .filter(s => Number(s.lecturerId) === Number(session.id) && s.active && s.date >= today)
    .slice()
    .sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`))
  const openSlotsCount = activeUpcomingSlots.filter(s => s.booked < s.capacity).length
  const myNotifications = data.notifications
    .filter(n => Number(n.userId) === Number(session.id))
    .slice()
    .reverse()

  const scheduleByDate = activeUpcomingSlots.reduce((acc, slot) => {
    const existing = acc.find(item => item.date === slot.date)
    if (existing) {
      existing.total += 1
      existing.booked += slot.booked
      existing.capacity += slot.capacity
    } else {
      acc.push({ date: slot.date, total: 1, booked: slot.booked, capacity: slot.capacity })
    }
    return acc
  }, [])

  return (
    <>
      <section className="welcome-banner">
        <div>
          <span className="eyebrow light">LECTURER WORKSPACE</span>
          <h2>Good day, {session.name || 'Lecturer'}</h2>
          <p>
            Review incoming student appointment requests, monitor confirmed sessions, and keep your office hours up to date.
          </p>
          <div className="welcome-banner-meta">
            {session.department && (
              <span className="welcome-pill"><Building2 size={14} /> {session.department}</span>
            )}
            <span className="welcome-pill"><Clock3 size={14} /> {pending.length} pending {pending.length === 1 ? 'request' : 'requests'}</span>
            <span className="welcome-pill"><CalendarClock size={14} /> {openSlotsCount} open upcoming {openSlotsCount === 1 ? 'slot' : 'slots'}</span>
          </div>
        </div>
        <div className="welcome-banner-actions">
          <NavLink to="/availability" className="primary">
            <CalendarClock size={16} /> Manage Availability
          </NavLink>
          <NavLink to="/appointments" className="secondary">
            <ClipboardList size={16} /> Review Requests
          </NavLink>
        </div>
      </section>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span>Total Requests</span>
            <span className="stat-icon"><CalendarDays size={18} /></span>
          </div>
          <strong>{mine.length}</strong>
          <small>All student bookings</small>
        </div>

        <div className="stat-card accent-amber">
          <div className="stat-top">
            <span>Pending Review</span>
            <span className="stat-icon"><Clock3 size={18} /></span>
          </div>
          <strong>{pending.length}</strong>
          <small>Awaiting your decision</small>
        </div>

        <div className="stat-card accent-green">
          <div className="stat-top">
            <span>Upcoming Approved</span>
            <span className="stat-icon"><CheckCircle2 size={18} /></span>
          </div>
          <strong>{approved.length}</strong>
          <small>Confirmed consultations</small>
        </div>

        <div className="stat-card accent-teal">
          <div className="stat-top">
            <span>Open Slots</span>
            <span className="stat-icon"><CalendarClock size={18} /></span>
          </div>
          <strong>{openSlotsCount}</strong>
          <small>{activeUpcomingSlots.length} active upcoming slots</small>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-stack">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Pending Requests</h3>
                <p>Student requests awaiting approval or feedback</p>
              </div>
              <NavLink to="/appointments" className="text-btn">
                Review all <ArrowRight size={14} />
              </NavLink>
            </div>

            {pending.length ? (
              <div className="mini-list">
                {pending.slice().reverse().slice(0, 4).map(a => {
                  const slot = data.slots.find(s => Number(s.id) === Number(a.slotId))
                  const student = data.users.find(u => Number(u.id) === Number(a.studentId))
                  return (
                    <div className="mini-item" key={a.id}>
                      <div className="mini-item-main">
                        <b>{a.organizerName || student?.name || `Student #${a.studentId}`} · {a.type || 'Individual'}</b>
                        <small>
                          {slot ? `${slot.date} · ${slot.start}–${slot.end}` : 'Slot unavailable'} · {a.reason}
                        </small>
                      </div>
                      <Status value={a.status} />
                    </div>
                  )
                })}
              </div>
            ) : (
              <EmptyState
                icon={CheckCircle2}
                title="No pending requests"
                description="All student appointment requests have been reviewed."
              />
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Upcoming &amp; Recent Appointments</h3>
                <p>Confirmed and historical student appointments</p>
              </div>
              <span className="tag">SCHEDULE</span>
            </div>
            <AppointmentTable
              appointments={mine.slice().reverse().slice(0, 5)}
              data={data}
              sessionRole="LECTURER"
            />
          </section>
        </div>

        <div className="dashboard-stack">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Availability Overview</h3>
                <p>Upcoming weekly schedule &amp; slot capacity</p>
              </div>
              <NavLink to="/availability" className="text-btn">
                Edit schedule <ArrowRight size={14} />
              </NavLink>
            </div>

            {scheduleByDate.length ? (
              <div className="mini-list">
                {scheduleByDate.slice(0, 5).map(day => (
                  <div className="mini-item" key={day.date}>
                    <div className="mini-item-main">
                      <b>
                        {new Date(`${day.date}T12:00:00`).toLocaleDateString('en-GB', {
                          weekday: 'short',
                          day: '2-digit',
                          month: 'short'
                        })}
                      </b>
                      <small>{day.total} {day.total === 1 ? 'slot' : 'slots'} configured</small>
                    </div>
                    <span className="tag teal">{day.booked}/{day.capacity} booked</span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={CalendarClock}
                title="No upcoming slots configured"
                description="Set your recurring weekly hours to start accepting student bookings."
                action={
                  <NavLink to="/availability" className="primary">
                    Set weekly schedule
                  </NavLink>
                }
              />
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Quick Actions</h3>
                <p>Common lecturer workflows</p>
              </div>
            </div>
            <div className="quick-links-list">
              <NavLink to="/availability" className="quick-link">
                <span className="quick-link-icon"><Plus size={17} /></span>
                <span>Configure weekly availability</span>
                <ArrowRight size={16} className="quick-link-arrow" />
              </NavLink>
              <NavLink to="/appointments" className="quick-link">
                <span className="quick-link-icon"><ClipboardList size={17} /></span>
                <span>Review student requests</span>
                <ArrowRight size={16} className="quick-link-arrow" />
              </NavLink>
              <NavLink to="/notifications" className="quick-link">
                <span className="quick-link-icon"><Bell size={17} /></span>
                <span>View notifications</span>
                <ArrowRight size={16} className="quick-link-arrow" />
              </NavLink>
            </div>
          </section>

          <NotificationsPreview notifications={myNotifications} />
        </div>
      </div>
    </>
  )
}

function AdminDashboard({ session, data }) {
  const students = data.users.filter(u => u.role === 'STUDENT')
  const lecturers = data.users.filter(u => u.role === 'LECTURER')
  const pendingCount = data.appointments.filter(a => a.status === 'PENDING').length
  const approvedCount = data.appointments.filter(a => a.status === 'APPROVED').length
  const myNotifications = data.notifications
    .filter(n => Number(n.userId) === Number(session.id))
    .slice()
    .reverse()

  return (
    <>
      <section className="welcome-banner">
        <div>
          <span className="eyebrow light">SYSTEM ADMINISTRATION</span>
          <h2>University Operations Overview</h2>
          <p>
            Monitor registered students and lecturers, department capacity, appointment activity, and system records.
          </p>
          <div className="welcome-banner-meta">
            <span className="welcome-pill"><Building2 size={14} /> {data.departments.length} departments</span>
            <span className="welcome-pill"><Users size={14} /> {data.users.length} total accounts</span>
            <span className="welcome-pill"><ShieldCheck size={14} /> {roleLabel[session.role]}</span>
          </div>
        </div>
        <div className="welcome-banner-actions">
          <NavLink to="/users" className="primary">
            <Users size={16} /> User Management
          </NavLink>
          <NavLink to="/appointments" className="secondary">
            <CalendarDays size={16} /> All Appointments
          </NavLink>
        </div>
      </section>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span>Total Students</span>
            <span className="stat-icon"><GraduationCap size={18} /></span>
          </div>
          <strong>{students.length}</strong>
          <small>Registered student accounts</small>
        </div>

        <div className="stat-card accent-teal">
          <div className="stat-top">
            <span>Total Lecturers</span>
            <span className="stat-icon"><UserCheck size={18} /></span>
          </div>
          <strong>{lecturers.length || data.lecturers.length}</strong>
          <small>Active academic faculty</small>
        </div>

        <div className="stat-card accent-navy">
          <div className="stat-top">
            <span>All Appointments</span>
            <span className="stat-icon"><CalendarDays size={18} /></span>
          </div>
          <strong>{data.appointments.length}</strong>
          <small>{approvedCount} approved across portal</small>
        </div>

        <div className="stat-card accent-amber">
          <div className="stat-top">
            <span>Pending Decisions</span>
            <span className="stat-icon"><Clock3 size={18} /></span>
          </div>
          <strong>{pendingCount}</strong>
          <small>Awaiting lecturer review</small>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-stack">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Recent System Appointments</h3>
                <p>Latest bookings across all departments</p>
              </div>
              <NavLink to="/appointments" className="text-btn">
                View all <ArrowRight size={14} />
              </NavLink>
            </div>
            <AppointmentTable
              appointments={data.appointments.slice().reverse().slice(0, 6)}
              data={data}
              sessionRole="ADMIN"
            />
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Departments &amp; Faculties</h3>
                <p>Academic distribution across registered departments</p>
              </div>
              <span className="tag">{data.departments.length} DEPTS</span>
            </div>

            {data.departments.length ? (
              <div className="dept-grid">
                {data.departments.map(dept => {
                  const deptLecturers = data.lecturers.filter(l => l.department === dept).length
                  const deptStudents = students.filter(s => s.department === dept).length
                  const deptSlots = data.slots.filter(slot => {
                    const lec = data.lecturers.find(l => Number(l.id) === Number(slot.lecturerId))
                    return lec?.department === dept && slot.active
                  }).length
                  return (
                    <div className="dept-card" key={dept}>
                      <b>{dept}</b>
                      <div className="dept-metrics">
                        <span>{deptLecturers} {deptLecturers === 1 ? 'lecturer' : 'lecturers'}</span>
                        <span>·</span>
                        <span>{deptStudents} {deptStudents === 1 ? 'student' : 'students'}</span>
                        <span>·</span>
                        <span>{deptSlots} active {deptSlots === 1 ? 'slot' : 'slots'}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="empty">No departments registered yet.</div>
            )}
          </section>
        </div>

        <div className="dashboard-stack">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>User Management</h3>
                <p>Recently registered accounts</p>
              </div>
              <NavLink to="/users" className="text-btn">
                Manage <ArrowRight size={14} />
              </NavLink>
            </div>

            <div className="mini-list">
              {data.users.slice(0, 4).map(u => (
                <div className="mini-item" key={u.id}>
                  <div className="mini-item-main">
                    <b>{u.name}</b>
                    <small>{u.email}{u.department ? ` · ${u.department}` : ''}</small>
                  </div>
                  <Status value={u.role} />
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Administration &amp; Audit</h3>
                <p>System governance shortcuts</p>
              </div>
            </div>
            <div className="quick-links-list">
              <NavLink to="/users" className="quick-link">
                <span className="quick-link-icon"><Users size={17} /></span>
                <span>Browse all users</span>
                <ArrowRight size={16} className="quick-link-arrow" />
              </NavLink>
              <NavLink to="/appointments" className="quick-link">
                <span className="quick-link-icon"><CalendarDays size={17} /></span>
                <span>Monitor all appointments</span>
                <ArrowRight size={16} className="quick-link-arrow" />
              </NavLink>
              <NavLink to="/audit" className="quick-link">
                <span className="quick-link-icon"><ClipboardList size={17} /></span>
                <span>Audit logs</span>
                <ArrowRight size={16} className="quick-link-arrow" />
              </NavLink>
            </div>
          </section>

          <NotificationsPreview notifications={myNotifications} />
        </div>
      </div>
    </>
  )
}
