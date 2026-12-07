
import React, { useEffect, useState } from 'react'
import { Routes, Route, Navigate, NavLink, useNavigate } from 'react-router-dom'
import {
  CalendarDays, LayoutDashboard, Users, Clock3, Bell, LogOut,
  Search, Check, X, Plus, GraduationCap, Settings, ClipboardList,
  ChevronDown, User, Eye, EyeOff
} from 'lucide-react'
import {
  getData, login, bookAppointment, updateAppointment,
  createWeeklyAvailability, updateSlot, markNotificationRead, updateProfile,
  registerAccount, forgotPassword, verifyEmail, resetPassword
} from './api'

const roleLabel = {
  STUDENT: 'Student',
  LECTURER: 'Lecturer',
  ADMIN: 'Administrator'
}

function App() {
  const [session, setSession] = useState(() =>
    JSON.parse(localStorage.getItem('lams_session') || 'null')
  )
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const navigate = useNavigate()

  const refresh = async () => {
    try {
      setData(await getData())
      setError('')
    } catch (e) {
      setError(e.message || 'Could not load data')
    }
  }

  useEffect(() => {
    if (session) refresh()
  }, [session])

  const signIn = async (email, password, role) => {
    const result = await login(email, password, role)
    const next = { ...result.user, token: result.token }

    localStorage.setItem('lams_session', JSON.stringify(next))
    if (result.token) localStorage.setItem('lams_token', result.token)

    setSession(next)
    navigate('/')
  }

  const signOut = () => {
    localStorage.removeItem('lams_session')
    localStorage.removeItem('lams_token')
    setSession(null)
    setData(null)
    setProfileMenuOpen(false)
    navigate('/login')
  }

  if (!session) {
    return (
      <Routes>
        <Route
          path="*"
          element={
            <Login
              onLogin={signIn}
              onRegister={registerAccount}
              onForgotPassword={forgotPassword}
              onVerifyEmail={verifyEmail}
              onResetPassword={resetPassword}
            />
          }
        />
      </Routes>
    )
  }

  if (!data) {
    return (
      <div className="loading">
        {error || 'Loading your workspace...'}
      </div>
    )
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <GraduationCap size={22} />
          </div>
          <div>
            <b>CampusConnect</b>
            <small>Appointment Portal</small>
          </div>
        </div>

        <div className="profile-mini">
          <div className="avatar">
            {session.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div>
            <b>{session.name}</b>
            <small>{roleLabel[session.role]}</small>
          </div>
        </div>

        <nav>
          <NavLink to="/">
            <LayoutDashboard size={18} /> Dashboard
          </NavLink>

          {session.role === 'STUDENT' && (
            <>
              <NavLink to="/lecturers">
                <Users size={18} /> Find lecturers
              </NavLink>
              <NavLink to="/appointments">
                <CalendarDays size={18} /> My appointments
              </NavLink>
            </>
          )}

          {session.role === 'LECTURER' && (
            <>
              <NavLink to="/availability">
                <Clock3 size={18} /> Availability
              </NavLink>
              <NavLink to="/appointments">
                <CalendarDays size={18} /> Requests
              </NavLink>
            </>
          )}

          {session.role === 'ADMIN' && (
            <>
              <NavLink to="/users">
                <Users size={18} /> User management
              </NavLink>
              <NavLink to="/appointments">
                <CalendarDays size={18} /> All appointments
              </NavLink>
              <NavLink to="/audit">
                <ClipboardList size={18} /> Audit logs
              </NavLink>
            </>
          )}

          <NavLink to="/notifications">
            <Bell size={18} /> Notifications
          </NavLink>

          <NavLink to="/profile">
            <Settings size={18} /> My profile
          </NavLink>
        </nav>

        <button className="logout" onClick={signOut}>
          <LogOut size={18} /> Sign out
        </button>

        <div className="sidebar-foot">
          Lecturer Appointment Management System
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="eyebrow">UNIVERSITY PORTAL</span>
            <h1>
              {session.role === 'STUDENT'
                ? 'Student workspace'
                : session.role === 'LECTURER'
                  ? 'Lecturer workspace'
                  : 'Administration'}
            </h1>
          </div>

          <div className="top-actions">
            <span className="today">
              {new Date().toLocaleDateString()}
            </span>

            <button
              className="icon-btn"
              onClick={() => navigate('/notifications')}
              aria-label="Notifications"
            >
              <Bell size={19} />
              <i />
            </button>

            <div className="profile-menu-wrapper">
              <button
                className="profile-trigger"
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                aria-expanded={profileMenuOpen}
                aria-label="Open profile menu"
              >
                <span className="avatar small">
                  {session.name?.[0]?.toUpperCase() || 'U'}
                </span>
                <ChevronDown size={15} />
              </button>

              {profileMenuOpen && (
                <div className="profile-dropdown">
                  <div className="dropdown-user">
                    <b>{session.name}</b>
                    <small>{session.email}</small>
                    <small>{roleLabel[session.role]}</small>
                  </div>

                  <button
                    onClick={() => {
                      navigate('/profile')
                      setProfileMenuOpen(false)
                    }}
                  >
                    <User size={16} /> My profile
                  </button>

                  <button
                    onClick={() => {
                      navigate('/profile')
                      setProfileMenuOpen(false)
                    }}
                  >
                    <Settings size={16} /> Account settings
                  </button>

                  <button className="dropdown-logout" onClick={signOut}>
                    <LogOut size={16} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {error && <div className="alert error">{error}</div>}

        <Routes>
          <Route
            path="/"
            element={<Dashboard session={session} data={data} />}
          />

          <Route
            path="/lecturers"
            element={
              <Lecturers
                data={data}
                session={session}
                onBook={async (...args) => {
                  await bookAppointment(...args)
                  await refresh()
                  alert('Appointment request submitted!')
                }}
              />
            }
          />

          <Route
            path="/appointments"
            element={
              <Appointments
                data={data}
                session={session}
                onUpdate={async (...args) => {
                  await updateAppointment(...args)
                  await refresh()
                }}
              />
            }
          />

          <Route
            path="/availability"
            element={
              <Availability
                data={data}
                session={session}
                onCreate={async availability => {
                  await createWeeklyAvailability({
                    ...availability,
                    lecturerId: session.id,
                    capacity: Number(availability.capacity),
                    slotMinutes: Number(availability.slotMinutes)
                  })
                  await refresh()
                }}
                onEdit={async (id, slot) => {
                  await updateSlot(id, {
                    ...slot,
                    lecturerId: session.id,
                    capacity: Number(slot.capacity)
                  })
                  await refresh()
                }}
              />
            }
          />

          <Route
            path="/notifications"
            element={
              <Notifications
                data={data}
                session={session}
                onRead={async id => {
                  await markNotificationRead(id)
                  await refresh()
                }}
              />
            }
          />

          <Route
            path="/profile"
            element={
              <Profile
                session={session}
                onSave={async name => {
                  await updateProfile(session.id, name)

                  const updated = { ...session, name }
                  setSession(updated)
                  localStorage.setItem('lams_session', JSON.stringify(updated))

                  await refresh()
                }}
              />
            }
          />

          <Route
            path="/users"
            element={
              session.role === 'ADMIN'
                ? <UsersPage data={data} />
                : <Navigate to="/" replace />
            }
          />

          <Route
            path="/audit"
            element={
              session.role === 'ADMIN'
                ? <AuditPage />
                : <Navigate to="/" replace />
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

function Login({ onLogin, onRegister, onForgotPassword, onVerifyEmail, onResetPassword }) {
  const [email, setEmail] = useState('student@lams.lk')
  const [password, setPassword] = useState('demo123')
  const [role, setRole] = useState('STUDENT')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [authView, setAuthView] = useState(() => {
    if (window.location.pathname.endsWith('/reset-password')) return 'reset'
    if (window.location.pathname.endsWith('/verify-email')) return 'verify'
    return 'login'
  })
  const [showPassword, setShowPassword] = useState(false)
  const [registration, setRegistration] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'STUDENT',
    department: '',
    studentNumber: '',
    studyYear: '1',
    phone: '',
    title: '',
    bio: ''
  })
  const [resetPasswordValue, setResetPasswordValue] = useState('')
  const [confirmResetPassword, setConfirmResetPassword] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    if (authView !== 'verify') return
    const token = new URLSearchParams(window.location.search).get('token')
    if (!token) {
      setError('This verification link is missing its token.')
      return
    }
    onVerifyEmail(token)
      .then(result => setNotice(result.message || 'Email verified. You can now sign in.'))
      .catch(err => setError(err.message || 'Could not verify this email address.'))
  }, [authView, onVerifyEmail])

  const submit = async e => {
    e.preventDefault()
    setError('')
    setNotice('')

    try {
      await onLogin(email, password, role)
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.')
    }
  }

  const submitRegistration = async e => {
    e.preventDefault()
    setError('')
    setNotice('')
    if (registration.password !== registration.confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    const account = { ...registration }
    delete account.confirmPassword
    if (account.role === 'LECTURER') {
      delete account.studentNumber
      delete account.studyYear
    } else {
      delete account.title
      delete account.bio
    }

    try {
      const result = await onRegister(account)
      setEmail(account.email)
      setRole(account.role)
      setPassword('')
      setRegistration({ ...registration, password: '', confirmPassword: '' })
      setAuthView('login')
      setNotice(result.message || 'Registration submitted. Check your email to verify your account.')
    } catch (err) {
      setError(err.message || 'Could not create your account.')
    }
  }

  const submitForgotPassword = async e => {
    e.preventDefault()
    setError('')
    setNotice('')
    try {
      const result = await onForgotPassword(email)
      setNotice(result.message || 'If that account exists, a password reset email has been sent.')
    } catch (err) {
      setError(err.message || 'Could not send the password reset email.')
    }
  }

  const submitPasswordReset = async e => {
    e.preventDefault()
    setError('')
    setNotice('')
    if (resetPasswordValue !== confirmResetPassword) {
      setError('The passwords do not match.')
      return
    }
    const token = new URLSearchParams(window.location.search).get('token')
    if (!token) {
      setError('This password reset link is missing its token.')
      return
    }
    try {
      const result = await onResetPassword(token, resetPasswordValue)
      setAuthView('login')
      setPassword('')
      setNotice(result.message || 'Password updated. You can now sign in.')
      navigate('/login', { replace: true })
    } catch (err) {
      setError(err.message || 'Could not reset your password.')
    }
  }

  const openView = view => {
    setError('')
    setNotice('')
    setAuthView(view)
  }

  return (
    <div className="login-page">
      <div className="login-art">
        <div className="art-logo">
          <GraduationCap size={28} />
        </div>

        <span className="eyebrow light">CAMPUSCONNECT</span>

        <h1>
          Make time for
          <br />
          what matters.
        </h1>

        <p>
          A simpler way for students and lecturers to connect,
          plan and meet.
        </p>

        <div className="art-card">
          <CalendarDays />
          <div>
            <b>Appointments, organised.</b>
            <small>Find a time that works for everyone.</small>
          </div>
        </div>
      </div>

      <section className="login-card">
        <span className="eyebrow">
          {authView === 'register' ? 'JOIN CAMPUSCONNECT' : 'WELCOME TO CAMPUSCONNECT'}
        </span>
        <h2>
          {authView === 'register' ? 'Create your account'
            : authView === 'forgot' ? 'Reset your password'
              : authView === 'reset' ? 'Choose a new password'
                : authView === 'verify' ? 'Verifying your email'
                  : 'Sign in to your account'}
        </h2>
        <p className="muted">
          {authView === 'register' ? 'Register as a student or lecturer to get started.'
            : authView === 'login' ? 'Use your university account details to access the portal.'
              : authView === 'verify' ? 'Please wait while we validate your verification link.'
                : 'We will guide you through securing your account.'}
        </p>

        {error && <div className="alert error">{error}</div>}
        {notice && <div className="alert info" role="status">{notice}</div>}

        {authView === 'login' && (
          <form className="auth-form" onSubmit={submit}>
            <label>
              Account role
              <select
                value={role}
                onChange={e => {
                  const selectedRole = e.target.value
                  setRole(selectedRole)
                  setEmail(
                    selectedRole === 'STUDENT' ? 'student@lams.lk'
                      : selectedRole === 'LECTURER' ? 'lecturer@lams.lk'
                        : 'admin@lams.lk'
                  )
                }}
              >
                <option value="STUDENT">Student</option>
                <option value="LECTURER">Lecturer</option>
                <option value="ADMIN">Administrator</option>
              </select>
            </label>
            <label>
              Email address
              <input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required />
            </label>
            <label>
              Password
              <div className="password-input">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <div className="forgot-row">
              <button type="button" className="text-btn" onClick={() => openView('forgot')}>
                Forgot password?
              </button>
            </div>
            <button className="primary full" type="submit">Sign in <span>→</span></button>
            <p className="auth-switcher">
              New to CampusConnect?{' '}
              <button type="button" className="text-btn" onClick={() => openView('register')}>Create an account</button>
            </p>
            <div className="demo-hint">Local demo accounts use password: <b>demo123</b></div>
          </form>
        )}

        {authView === 'register' && (
          <form className="auth-form" onSubmit={submitRegistration}>
            <label>
              Register as
              <select
                value={registration.role}
                onChange={e => setRegistration({ ...registration, role: e.target.value })}
              >
                <option value="STUDENT">Student</option>
                <option value="LECTURER">Lecturer</option>
              </select>
            </label>
            <label>
              Full name
              <input value={registration.name} onChange={e => setRegistration({ ...registration, name: e.target.value })} maxLength="100" required />
            </label>
            <label>
              University email
              <input type="email" autoComplete="email" value={registration.email} onChange={e => setRegistration({ ...registration, email: e.target.value })} maxLength="150" required />
            </label>
            <label>
              Department
              <input value={registration.department} onChange={e => setRegistration({ ...registration, department: e.target.value })} maxLength="100" required />
            </label>
            {registration.role === 'STUDENT' ? (
              <>
                <label>
                  Student number
                  <input value={registration.studentNumber} onChange={e => setRegistration({ ...registration, studentNumber: e.target.value })} maxLength="30" required />
                </label>
                <label>
                  Study year
                  <select value={registration.studyYear} onChange={e => setRegistration({ ...registration, studyYear: e.target.value })}>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(year => <option key={year} value={year}>{year}</option>)}
                  </select>
                </label>
              </>
            ) : (
              <>
                <label>
                  Academic title
                  <input value={registration.title} onChange={e => setRegistration({ ...registration, title: e.target.value })} maxLength="100" required />
                </label>
                <label>
                  Profile / research interests
                  <input value={registration.bio} onChange={e => setRegistration({ ...registration, bio: e.target.value })} maxLength="500" />
                </label>
              </>
            )}
            <label>
              Phone (optional)
              <input type="tel" value={registration.phone} onChange={e => setRegistration({ ...registration, phone: e.target.value })} maxLength="20" />
            </label>
            <label>
              Password
              <div className="password-input">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={registration.password}
                  onChange={e => setRegistration({ ...registration, password: e.target.value })}
                  minLength="8"
                  maxLength="72"
                  pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,72}"
                  title="Use 8-72 characters with at least one letter and one number."
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <label>
              Confirm password
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={registration.confirmPassword}
                onChange={e => setRegistration({ ...registration, confirmPassword: e.target.value })}
                required
              />
            </label>
            <button className="primary full" type="submit">Create account</button>
            <p className="auth-switcher">
              Already registered?{' '}
              <button type="button" className="text-btn" onClick={() => openView('login')}>Sign in</button>
            </p>
          </form>
        )}

        {authView === 'forgot' && (
          <form className="auth-form" onSubmit={submitForgotPassword}>
            <label>
              Account email
              <input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required />
            </label>
            <button className="primary full" type="submit">Send password reset email</button>
            <button type="button" className="text-btn" onClick={() => openView('login')}>Back to sign in</button>
          </form>
        )}

        {authView === 'reset' && (
          <form className="auth-form" onSubmit={submitPasswordReset}>
            <label>
              New password
              <div className="password-input">
                <input type={showPassword ? 'text' : 'password'} value={resetPasswordValue} onChange={e => setResetPasswordValue(e.target.value)} minLength="8" maxLength="72" pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,72}" required />
                <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <label>
              Confirm password
              <input type={showPassword ? 'text' : 'password'} value={confirmResetPassword} onChange={e => setConfirmResetPassword(e.target.value)} required />
            </label>
            <button className="primary full" type="submit">Update password</button>
          </form>
        )}

        {authView === 'verify' && (
          <button type="button" className="primary full" onClick={() => navigate('/login', { replace: true })}>
            Continue to sign in
          </button>
        )}
      </section>
    </div>
  )
}

function PageIntro({ eyebrow, title, description, action }) {
  return (
    <div className="page-intro">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action}
    </div>
  )
}

function Dashboard({ session, data }) {
  const mine = data.appointments.filter(a =>
    session.role === 'ADMIN' ||
    (session.role === 'STUDENT'
      ? a.studentId === session.id
      : data.slots.some(
          s => s.id === a.slotId && s.lecturerId === session.id
        ))
  )

  const pending = mine.filter(a => a.status === 'PENDING').length
  const upcoming = mine.filter(a =>
    ['PENDING', 'APPROVED'].includes(a.status)
  ).length

  const cards =
    session.role === 'STUDENT'
      ? [
          ['My appointments', mine.length, 'Total requests', CalendarDays],
          ['Awaiting response', pending, 'Pending requests', Clock3],
          ['Upcoming', upcoming, 'Active appointments', Check]
        ]
      : session.role === 'LECTURER'
        ? [
            ['Requests', mine.length, 'Total received', CalendarDays],
            ['Pending review', pending, 'Need your attention', Clock3],
            ['Upcoming', upcoming, 'Active appointments', Check]
          ]
        : [
            ['Users', data.users.length, 'Registered accounts', Users],
            ['Appointments', data.appointments.length, 'All requests', CalendarDays],
            ['Pending', pending, 'Awaiting decisions', Clock3]
          ]

  return (
    <>
      <PageIntro
        eyebrow="OVERVIEW"
        title={`Good day, ${session.name?.split(' ')[0] || 'User'}`}
        description="Here is a summary of your appointment activity."
      />

      <div className="stats-grid">
        {cards.map(([title, value, sub, Icon]) => (
          <div className="stat-card" key={title}>
            <div className="stat-top">
              <span>{title}</span>
              <Icon size={19} />
            </div>
            <strong>{value}</strong>
            <small>{sub}</small>
          </div>
        ))}
      </div>

      <div className="content-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Recent appointments</h3>
              <p>Your latest appointment activity</p>
            </div>
            <span className="tag">LATEST</span>
          </div>

          <AppointmentTable
            appointments={mine.slice().reverse().slice(0, 5)}
            data={data}
          />
        </section>

        <section className="panel quick-panel">
          <h3>Quick actions</h3>
          <p>Go directly to a common task.</p>

          {session.role === 'STUDENT' ? (
            <>
              <NavLink to="/lecturers" className="quick-link">
                <Search /> Find a lecturer <span>→</span>
              </NavLink>
              <NavLink to="/appointments" className="quick-link">
                <CalendarDays /> View my bookings <span>→</span>
              </NavLink>
            </>
          ) : session.role === 'LECTURER' ? (
            <>
              <NavLink to="/availability" className="quick-link">
                <Plus /> Add availability <span>→</span>
              </NavLink>
              <NavLink to="/appointments" className="quick-link">
                <ClipboardList /> Review requests <span>→</span>
              </NavLink>
            </>
          ) : (
            <>
              <NavLink to="/users" className="quick-link">
                <Users /> Manage users <span>→</span>
              </NavLink>
              <NavLink to="/appointments" className="quick-link">
                <CalendarDays /> View appointments <span>→</span>
              </NavLink>
            </>
          )}
        </section>
      </div>
    </>
  )
}

function Lecturers({ data, session, onBook }) {
  const [query, setQuery] = useState('')
  const [department, setDepartment] = useState('All')
  const [selected, setSelected] = useState(null)
  const [slot, setSlot] = useState('')
  const [reason, setReason] = useState('')
  const [type, setType] = useState('Individual')

  const list = data.lecturers.filter(l =>
    (
      l.name.toLowerCase().includes(query.toLowerCase()) ||
      l.department.toLowerCase().includes(query.toLowerCase())
    ) &&
    (department === 'All' || l.department === department)
  )

  const slots = data.slots.filter(s =>
    s.lecturerId === selected?.id &&
    s.active &&
    s.booked < s.capacity
  )

  return (
    <>
      <PageIntro
        eyebrow="DISCOVER"
        title="Find your lecturer"
        description="Browse lecturer profiles and choose an available appointment time."
      />

      <div className="filters">
        <div className="searchbox">
          <Search size={18} />
          <input
            placeholder="Search name or department..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>

        <select
          value={department}
          onChange={e => setDepartment(e.target.value)}
        >
          <option>All</option>
          {data.departments.map(d => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </div>

      <div className="lecturer-grid">
        {list.map(l => (
          <article className="lecturer-card" key={l.id}>
            <div className="lecturer-avatar">
              {l.name.split(' ').filter(Boolean).slice(-1)[0]?.[0]}
            </div>
            <span className="tag">{l.department}</span>
            <h3>{l.name}</h3>
            <p className="muted">{l.title}</p>
            <p>{l.bio}</p>
            <small>{l.email}</small>

            <button
              className="primary full"
              onClick={() => {
                setSelected(l)
                setSlot('')
                setReason('')
              }}
            >
              View available times <span>→</span>
            </button>
          </article>
        ))}
      </div>

      {!list.length && (
        <div className="panel empty">
          No lecturers found. Try another search.
        </div>
      )}

      {selected && (
        <div
          className="modal-backdrop"
          onClick={() => setSelected(null)}
        >
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button
              className="close"
              onClick={() => setSelected(null)}
              aria-label="Close"
            >
              <X />
            </button>

            <span className="eyebrow">BOOK AN APPOINTMENT</span>
            <h2>{selected.name}</h2>
            <p className="muted">
              {selected.department} · {selected.title}
            </p>

            <label>
              Available time slot
              <select
                value={slot}
                onChange={e => setSlot(e.target.value)}
              >
                <option value="">Choose a slot</option>
                {slots.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.date} · {s.start}–{s.end} · {s.mode} · {s.capacity - s.booked} spaces
                  </option>
                ))}
              </select>
            </label>

            {!slots.length && (
              <p className="muted">
                No available time slots for this lecturer.
              </p>
            )}

            <label>
              Appointment type
              <select
                value={type}
                onChange={e => setType(e.target.value)}
              >
                <option>Individual</option>
                <option>Group</option>
              </select>
            </label>

            <label>
              Reason for meeting
              <textarea
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="Briefly explain what you would like to discuss."
              />
            </label>

            <button
              className="primary full"
              disabled={!slot || !reason.trim()}
              onClick={async () => {
                await onBook(Number(slot), session.id, type, reason)
                setSelected(null)
              }}
            >
              Submit appointment request
            </button>
          </div>
        </div>
      )}
    </>
  )
}

function AppointmentTable({ appointments, data }) {
  if (!appointments.length) {
    return <div className="empty">No appointments to display yet.</div>
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Appointment</th>
            <th>Date & time</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {appointments.map(a => {
            const s = data.slots.find(x => x.id === a.slotId)

            return (
              <tr key={a.id}>
                <td>
                  <b>#{a.id}</b>
                  <small>{a.type} · {a.reason}</small>
                </td>
                <td>
                  {s ? `${s.date} · ${s.start}` : 'Slot unavailable'}
                </td>
                <td><Status value={a.status} /></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Status({ value }) {
  return (
    <span className={`status ${(value || 'unknown').toLowerCase()}`}>
      {value || 'UNKNOWN'}
    </span>
  )
}

function Appointments({ data, session, onUpdate }) {
  const [note, setNote] = useState({})
  const [updatingId, setUpdatingId] = useState(null)
  const [cancellationTarget, setCancellationTarget] = useState(null)
  const [cancellationReason, setCancellationReason] = useState('')
  const [updateError, setUpdateError] = useState('')

  const list = data.appointments.filter(a =>
    session.role === 'ADMIN' ||
    (
      session.role === 'STUDENT'
        ? a.studentId === session.id
        : data.slots.some(
            s => s.id === a.slotId && s.lecturerId === session.id
          )
    )
  )

  const handleUpdate = async (appointmentId, status, reason = '') => {
    if (updatingId !== null) return

    try {
      setUpdatingId(appointmentId)
      setUpdateError('')
      await onUpdate(
        appointmentId,
        status,
        note[appointmentId] || '',
        reason
      )
      if (status === 'CANCELLED') {
        setCancellationTarget(null)
        setCancellationReason('')
      }
    } catch (error) {
      setUpdateError(error.message || 'Could not update appointment.')
    } finally {
      setUpdatingId(null)
    }
  }

  const sortedList = list.slice().reverse()

  return (
    <>
      <PageIntro
        eyebrow="APPOINTMENT MANAGEMENT"
        title={
          session.role === 'STUDENT'
            ? 'My appointments'
            : session.role === 'LECTURER'
              ? 'Appointment requests'
              : 'All appointments'
        }
        description="View appointment details, manage requests and track their status."
      />

      {updateError && !cancellationTarget && (
        <div className="alert error" role="alert">{updateError}</div>
      )}

      {!sortedList.length ? (
        <section className="panel empty">
          No appointments found.
        </section>
      ) : (
        <div className="appointment-list">
          {sortedList.map(a => {
            const slot = data.slots.find(s => s.id === a.slotId)
            const student = data.users.find(u => u.id === a.studentId)

            return (
              <section className="panel request-card" key={a.id}>
                <div className="request-card-header">
                  <div>
                    <span className="eyebrow">APPOINTMENT REQUEST</span>
                    <h3>Appointment #{a.id}</h3>
                  </div>
                  <Status value={a.status} />
                </div>

                <div className="request-details">
                  {session.role !== 'STUDENT' && (
                    <div>
                      <small>Student</small>
                      <b>{student?.name || `Student #${a.studentId}`}</b>
                    </div>
                  )}

                  <div>
                    <small>Appointment type</small>
                    <b>{a.type || 'Individual'}</b>
                  </div>

                  <div>
                    <small>Date</small>
                    <b>{slot?.date || 'Not available'}</b>
                  </div>

                  <div>
                    <small>Time</small>
                    <b>
                      {slot ? `${slot.start} – ${slot.end}` : 'Not available'}
                    </b>
                  </div>

                  <div>
                    <small>Meeting mode</small>
                    <b>{slot?.mode || 'Not available'}</b>
                  </div>

                  <div>
                    <small>Location</small>
                    <b>{slot?.location || 'Not specified'}</b>
                  </div>
                </div>

                <div className="request-reason">
                  <small>Reason for appointment</small>
                  <p>{a.reason || 'No reason provided.'}</p>
                </div>

                {a.requestedAt && (
                  <p className="request-date">
                    Requested: {a.requestedAt}
                  </p>
                )}

                {a.lecturerNote && (
                  <div className="lecturer-note">
                    <b>Lecturer note</b>
                    <p>{a.lecturerNote}</p>
                  </div>
                )}

                {a.cancellationReason && (
                  <div className="cancellation-reason">
                    <b>Cancellation reason</b>
                    <p>{a.cancellationReason}</p>
                  </div>
                )}

                {session.role === 'LECTURER' &&
                  a.status === 'PENDING' && (
                    <div className="request-action-area">
                      <label>
                        Optional note to student
                        <input
                          placeholder="Add a note (optional)"
                          value={note[a.id] || ''}
                          onChange={e =>
                            setNote({
                              ...note,
                              [a.id]: e.target.value
                            })
                          }
                        />
                      </label>

                      <div className="request-actions">
                        <button
                          className="primary"
                          disabled={updatingId !== null}
                          onClick={() => handleUpdate(a.id, 'APPROVED')}
                        >
                          <Check size={16} /> Approve
                        </button>

                        <button
                          className="danger"
                          disabled={updatingId !== null}
                          onClick={() => handleUpdate(a.id, 'REJECTED')}
                        >
                          <X size={16} /> Reject
                        </button>
                      </div>
                    </div>
                  )}

                {session.role === 'STUDENT' &&
                  ['PENDING', 'APPROVED'].includes(a.status) && (
                    <div className="request-actions cancel-action">
                      <button
                        className="danger"
                        disabled={updatingId !== null}
                        onClick={() => {
                          setUpdateError('')
                          setCancellationReason('')
                          setCancellationTarget({ appointment: a, slot })
                        }}
                      >
                        Cancel appointment
                      </button>
                    </div>
                  )}
              </section>
            )
          })}
        </div>
      )}

      {cancellationTarget && (
        <div
          className="modal-backdrop cancellation-backdrop"
          onClick={event => {
            if (event.target === event.currentTarget && updatingId === null) {
              setCancellationTarget(null)
              setUpdateError('')
            }
          }}
        >
          <section
            className="modal cancellation-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-appointment-title"
            onClick={event => event.stopPropagation()}
          >
            <button
              type="button"
              className="close"
              onClick={() => {
                if (updatingId === null) {
                  setCancellationTarget(null)
                  setUpdateError('')
                }
              }}
              aria-label="Close cancellation dialog"
              disabled={updatingId !== null}
            >
              <X />
            </button>

            <div className="cancel-dialog-icon"><CalendarDays size={23} /></div>
            <span className="eyebrow">APPOINTMENT CHANGE</span>
            <h2 id="cancel-appointment-title">Cancel this appointment?</h2>
            <p className="muted">
              {cancellationTarget.slot
                ? `${cancellationTarget.slot.date} · ${cancellationTarget.slot.start}–${cancellationTarget.slot.end}`
                : `Appointment #${cancellationTarget.appointment.id}`}
            </p>
            <p className="cancel-dialog-copy">
              Please tell your lecturer why you need to cancel. This reason will be included in their notification.
            </p>

            {updateError && <div className="alert error" role="alert">{updateError}</div>}

            <form
              className="cancel-form"
              onSubmit={event => {
                event.preventDefault()
                const reason = cancellationReason.trim()
                if (!reason) return
                handleUpdate(cancellationTarget.appointment.id, 'CANCELLED', reason)
              }}
            >
              <label htmlFor="cancellation-reason">Reason for cancellation</label>
              <textarea
                id="cancellation-reason"
                value={cancellationReason}
                onChange={event => setCancellationReason(event.target.value)}
                placeholder="Briefly explain why you need to cancel..."
                maxLength={500}
                required
                autoFocus
              />
              <small>{cancellationReason.length}/500 characters</small>
              <div className="cancel-dialog-actions">
                <button
                  type="button"
                  className="secondary"
                  disabled={updatingId !== null}
                  onClick={() => {
                    setCancellationTarget(null)
                    setUpdateError('')
                  }}
                >
                  Keep appointment
                </button>
                <button
                  type="submit"
                  className="danger"
                  disabled={updatingId !== null || !cancellationReason.trim()}
                >
                  {updatingId !== null ? 'Cancelling...' : 'Confirm cancellation'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  )
}

function localDateString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function nextMondayDate() {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  const daysUntilMonday = (8 - date.getDay()) % 7
  date.setDate(date.getDate() + daysUntilMonday)
  return localDateString(date)
}

const weekdays = [
  ['MONDAY', 'Mon'],
  ['TUESDAY', 'Tue'],
  ['WEDNESDAY', 'Wed'],
  ['THURSDAY', 'Thu'],
  ['FRIDAY', 'Fri'],
  ['SATURDAY', 'Sat'],
  ['SUNDAY', 'Sun']
]

function Availability({ data, session, onCreate, onEdit }) {
  const [form, setForm] = useState({
    weekStart: nextMondayDate(),
    days: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'],
    start: '09:00',
    end: '12:00',
    slotMinutes: 20,
    mode: 'Physical',
    location: 'Room B204',
    capacity: 1
  })
  const [editingSlot, setEditingSlot] = useState(null)
  const [editForm, setEditForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)

  const mine = data.slots
    .filter(s => s.lecturerId === session.id)
    .slice()
    .sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`))

  const change = e => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const toggleDay = day => {
    setForm(current => ({
      ...current,
      days: current.days.includes(day)
        ? current.days.filter(selectedDay => selectedDay !== day)
        : [...current.days, day]
    }))
  }

  const submit = async e => {
    e.preventDefault()
    if (!form.days.length) {
      alert('Choose at least one day for your weekly availability.')
      return
    }
    if (form.end <= form.start) {
      alert('End time must be later than start time.')
      return
    }

    try {
      setSaving(true)
      await onCreate({
        ...form,
        capacity: Number(form.capacity)
      })
      alert('Weekly availability published successfully.')
    } catch (error) {
      alert(error.message || 'Could not publish weekly availability.')
    } finally {
      setSaving(false)
    }
  }

  const startEditing = slot => {
    setEditingSlot(slot)
    setEditForm({
      date: slot.date,
      start: slot.start,
      end: slot.end,
      mode: slot.mode,
      location: slot.location,
      capacity: slot.capacity
    })
  }

  const submitEdit = async e => {
    e.preventDefault()
    if (editForm.end <= editForm.start) {
      alert('End time must be later than start time.')
      return
    }
    try {
      setSavingEdit(true)
      await onEdit(editingSlot.id, editForm)
      setEditingSlot(null)
      setEditForm(null)
      alert('Availability updated successfully.')
    } catch (error) {
      alert(error.message || 'Could not update availability.')
    } finally {
      setSavingEdit(false)
    }
  }

  return (
    <>
      <PageIntro
        eyebrow="SCHEDULE"
        title="Weekly availability"
        description="Publish a full week of appointment times at once, then edit individual unbooked slots when needed."
      />

      <div className="content-grid">
        <section className="panel">
          <h3>Publish weekly time slots</h3>
          <p className="muted weekly-help">
            Pick a 7-day window and the weekdays you are available. The time range is split into equal appointment slots.
          </p>

          <form className="form-grid" onSubmit={submit}>
            <label>
              Week starting
              <input
                type="date"
                name="weekStart"
                value={form.weekStart}
                onChange={change}
                min={localDateString(new Date())}
                required
              />
            </label>

            <fieldset className="weekday-field wide">
              <legend>Days available</legend>
              <div className="weekday-options">
                {weekdays.map(([day, label]) => (
                  <label key={day} className="weekday-option">
                    <input
                      type="checkbox"
                      checked={form.days.includes(day)}
                      onChange={() => toggleDay(day)}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>

            <label>
              Available from
              <input
                type="time"
                name="start"
                value={form.start}
                onChange={change}
                required
              />
            </label>

            <label>
              Available until
              <input
                type="time"
                name="end"
                value={form.end}
                onChange={change}
                required
              />
            </label>

            <label>
              Appointment length
              <select name="slotMinutes" value={form.slotMinutes} onChange={change}>
                {[10, 15, 20, 30, 45, 60].map(minutes => (
                  <option value={minutes} key={minutes}>{minutes} minutes</option>
                ))}
              </select>
            </label>

            <label>
              Meeting mode
              <select name="mode" value={form.mode} onChange={change}>
                <option>Physical</option>
                <option>Online</option>
              </select>
            </label>

            <label className="wide">
              Location / meeting instructions
              <input
                name="location"
                value={form.location}
                onChange={change}
                required
              />
            </label>

            <label>
              Capacity
              <input
                type="number"
                min="1"
                max="20"
                name="capacity"
                value={form.capacity}
                onChange={change}
                required
              />
            </label>

            <button className="primary wide" disabled={saving || !form.days.length}>
              {saving ? 'Publishing...' : 'Publish this week'}
            </button>
          </form>
        </section>

        <section className="panel">
          <h3>Your appointment slots</h3>

          {mine.length ? (
            mine.map(slot => (
              <div className="slot-item-wrap" key={slot.id}>
                <div className="slot-item">
                  <div className="slot-date">
                    {new Date(`${slot.date}T00:00:00`).toLocaleDateString(
                      'en',
                      { month: 'short', day: 'numeric' }
                    )}
                  </div>
                  <div className="slot-summary">
                    <b>{slot.start} – {slot.end}</b>
                    <small>{slot.mode} · {slot.location}</small>
                  </div>
                  <span className="tag">{slot.booked}/{slot.capacity} booked</span>
                  <button
                    type="button"
                    className="secondary small-button"
                    onClick={() => startEditing(slot)}
                    disabled={slot.booked > 0}
                    title={slot.booked > 0 ? 'Slots with bookings cannot be edited.' : 'Edit this slot'}
                  >
                    Edit
                  </button>
                </div>
                {editingSlot?.id === slot.id && editForm && (
                  <form className="slot-edit-form" onSubmit={submitEdit}>
                    <label>
                      Date
                      <input type="date" min={localDateString(new Date())} value={editForm.date} onChange={e => setEditForm({ ...editForm, date: e.target.value })} required />
                    </label>
                    <label>
                      Start
                      <input type="time" value={editForm.start} onChange={e => setEditForm({ ...editForm, start: e.target.value })} required />
                    </label>
                    <label>
                      End
                      <input type="time" value={editForm.end} onChange={e => setEditForm({ ...editForm, end: e.target.value })} required />
                    </label>
                    <label>
                      Meeting mode
                      <select value={editForm.mode} onChange={e => setEditForm({ ...editForm, mode: e.target.value })}>
                        <option>Physical</option>
                        <option>Online</option>
                      </select>
                    </label>
                    <label className="wide">
                      Location / meeting instructions
                      <input value={editForm.location} onChange={e => setEditForm({ ...editForm, location: e.target.value })} maxLength="250" required />
                    </label>
                    <label>
                      Capacity
                      <input type="number" min="1" max="20" value={editForm.capacity} onChange={e => setEditForm({ ...editForm, capacity: e.target.value })} required />
                    </label>
                    <div className="slot-edit-actions wide">
                      <button type="button" className="secondary" onClick={() => { setEditingSlot(null); setEditForm(null) }}>Cancel</button>
                      <button className="primary" disabled={savingEdit}>{savingEdit ? 'Saving...' : 'Save slot'}</button>
                    </div>
                  </form>
                )}
              </div>
            ))
          ) : (
            <div className="empty">You have not created any slots yet.</div>
          )}
        </section>
      </div>
    </>
  )
}

function Notifications({ data, session, onRead }) {
  const items = data.notifications
    .filter(n => n.userId === session.id)
    .slice()
    .reverse()

  return (
    <>
      <PageIntro
        eyebrow="UPDATES"
        title="Notifications"
        description="Stay informed about appointment activity."
      />

      <section className="panel">
        {items.length ? (
          items.map(n => (
            <div
              className={`notification ${n.read ? '' : 'unread'}`}
              key={n.id}
            >
              <div className="notification-dot" />

              <div>
                <p>{n.message}</p>
                <small>{n.read ? 'Read' : 'Unread'}</small>
              </div>

              {!n.read && (
                <button
                  className="text-btn"
                  onClick={() => onRead(n.id)}
                >
                  Mark as read
                </button>
              )}
            </div>
          ))
        ) : (
          <div className="empty">You have no notifications.</div>
        )}
      </section>
    </>
  )
}

function Profile({ session, onSave }) {
  const [name, setName] = useState(session.name || '')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  return (
    <>
      <PageIntro
        eyebrow="ACCOUNT"
        title="My profile"
        description="View and update your basic profile information."
      />

      <section className="panel profile-form">
        <div className="avatar large">
          {name[0]?.toUpperCase() || 'U'}
        </div>

        <label>
          Full name
          <input
            value={name}
            onChange={e => {
              setName(e.target.value)
              setSaved(false)
            }}
          />
        </label>

        <label>
          Email address
          <input value={session.email || ''} disabled />
        </label>

        <label>
          Role
          <input value={roleLabel[session.role]} disabled />
        </label>

        <button
          className="primary"
          disabled={saving || !name.trim()}
          onClick={async () => {
            try {
              setSaving(true)
              await onSave(name.trim())
              setSaved(true)
            } catch (error) {
              alert(error.message || 'Could not update profile.')
            } finally {
              setSaving(false)
            }
          }}
        >
          {saving ? 'Saving...' : 'Save changes'}
        </button>

        {saved && (
          <span className="success-text">Profile updated.</span>
        )}
      </section>
    </>
  )
}

function UsersPage({ data }) {
  return (
    <>
      <PageIntro
        eyebrow="ADMINISTRATION"
        title="User management"
        description="Overview of registered system accounts."
      />

      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>Registered users</h3>
            <p>{data.users.length} accounts in the system</p>
          </div>
          <span className="tag">USERS</span>
        </div>

        {data.users.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Department</th>
                </tr>
              </thead>

              <tbody>
                {data.users.map(u => (
                  <tr key={u.id}>
                    <td><b>{u.name}</b></td>
                    <td>{u.email}</td>
                    <td><Status value={u.role} /></td>
                    <td>{u.department || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty">No users found.</div>
        )}

        <p className="muted small-note">
          This page currently displays registered users. Creating,
          editing, disabling or deleting accounts requires the
          corresponding backend endpoints.
        </p>
      </section>
    </>
  )
}

function AuditPage() {
  return (
    <>
      <PageIntro
        eyebrow="SECURITY"
        title="Audit logs"
        description="Administrative activity records."
      />

      <section className="panel">
        <div className="empty">
          Audit log records are not available yet.
          The backend audit-log API must be connected before
          system activity can be displayed here.
        </div>
      </section>
    </>
  )
}

export default App
