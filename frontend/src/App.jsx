import toast, { Toaster } from "react-hot-toast";
import React, { useEffect, useState } from 'react'
import { Routes, Route, Navigate, NavLink, useNavigate } from 'react-router-dom'
import {
  CalendarDays, LayoutDashboard, Users, Clock3, Bell, LogOut,
  Search, Check, X, Plus, GraduationCap, Settings, ClipboardList,
  ChevronDown, User, Eye, EyeOff, CalendarCheck2, CalendarClock,
  BellRing, UsersRound, ArrowRight, ArrowUpRight, CheckCircle2, Menu
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  getData, login, bookAppointment, updateAppointment,
  markNotificationRead, updateProfile,
  getRecurringSchedule, saveWeeklyAvailability, saveDateOverride, removeDateOverride, updateSlot,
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
    navigate('/')
  }

  if (!session) {
    return (
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="*" element={
          <Login
            onLogin={signIn}
            onRegister={registerAccount}
            onForgotPassword={forgotPassword}
            onVerifyEmail={verifyEmail}
            onResetPassword={resetPassword}
          />
        } />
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
    <>
      <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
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
              {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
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
                  toast.success('Appointment request submitted!')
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
                onSaveWeekly={weekly => saveWeeklyAvailability(session.id, weekly)}
                onSaveException={(date, override) => saveDateOverride(session.id, date, override)}
                onRemoveException={date => removeDateOverride(session.id, date)}
                onSaveSlot={async (id, slot) => {
                  await updateSlot(id, slot)
                  await refresh()
                }}
                onRefresh={refresh}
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
    </>
  )
}

function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)

  return (
    <div className="landing-page">
      <header className="landing-header">
        <div className="landing-nav-wrap">
          <a className="landing-brand" href="#home" onClick={closeMenu} aria-label="LAMS home">
            <span className="landing-brand-icon"><GraduationCap size={23} /></span>
            <span><b>LAMS</b><small>Academic appointments</small></span>
          </a>
          <button
            className="landing-menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Menu size={22} />
          </button>
          <nav className={`landing-nav${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
            <a href="#home" onClick={closeMenu}>Home</a>
            <a href="#about" onClick={closeMenu}>About</a>
            <a href="#features" onClick={closeMenu}>Features</a>
            <a href="#contact" onClick={closeMenu}>Contact</a>
            <div className="landing-nav-actions">
              <Link className="landing-signin" to="/login" onClick={closeMenu}>Sign In</Link>
              <Link className="landing-register" to="/register" onClick={closeMenu}>Register</Link>
            </div>
          </nav>
        </div>
      </header>

      <main>
        <section className="landing-hero" id="home">
          <div className="landing-hero-inner">
            <div className="landing-hero-copy">
              <span className="landing-eyebrow"><span /> A better campus connection</span>
              <h1>Smarter Academic Appointments, Made Simple.</h1>
              <p>
                LAMS brings students and lecturers together with a clear,
                convenient way to request, schedule, and manage academic meetings.
              </p>
              <div className="landing-hero-actions">
                <Link className="landing-button landing-button-primary" to="/register">
                  Get Started <ArrowRight size={17} />
                </Link>
                <Link className="landing-button landing-button-secondary" to="/login">
                  Sign In
                </Link>
              </div>
              <div className="landing-trust-note">
                <CheckCircle2 size={16} />
                <span>Designed for the way university life works</span>
              </div>
            </div>

            <div className="landing-hero-art" aria-label="A simple academic appointment workflow">
              <div className="landing-art-orbit landing-art-orbit-one" />
              <div className="landing-art-orbit landing-art-orbit-two" />
              <div className="landing-art-card">
                <div className="landing-art-card-top">
                  <span className="landing-art-calendar"><CalendarDays size={21} /></span>
                  <span className="landing-art-badge">MADE FOR CAMPUS</span>
                </div>
                <h2>Time well spent.</h2>
                <p>Keep academic conversations moving forward.</p>
                <div className="landing-art-steps">
                  <div><span className="landing-step-icon"><UsersRound size={17} /></span><span><b>Find the right connection</b><small>Students and lecturers</small></span><CheckCircle2 size={17} /></div>
                  <div><span className="landing-step-icon"><CalendarCheck2 size={17} /></span><span><b>Agree on a time</b><small>Availability that works</small></span><CheckCircle2 size={17} /></div>
                  <div><span className="landing-step-icon"><BellRing size={17} /></span><span><b>Stay in the loop</b><small>Updates when it matters</small></span><CheckCircle2 size={17} /></div>
                </div>
              </div>
              <div className="landing-art-float landing-art-float-top"><CalendarClock size={19} /><span>Flexible scheduling</span></div>
              <div className="landing-art-float landing-art-float-bottom"><span className="landing-live-dot" /> Clear communication</div>
            </div>
          </div>
          <div className="landing-hero-wave" />
        </section>

        <section className="landing-section landing-about" id="about">
          <div className="landing-section-heading">
            <span className="landing-eyebrow">ABOUT LAMS</span>
            <h2>Make every academic connection easier.</h2>
            <p>
              Coordinating time shouldn’t get in the way of learning. LAMS
              helps your campus handle appointment requests and scheduling in
              one straightforward place.
            </p>
          </div>
          <div className="landing-about-note">
            <span className="landing-about-icon"><GraduationCap size={24} /></span>
            <div>
              <b>More time for meaningful conversations</b>
              <p>A purpose-built appointment experience for students, lecturers, and university teams.</p>
            </div>
            <ArrowUpRight size={20} />
          </div>
        </section>

        <section className="landing-section landing-features-section" id="features">
          <div className="landing-section-heading">
            <span className="landing-eyebrow">A CONNECTED CAMPUS</span>
            <h2>Everything you need to make time.</h2>
            <p>Simple tools support each step, from finding a lecturer to keeping up with appointment updates.</p>
          </div>
          <div className="landing-feature-grid">
            <article className="landing-feature-card">
              <span className="landing-feature-icon"><CalendarCheck2 size={22} /></span>
              <h3>Appointment Booking</h3>
              <p>Request a meeting with the right lecturer and keep appointment details easy to find.</p>
              <a href="#how-it-works">Explore the process <ArrowRight size={15} /></a>
            </article>
            <article className="landing-feature-card">
              <span className="landing-feature-icon"><CalendarClock size={22} /></span>
              <h3>Flexible Scheduling</h3>
              <p>Coordinate around availability and choose a time that fits busy academic schedules.</p>
              <a href="#how-it-works">Explore the process <ArrowRight size={15} /></a>
            </article>
            <article className="landing-feature-card">
              <span className="landing-feature-icon"><BellRing size={22} /></span>
              <h3>Timely Notifications</h3>
              <p>Stay informed about appointment requests and important changes along the way.</p>
              <a href="#how-it-works">Explore the process <ArrowRight size={15} /></a>
            </article>
            <article className="landing-feature-card">
              <span className="landing-feature-icon"><UsersRound size={22} /></span>
              <h3>Academic Connectivity</h3>
              <p>Bring students and lecturers together for focused, productive conversations.</p>
              <a href="#how-it-works">Explore the process <ArrowRight size={15} /></a>
            </article>
          </div>
        </section>

        <section className="landing-how-section" id="how-it-works">
          <div className="landing-section landing-how-inner">
            <div className="landing-section-heading">
              <span className="landing-eyebrow">HOW IT WORKS</span>
              <h2>From request to conversation.</h2>
              <p>A clear process keeps everyone on the same page.</p>
            </div>
            <div className="landing-steps-grid">
              <article className="landing-how-step">
                <span className="landing-step-number">01</span>
                <div className="landing-how-icon"><UsersRound size={22} /></div>
                <h3>Connect</h3>
                <p>Find the lecturer or student you need to meet with.</p>
              </article>
              <article className="landing-how-step">
                <span className="landing-step-number">02</span>
                <div className="landing-how-icon"><CalendarCheck2 size={22} /></div>
                <h3>Schedule</h3>
                <p>Send an appointment request that works with availability.</p>
              </article>
              <article className="landing-how-step">
                <span className="landing-step-number">03</span>
                <div className="landing-how-icon"><BellRing size={22} /></div>
                <h3>Stay updated</h3>
                <p>Follow your appointment and keep track of notifications.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="landing-contact-section" id="contact">
          <div>
            <span className="landing-eyebrow">GET STARTED WITH LAMS</span>
            <h2>Make your next academic meeting a little simpler.</h2>
            <p>Sign in to your account or create one to get started.</p>
          </div>
          <div className="landing-contact-actions">
            <Link className="landing-button landing-button-light" to="/register">Create an account <ArrowRight size={17} /></Link>
            <Link className="landing-button landing-button-outline" to="/login">Sign In</Link>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-main">
          <a className="landing-brand landing-footer-brand" href="#home">
            <span className="landing-brand-icon"><GraduationCap size={23} /></span>
            <span><b>LAMS</b><small>Lecturer Appointment Management System</small></span>
          </a>
          <p>Making academic appointments easier for the campus community.</p>
          <nav aria-label="Footer navigation">
            <a href="#about">About</a>
            <a href="#features">Features</a>
            <a href="#contact">Contact</a>
            <Link to="/login">Sign In</Link>
          </nav>
        </div>
        <div className="landing-footer-bottom">
          <span>© {new Date().getFullYear()} LAMS. All rights reserved.</span>
          <span>Built for better academic connections.</span>
        </div>
      </footer>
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
    if (window.location.pathname.endsWith('/register')) return 'register'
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
                    {[1, 2, 3, 4].map(year => <option key={year} value={year}>{year}</option>)}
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
  const [selectedDate, setSelectedDate] = useState('')
  const [selected, setSelected] = useState(null)
  const [slot, setSlot] = useState('')
  const [reason, setReason] = useState('')
  const [type, setType] = useState('Individual')
  const [submitting, setSubmitting] = useState(false)
  const today = new Date()
  const minDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  const list = data.lecturers.filter(l =>
    (
      l.name.toLowerCase().includes(query.toLowerCase()) ||
      l.department.toLowerCase().includes(query.toLowerCase())
    ) &&
    (department === 'All' || l.department === department)
  )

  const slots = data.slots.filter(s =>
    s.lecturerId === selected?.id &&
    s.date === selectedDate &&
    s.active &&
    s.booked < s.capacity
  )

  return (
    <>
      <PageIntro
        eyebrow="DISCOVER"
        title="Find your lecturer"
        description="Browse lecturer profiles, choose a date, then select an available appointment time."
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
                setSelectedDate('')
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
              Appointment date
              <input
                type="date"
                min={minDate}
                value={selectedDate}
                onChange={e => {
                  setSelectedDate(e.target.value)
                  setSlot('')
                }}
              />
            </label>

            <label>
              Available time slot
              <select
                value={slot}
                disabled={!selectedDate}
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

            {selectedDate && !slots.length && (
              <p className="muted">
                No available time slots for this lecturer on this date.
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
              disabled={!slot || !reason.trim() || submitting}
              onClick={async () => {
                try {
                  setSubmitting(true)
                  await onBook(Number(slot), session.id, type, reason)
                  setSelected(null)
                } catch (err) {
                  toast.error(err.message || 'Booking failed. Please try again.')
                } finally {
                  setSubmitting(false)
                }
              }}
            >
              {submitting ? 'Submitting...' : 'Submit appointment request'}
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

function minutesOfTime(time) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function timeAtMinutes(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

function formatAvailabilityDate(value) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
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

const defaultWeeklySchedule = {
  weeklyRanges: [],
  slotMinutes: 20,
  mode: 'Physical',
  location: 'Room B204',
  capacity: 1
}

function Availability({ data, session, onSaveWeekly, onSaveException, onRemoveException, onSaveSlot, onRefresh }) {
  const [weekly, setWeekly] = useState(defaultWeeklySchedule)
  const [exceptions, setExceptions] = useState([])
  const [activeTab, setActiveTab] = useState('weekly')
  const [copySourceDay, setCopySourceDay] = useState('MONDAY')
  const [editingSlot, setEditingSlot] = useState(null)
  const [slotDateFilter, setSlotDateFilter] = useState('')
  const [slotForm, setSlotForm] = useState({ duration: '', mode: 'Physical', location: '', capacity: 1 })
  const [exceptionForm, setExceptionForm] = useState({
    date: localDateString(new Date()),
    type: 'UNAVAILABLE',
    ranges: []
  })
  const [loading, setLoading] = useState(true)
  const [savingWeekly, setSavingWeekly] = useState(false)
  const [savingException, setSavingException] = useState(false)
  const [removingDate, setRemovingDate] = useState('')
  const [scheduleError, setScheduleError] = useState('')
  const [exceptionError, setExceptionError] = useState('')
  const [scheduleMessage, setScheduleMessage] = useState('')
  const [exceptionMessage, setExceptionMessage] = useState('')
  const [savingSlot, setSavingSlot] = useState(false)
  const [slotError, setSlotError] = useState('')
  const [slotMessage, setSlotMessage] = useState('')

  useEffect(() => {
    let active = true
    getRecurringSchedule(session.id)
      .then(result => {
        if (!active) return
        setWeekly({ ...defaultWeeklySchedule, ...(result.weekly || {}) })
        setExceptions(result.exceptions || [])
      })
      .catch(error => {
        if (active) setScheduleError(error.message || 'Could not load your schedule.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [session.id])

  const mine = data.slots
    .filter(slot => slot.lecturerId === session.id && slot.active && slot.date >= localDateString(new Date()))
    .slice()
    .sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`))
  const weekAnchor = slotDateFilter ? new Date(`${slotDateFilter}T12:00:00`) : new Date()
  const weekStart = new Date(weekAnchor.getFullYear(), weekAnchor.getMonth(), weekAnchor.getDate())
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7))
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekEnd.getDate() + 6)
  const weekStartKey = localDateString(weekStart)
  const weekEndKey = localDateString(weekEnd)
  const visibleSlots = mine.filter(slot => slot.date >= weekStartKey && slot.date <= weekEndKey)
  const slotGroups = visibleSlots.reduce((groups, slot) => {
    const currentGroup = groups[groups.length - 1]
    if (!currentGroup || currentGroup.date !== slot.date) {
      groups.push({ date: slot.date, slots: [slot] })
    } else {
      currentGroup.slots.push(slot)
    }
    return groups
  }, [])
  const setWeeklySetting = event => {
    setWeekly(current => ({ ...current, [event.target.name]: event.target.value }))
  }
  const rangesOn = day => weekly.weeklyRanges.filter(range => range.day === day)
  const updateWeeklyRange = (day, index, field, value) => {
    const range = rangesOn(day)[index]
    setWeekly(current => ({
      ...current,
      weeklyRanges: current.weeklyRanges.map(item => item === range ? { ...item, [field]: value } : item)
    }))
  }
  const addWeeklyRange = day => setWeekly(current => ({
    ...current,
    weeklyRanges: [...current.weeklyRanges, { day, start: '09:00', end: '10:00' }]
  }))
  const toggleWeeklyDay = day => {
    if (rangesOn(day).length) {
      setWeekly(current => ({
        ...current,
        weeklyRanges: current.weeklyRanges.filter(range => range.day !== day)
      }))
    } else {
      addWeeklyRange(day)
    }
  }
  const copyToWeekdays = () => {
    const sourceRanges = rangesOn(copySourceDay)
    if (!sourceRanges.length) return
    const weekdayKeys = weekdays.slice(0, 5).map(([day]) => day)
    setWeekly(current => ({
      ...current,
      weeklyRanges: [
        ...current.weeklyRanges.filter(range => !weekdayKeys.includes(range.day)),
        ...weekdayKeys.flatMap(day => sourceRanges.map(range => ({
          day,
          start: range.start,
          end: range.end
        })))
      ]
    }))
  }
  const removeWeeklyRange = (day, index) => {
    const range = rangesOn(day)[index]
    setWeekly(current => ({
      ...current,
      weeklyRanges: current.weeklyRanges.filter(item => item !== range)
    }))
  }
  const saveWeekly = async event => {
    event.preventDefault()
    setSavingWeekly(true)
    setScheduleError('')
    setScheduleMessage('')
    try {
      const result = await onSaveWeekly({
        ...weekly,
        slotMinutes: Number(weekly.slotMinutes),
        capacity: Number(weekly.capacity)
      })
      setWeekly({ ...defaultWeeklySchedule, ...(result.weekly || weekly) })
      setExceptions(result.exceptions || exceptions)
      await onRefresh()
      setScheduleMessage('Weekly schedule saved. Availability will repeat over the next 90 days.')
    } catch (error) {
      setScheduleError(error.message || 'Could not save your weekly schedule.')
    } finally {
      setSavingWeekly(false)
    }
  }

  const updateExceptionRange = (index, field, value) => setExceptionForm(current => ({
    ...current,
    ranges: current.ranges.map((range, rangeIndex) =>
      rangeIndex === index ? { ...range, [field]: value } : range
    )
  }))
  const addExceptionRange = () => setExceptionForm(current => ({
    ...current,
    ranges: [...current.ranges, { start: '09:00', end: '10:00' }]
  }))
  const removeExceptionRange = index => setExceptionForm(current => ({
    ...current,
    ranges: current.ranges.filter((_, rangeIndex) => rangeIndex !== index)
  }))
  const saveException = async event => {
    event.preventDefault()
    setSavingException(true)
    setExceptionError('')
    setExceptionMessage('')
    try {
      const ranges = exceptionForm.type === 'UNAVAILABLE' ? [] : exceptionForm.ranges
      if (ranges.some(range => range.end <= range.start)) {
        throw new Error('Each end time must be later than its start time.')
      }
      const result = await onSaveException(exceptionForm.date, {
        type: exceptionForm.type,
        ranges
      })
      setExceptions(result.exceptions || [])
      await onRefresh()
      setExceptionMessage('Date change saved.')
      setExceptionForm(current => ({
        ...current,
        type: 'UNAVAILABLE',
        ranges: []
      }))
    } catch (error) {
      setExceptionError(error.message || 'Could not save this date change.')
    } finally {
      setSavingException(false)
    }
  }
  const removeException = async date => {
    setRemovingDate(date)
    setExceptionError('')
    setExceptionMessage('')
    try {
      const result = await onRemoveException(date)
      setExceptions(result.exceptions || [])
      await onRefresh()
      setExceptionMessage('Date change removed.')
    } catch (error) {
      setExceptionError(error.message || 'Could not remove this date change.')
    } finally {
      setRemovingDate('')
    }
  }
  const editSlot = slot => {
    setEditingSlot(slot)
    setSlotForm({
      duration: minutesOfTime(slot.end) - minutesOfTime(slot.start),
      mode: slot.mode,
      location: slot.location,
      capacity: slot.capacity
    })
    setSlotError('')
    setSlotMessage('')
  }
  const saveSlot = async event => {
    event.preventDefault()
    setSavingSlot(true)
    setSlotError('')
    setSlotMessage('')
    try {
      const duration = Number(slotForm.duration)
      if (!Number.isInteger(duration) || duration < 10 || duration > 240) {
        throw new Error('Slot duration must be between 10 and 240 minutes.')
      }
      const capacity = Number(slotForm.capacity)
      if (!Number.isInteger(capacity) || capacity < 1 || capacity > 20) {
        throw new Error('Capacity must be a whole number between 1 and 20.')
      }
      const endMinutes = minutesOfTime(editingSlot.start) + duration
      if (endMinutes > 1439) {
        throw new Error('A slot must end before midnight.')
      }
      await onSaveSlot(editingSlot.id, {
        date: editingSlot.date,
        start: editingSlot.start,
        end: timeAtMinutes(endMinutes),
        mode: slotForm.mode,
        location: slotForm.location.trim(),
        capacity
      })
      setEditingSlot(null)
      setSlotMessage('Individual slot settings saved.')
    } catch (error) {
      setSlotError(error.message || 'Could not save this slot.')
    } finally {
      setSavingSlot(false)
    }
  }

  return (
    <>
      <PageIntro
        eyebrow="SCHEDULE"
        title="Lecturer availability"
        description="Set a weekly schedule once, then make one-time changes without affecting future weeks."
      />

      <div className="availability-tabs" role="tablist" aria-label="Availability sections">
        {[
          ['weekly', 'Weekly Schedule'],
          ['dates', 'Date Changes'],
          ['slots', 'Upcoming Slots']
        ].map(([tab, label]) => (
          <button
            type="button"
            role="tab"
            id={`availability-tab-${tab}`}
            aria-selected={activeTab === tab}
            aria-controls={`availability-panel-${tab}`}
            className={`availability-tab ${activeTab === tab ? 'active' : ''}`}
            key={tab}
            onClick={() => setActiveTab(tab)}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading">Loading your availability schedule...</div>
      ) : (
        <>
          {activeTab === 'weekly' && (
            <section
              className="availability-tab-panel"
              id="availability-panel-weekly"
              role="tabpanel"
              aria-labelledby="availability-tab-weekly"
            >
              {scheduleError && <div className="alert error" role="alert">{scheduleError}</div>}
              {scheduleMessage && <div className="alert availability-success">{scheduleMessage}</div>}
              <form className="weekly-tab-form" onSubmit={saveWeekly}>
                <div className="weekly-layout">
                  <section className="panel weekly-list-panel">
                    <div className="availability-section-heading">
                      <div>
                        <span className="availability-kicker">REPEATS EVERY WEEK</span>
                        <h3>Weekly hours</h3>
                        <p className="muted">Choose the days and hours you are available.</p>
                      </div>
                      <span className="tag">Recurring template</span>
                    </div>

                    <div className="copy-weekday-controls">
                      <label>
                        Copy hours from
                        <select
                          value={copySourceDay}
                          onChange={event => setCopySourceDay(event.target.value)}
                          aria-label="Choose a day to copy hours from"
                        >
                          {weekdays.map(([day, label]) => <option value={day} key={day}>{label}</option>)}
                        </select>
                      </label>
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={copyToWeekdays}
                        disabled={!rangesOn(copySourceDay).length}
                      >
                        Copy to weekdays
                      </button>
                      <small>Copies the selected day’s hours to Monday–Friday.</small>
                    </div>

                    <div className="weekly-days-list">
                      {weekdays.map(([day, label]) => {
                        const dayRanges = rangesOn(day)
                        const enabled = dayRanges.length > 0
                        return (
                          <article className={`weekly-day-row ${enabled ? '' : 'day-unavailable'}`} key={day}>
                            <div className="weekly-day-control">
                              <b>{label}</b>
                              <button
                                type="button"
                                className={`day-toggle ${enabled ? 'on' : ''}`}
                                aria-pressed={enabled}
                                aria-label={`${label} availability ${enabled ? 'on' : 'off'}`}
                                onClick={() => toggleWeeklyDay(day)}
                              >
                                <span className="toggle-track"><span /></span>
                                {enabled ? 'On' : 'Off'}
                              </button>
                            </div>
                            <div className="weekly-day-ranges">
                              {enabled ? (
                                <>
                                  <div className="compact-range-list">
                                    {dayRanges.map((range, index) => (
                                      <div className="compact-weekly-range" key={`${day}-${index}`}>
                                        <label>
                                          <span>From</span>
                                          <input
                                            className="weekly-time-input"
                                            type="time"
                                            value={range.start}
                                            onChange={event => updateWeeklyRange(day, index, 'start', event.target.value)}
                                            required
                                          />
                                        </label>
                                        <span className="range-separator">to</span>
                                        <label>
                                          <span>Until</span>
                                          <input
                                            className="weekly-time-input"
                                            type="time"
                                            value={range.end}
                                            onChange={event => updateWeeklyRange(day, index, 'end', event.target.value)}
                                            required
                                          />
                                        </label>
                                        <button
                                          type="button"
                                          className="remove-range"
                                          aria-label={`Remove ${label} time range`}
                                          onClick={() => removeWeeklyRange(day, index)}
                                        >
                                          <X size={15} />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                  <button type="button" className="add-range" onClick={() => addWeeklyRange(day)}>
                                    <Plus size={14} /> Add time range
                                  </button>
                                </>
                              ) : (
                                <p className="unavailable-line">Unavailable</p>
                              )}
                            </div>
                            <span className="availability-count">
                              {dayRanges.length} {dayRanges.length === 1 ? 'range' : 'ranges'}
                            </span>
                          </article>
                        )
                      })}
                    </div>
                  </section>

                  <aside className="panel weekly-default-settings">
                    <span className="availability-kicker">APPLIES TO ALL SLOTS</span>
                    <h3>Default slot settings</h3>
                    <p className="muted">Individual slot edits won’t change these defaults.</p>
                    <div className="weekly-settings">
                      <label>
                        Slot length
                        <select name="slotMinutes" value={weekly.slotMinutes} onChange={setWeeklySetting}>
                          {[10, 15, 20, 30, 45, 60].map(minutes => <option value={minutes} key={minutes}>{minutes} minutes</option>)}
                        </select>
                      </label>
                      <label>
                        Meeting mode
                        <select name="mode" value={weekly.mode} onChange={setWeeklySetting}>
                          <option>Physical</option>
                          <option>Online</option>
                        </select>
                      </label>
                      <label>
                        Location / meeting instructions
                        <input name="location" value={weekly.location} onChange={setWeeklySetting} maxLength="250" required />
                      </label>
                      <label>
                        Capacity
                        <input type="number" min="1" max="20" step="1" name="capacity" value={weekly.capacity} onChange={setWeeklySetting} required />
                      </label>
                    </div>
                  </aside>
                </div>

                <div className="weekly-save-bar">
                  <span className="muted">Availability repeats for the next 90 days.</span>
                  <button className="primary" disabled={savingWeekly}>
                    {savingWeekly ? 'Saving schedule...' : 'Save weekly schedule'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {activeTab === 'dates' && (
            <section
              className="availability-tab-panel"
              id="availability-panel-dates"
              role="tabpanel"
              aria-labelledby="availability-tab-dates"
            >
              <div className="date-changes-grid">
                <section className="panel date-change-panel">
                  <div className="availability-section-heading">
                    <div>
                      <span className="availability-kicker">ONE-TIME CHANGE</span>
                      <h3>Date-specific availability</h3>
                      <p className="muted">Change one date without changing your weekly schedule.</p>
                    </div>
                  </div>
                  <form className="date-change-form" onSubmit={saveException}>
                    <label>
                      Date
                      <input
                        type="date"
                        min={localDateString(new Date())}
                        value={exceptionForm.date}
                        onChange={event => {
                          setExceptionMessage('')
                          setExceptionForm(current => ({ ...current, date: event.target.value }))
                        }}
                        required
                      />
                      <small className="formatted-date">{formatAvailabilityDate(exceptionForm.date)}</small>
                    </label>
                    <label>
                      Change type
                      <select value={exceptionForm.type} onChange={event => setExceptionForm(current => ({
                        ...current,
                        type: event.target.value,
                        ranges: event.target.value === 'UNAVAILABLE'
                          ? []
                          : current.ranges.length ? current.ranges : [{ start: '09:00', end: '10:00' }]
                      }))}>
                        <option value="UNAVAILABLE">Mark unavailable</option>
                        <option value="REPLACE">Replace this date’s times</option>
                        <option value="ADD">Add extra availability</option>
                      </select>
                    </label>
                    {exceptionForm.type !== 'UNAVAILABLE' && (
                      <div className="exception-range-list">
                        {exceptionForm.ranges.map((range, index) => (
                          <div className="compact-weekly-range" key={`exception-${index}`}>
                            <label>
                              <span>From</span>
                              <input type="time" value={range.start} onChange={event => updateExceptionRange(index, 'start', event.target.value)} required />
                            </label>
                            <label>
                              <span>Until</span>
                              <input type="time" value={range.end} onChange={event => updateExceptionRange(index, 'end', event.target.value)} required />
                            </label>
                            <button type="button" className="remove-range" aria-label="Remove one-time range" onClick={() => removeExceptionRange(index)}>
                              <X size={15} />
                            </button>
                          </div>
                        ))}
                        <button type="button" className="add-range" onClick={addExceptionRange}>
                          <Plus size={14} /> Add time range
                        </button>
                      </div>
                    )}
                    <p className="date-change-help">
                      {exceptionForm.type === 'UNAVAILABLE'
                        ? 'All generated slots on this date will be unavailable.'
                        : exceptionForm.type === 'REPLACE'
                          ? 'Only the time ranges above will be available on this date.'
                          : 'These ranges are added to your regular weekly times for this date.'}
                    </p>
                    {!weekly.weeklyRanges.length && (
                      <p className="muted">Save a weekly schedule before adding date changes.</p>
                    )}
                    {exceptionError && <div className="alert error" role="alert">{exceptionError}</div>}
                    {exceptionMessage && <div className="alert availability-success">{exceptionMessage}</div>}
                    <button className="primary" disabled={savingException || !weekly.weeklyRanges.length}>
                      {savingException ? 'Saving date change...' : 'Save date change'}
                    </button>
                  </form>
                </section>

                <section className="panel date-change-panel exceptions-panel">
                  <div className="availability-section-heading">
                    <div>
                      <span className="availability-kicker">UPCOMING</span>
                      <h3>Upcoming date changes</h3>
                      <p className="muted">Your one-time schedule adjustments.</p>
                    </div>
                    <span className="tag">This date only</span>
                  </div>
                  {exceptions.length ? (
                    <div className="exception-list">
                      {exceptions.map(exception => (
                        <div className="exception-card" key={exception.date}>
                          <div className="exception-date">
                            <b>{formatAvailabilityDate(exception.date)}</b>
                          </div>
                          <div className="exception-detail">
                            <b>{exception.type === 'UNAVAILABLE' ? 'Unavailable' : exception.type === 'REPLACE' ? 'Replaced weekly times' : 'Extra availability'}</b>
                            {exception.ranges?.length
                              ? <small>{exception.ranges.map(range => `${range.start}–${range.end}`).join(', ')}</small>
                              : <small>No appointment times</small>}
                          </div>
                          <button type="button" className="text-btn" disabled={removingDate === exception.date} onClick={() => removeException(exception.date)}>
                            {removingDate === exception.date ? 'Removing...' : 'Remove'}
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="date-changes-empty">
                      <CalendarDays size={30} aria-hidden="true" />
                      <b>No date changes yet</b>
                      <p>One-time changes you add will appear here.</p>
                    </div>
                  )}
                </section>
              </div>
            </section>
          )}

          {activeTab === 'slots' && (
            <section
              className="availability-tab-panel"
              id="availability-panel-slots"
              role="tabpanel"
              aria-labelledby="availability-tab-slots"
            >
              <section className="panel upcoming-slots-panel">
                <div className="availability-section-heading">
                  <div>
                    <span className="availability-kicker">BOOKING WINDOW</span>
                    <h3>Upcoming appointment slots</h3>
                    <p className="muted">Review and edit the slots available to students.</p>
                  </div>
                </div>

                <div className="slot-week-controls">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => {
                      const previousWeek = new Date(weekStart)
                      previousWeek.setDate(previousWeek.getDate() - 7)
                      setSlotDateFilter(localDateString(previousWeek))
                    }}
                  >
                    ← Previous
                  </button>
                  <b>{formatAvailabilityDate(weekStartKey)} – {formatAvailabilityDate(weekEndKey)}</b>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => {
                      const nextWeek = new Date(weekStart)
                      nextWeek.setDate(nextWeek.getDate() + 7)
                      setSlotDateFilter(localDateString(nextWeek))
                    }}
                  >
                    Next →
                  </button>
                  <label>
                    Find week by date
                    <input
                      type="date"
                      value={slotDateFilter}
                      onChange={event => {
                        setSlotDateFilter(event.target.value)
                      }}
                    />
                    {slotDateFilter && <small>{formatAvailabilityDate(slotDateFilter)}</small>}
                  </label>
                  {slotDateFilter && (
                    <button
                      type="button"
                      className="text-btn clear-slot-date"
                      onClick={() => {
                        setSlotDateFilter('')
                      }}
                    >
                      Clear date
                    </button>
                  )}
                </div>

                {slotMessage && <div className="alert availability-success">{slotMessage}</div>}
                {slotGroups.length ? (
                  <div className="slot-date-groups">
                    {slotGroups.map(group => (
                      <section className="slot-date-group" key={group.date}>
                        <h4>{formatAvailabilityDate(group.date)}</h4>
                        <div className="slot-tile-grid">
                          {group.slots.map(slot => {
                            const isFull = slot.booked >= slot.capacity
                            const hasBookings = slot.booked > 0
                            return (
                              <article
                                className={`slot-tile ${hasBookings ? 'has-bookings' : ''} ${isFull ? 'is-full' : ''}`}
                                key={slot.id}
                              >
                                <div className="slot-tile-topline">
                                  <b className="slot-tile-time">{slot.start} – {slot.end}</b>
                                  <span className="tag">{slot.dateOverride || !slot.recurring ? 'One-time' : 'Recurring'}</span>
                                </div>
                                <p className="slot-tile-meta">
                                  <span>{slot.mode}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{slot.location}</span>
                                </p>
                                <div className="slot-tile-footer">
                                  <small className="slot-booking-count">{slot.booked}/{slot.capacity} booked</small>
                                  {isFull && <span className="slot-state-badge full">Full</span>}
                                  {!isFull && hasBookings && <span className="slot-state-badge booked">Booked</span>}
                                  {slot.settingsOverride && <span className="slot-state-badge customized">Customized</span>}
                                  <button
                                    type="button"
                                    className="text-btn slot-edit-button"
                                    disabled={hasBookings}
                                    title={hasBookings ? 'Slots with bookings cannot be edited.' : 'Edit this slot only.'}
                                    onClick={() => editSlot(slot)}
                                  >
                                    Edit
                                  </button>
                                </div>
                              </article>
                            )
                          })}
                        </div>
                      </section>
                    ))}
                  </div>
                ) : (
                  <div className="date-changes-empty slots-empty">
                    <CalendarDays size={30} aria-hidden="true" />
                    <b>No upcoming slots this week</b>
                    <p>Choose another week or adjust your weekly schedule.</p>
                  </div>
                )}
              </section>

              {editingSlot && (
                <div className="modal-backdrop" onClick={() => !savingSlot && setEditingSlot(null)}>
                  <form className="modal" onSubmit={saveSlot} onClick={event => event.stopPropagation()}>
                    <button type="button" className="close" disabled={savingSlot} onClick={() => setEditingSlot(null)} aria-label="Close">
                      <X />
                    </button>
                    <span className="eyebrow">INDIVIDUAL OVERRIDE</span>
                    <h2>Customize this slot</h2>
                    <p className="muted">Changes apply only to {formatAvailabilityDate(editingSlot.date)}, {editingSlot.start}. Weekly defaults stay unchanged.</p>
                    <label>
                      Duration (minutes)
                      <input
                        type="number"
                        min="10"
                        max="240"
                        value={slotForm.duration}
                        onChange={event => setSlotForm(current => ({ ...current, duration: event.target.value }))}
                        required
                      />
                    </label>
                    <label>
                      Meeting mode
                      <select value={slotForm.mode} onChange={event => setSlotForm(current => ({ ...current, mode: event.target.value }))}>
                        <option>Physical</option>
                        <option>Online</option>
                      </select>
                    </label>
                    <label>
                      Location / meeting instructions
                      <input
                        value={slotForm.location}
                        onChange={event => setSlotForm(current => ({ ...current, location: event.target.value }))}
                        maxLength="250"
                        required
                      />
                    </label>
                    <label>
                      Booking capacity
                      <input
                        type="number"
                        min="1"
                        max="20"
                        step="1"
                        value={slotForm.capacity}
                        onChange={event => setSlotForm(current => ({ ...current, capacity: event.target.value }))}
                        required
                      />
                    </label>
                    {slotError && <div className="alert error" role="alert">{slotError}</div>}
                    <div className="availability-actions slot-modal-actions">
                      <button type="button" className="danger" disabled={savingSlot} onClick={() => setEditingSlot(null)}>Cancel</button>
                      <button className="primary" disabled={savingSlot}>
                        {savingSlot ? 'Saving slot...' : 'Save slot settings'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </>
  )
}

function notificationTitle(message) {
  if (/new appointment request/i.test(message)) return 'New appointment request'
  if (/request .*submitted/i.test(message)) return 'Appointment request submitted'
  if (/status (?:was )?changed/i.test(message)) return 'Appointment status update'
  if (/cancelled/i.test(message)) return 'Appointment cancellation'
  if (/group appointment|joined you|added you|removed you/i.test(message)) return 'Group appointment update'
  return 'Appointment update'
}

function notificationAppointment(notification, data) {
  const appointmentId = notification.message.match(/appointment(?: request)?\s+#(\d+)/i)?.[1]
  if (!appointmentId) return null
  return data.appointments.find(appointment => Number(appointment.id) === Number(appointmentId)) || null
}

function Notifications({ data, session, onRead }) {
  const [selected, setSelected] = useState(null)
  const [markingRead, setMarkingRead] = useState(false)
  const [readError, setReadError] = useState('')
  const items = data.notifications
    .filter(n => n.userId === session.id)
    .slice()
    .reverse()

  const openNotification = notification => {
    setSelected(notification)
    setReadError('')
    if (notification.read) return
    setMarkingRead(true)
    onRead(notification.id)
      .then(() => setSelected(current =>
        current?.id === notification.id ? { ...current, read: true } : current
      ))
      .catch(error => setReadError(error.message || 'Could not mark this notification as read.'))
      .finally(() => setMarkingRead(false))
  }
  const closeDetails = () => {
    setSelected(null)
    setReadError('')
  }
  const linkedAppointment = selected ? notificationAppointment(selected, data) : null
  const linkedSlot = linkedAppointment
    ? data.slots.find(slot => Number(slot.id) === Number(linkedAppointment.slotId))
    : null
  const linkedLecturer = linkedAppointment
    ? data.lecturers.find(lecturer => Number(lecturer.id) === Number(linkedAppointment.lecturerId))
    : null
  const createdAt = selected?.createdAt
    ? new Date(selected.createdAt.replace(' ', 'T'))
    : null
  const formattedCreatedAt = createdAt && !Number.isNaN(createdAt.getTime())
    ? createdAt.toLocaleString()
    : selected?.createdAt || 'Date not recorded'

  return (
    <>
      <PageIntro
        eyebrow="UPDATES"
        title="Notifications"
        description="Open any notification to view its full message and related appointment details."
      />

      <section className="panel">
        {items.length ? (
          items.map(n => (
            <button
              type="button"
              className={`notification notification-button ${n.read ? '' : 'unread'}`}
              key={n.id}
              onClick={() => openNotification(n)}
              aria-haspopup="dialog"
              aria-label={`Open notification: ${n.message}`}
            >
              <div className="notification-dot" aria-hidden="true" />
              <div className="notification-item-content">
                <p>{notificationTitle(n.message)}</p>
                <span>{n.message}</span>
                <small>{n.read ? 'Read' : 'Unread'}{n.createdAt ? ` · ${n.createdAt}` : ''}</small>
              </div>
              <ChevronDown className="notification-open-icon" size={17} aria-hidden="true" />
            </button>
          ))
        ) : (
          <div className="empty">You have no notifications.</div>
        )}
      </section>

      {selected && (
        <div className="modal-backdrop notification-backdrop" onClick={closeDetails}>
          <section
            className="modal notification-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notification-details-title"
            onClick={event => event.stopPropagation()}
          >
            <button className="close notification-close" type="button" onClick={closeDetails} aria-label="Close notification details">
              <X size={19} />
            </button>
            <div className="notification-modal-heading">
              <span className="notification-modal-icon"><Bell size={20} /></span>
              <div>
                <span className="eyebrow">NOTIFICATION DETAILS</span>
                <h2 id="notification-details-title">{notificationTitle(selected.message)}</h2>
              </div>
            </div>
            <div className="notification-metadata">
              <div>
                <small>Received</small>
                <b>{formattedCreatedAt}</b>
              </div>
              <div>
                <small>Status</small>
                <b className={selected.read ? 'notification-read' : 'notification-unread'}>
                  {markingRead ? 'Marking as read…' : selected.read ? 'Read' : 'Unread'}
                </b>
              </div>
            </div>
            {readError && <div className="alert error notification-error">{readError}</div>}
            <section className="notification-full-message">
              <h3>Message</h3>
              <p>{selected.message}</p>
            </section>
            {linkedAppointment && (
              <section className="notification-appointment-details">
                <div className="notification-appointment-heading">
                  <h3>Related appointment</h3>
                  <span className={`status ${linkedAppointment.status.toLowerCase()}`}>
                    {linkedAppointment.status}
                  </span>
                </div>
                <div className="notification-detail-grid">
                  <div><small>Appointment</small><b>#{linkedAppointment.id}</b></div>
                  <div><small>Type</small><b>{linkedAppointment.type}</b></div>
                  {linkedSlot && (
                    <>
                      <div><small>Date &amp; time</small><b>{linkedSlot.date} · {linkedSlot.start}–{linkedSlot.end}</b></div>
                      <div><small>Meeting</small><b>{linkedSlot.mode} · {linkedSlot.location}</b></div>
                    </>
                  )}
                  {linkedAppointment.organizerName && (
                    <div><small>Organizer</small><b>{linkedAppointment.organizerName}</b></div>
                  )}
                  {linkedLecturer && (
                    <div><small>Lecturer</small><b>{linkedLecturer.name}</b></div>
                  )}
                  {linkedAppointment.participants?.length > 1 && (
                    <div><small>Participants</small><b>{linkedAppointment.participants.length}</b></div>
                  )}
                  {linkedAppointment.requestedAt && (
                    <div><small>Requested</small><b>{linkedAppointment.requestedAt}</b></div>
                  )}
                  {linkedAppointment.decidedAt && (
                    <div><small>Updated</small><b>{linkedAppointment.decidedAt}</b></div>
                  )}
                </div>
                {linkedAppointment.reason && (
                  <div className="notification-detail-note">
                    <small>Purpose</small>
                    <p>{linkedAppointment.reason}</p>
                  </div>
                )}
                {linkedAppointment.lecturerNote && (
                  <div className="notification-detail-note">
                    <small>Lecturer note</small>
                    <p>{linkedAppointment.lecturerNote}</p>
                  </div>
                )}
                {linkedAppointment.cancellationReason && (
                  <div className="notification-detail-note">
                    <small>Cancellation reason</small>
                    <p>{linkedAppointment.cancellationReason}</p>
                  </div>
                )}
              </section>
            )}
            <div className="notification-modal-actions">
              <button type="button" className="primary" onClick={closeDetails}>Close details</button>
            </div>
          </section>
        </div>
      )}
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

      <div className="profile-layout">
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
            <input value={roleLabel[session.role] || session.role || 'Member'} disabled />
          </label>

          <button
            className="primary"
            disabled={saving || !name.trim()}
            onClick={async () => {
              try {
                setSaving(true)
                await onSave(name.trim())
                setSaved(true)
                toast.success('Profile updated.')
              } catch (error) {
                toast.error(error.message || 'Could not update profile.')
              } finally {
                setSaving(false)
              }
            }}
          >
            {saving ? 'Saving...' : 'Save changes'}
          </button>
          {saved && <p className="profile-feedback" role="status">Your profile has been updated.</p>}
        </section>

        <aside className="profile-aside" aria-label="Profile preview and shortcuts">
          <section className="panel profile-preview">
            <div className="profile-preview-heading">
              <span className="eyebrow">LIVE PREVIEW</span>
              <span className="profile-live-indicator"><i /> Preview</span>
            </div>
            <div className="avatar large profile-preview-avatar">
              {name[0]?.toUpperCase() || 'U'}
            </div>
            <h3>{name.trim() || 'Your name'}</h3>
            <p className="profile-preview-email">{session.email || 'No email address'}</p>
            <span className="profile-preview-role">{roleLabel[session.role] || session.role || 'Member'}</span>
            <p className="profile-preview-hint">This is how your profile appears across the portal.</p>
          </section>

          <section className="panel profile-shortcuts">
            <h3>Quick access</h3>
            <NavLink to="/appointments">
              <CalendarDays size={17} />
              <span>My appointments</span>
              <ChevronDown size={15} />
            </NavLink>
            <NavLink to="/notifications">
              <Bell size={17} />
              <span>Notifications</span>
              <ChevronDown size={15} />
            </NavLink>
          </section>
        </aside>
      </div>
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