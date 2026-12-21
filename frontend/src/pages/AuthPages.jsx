import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck
} from 'lucide-react'

const demoEmails = {
  STUDENT: 'student@lams.lk',
  LECTURER: 'lecturer@lams.lk',
  ADMIN: 'admin@lams.lk'
}

const roleVisuals = {
  STUDENT: {
    image: '/images/register-student.svg',
    alt: 'Student booking an academic consultation',
    eyebrow: 'STUDENT PORTAL',
    badge: 'Student Account',
    title: 'Book academic consultations in just a few clicks.',
    description: 'Discover lecturers across departments, pick open consultation slots, and track every update.',
    shortDesc: 'Browse faculty profiles and request Physical or Online consultations.'
  },
  LECTURER: {
    image: '/images/register-lecturer.svg',
    alt: 'Lecturer managing office hours and student requests',
    eyebrow: 'FACULTY PORTAL',
    badge: 'Lecturer Account',
    title: 'Manage office hours & student requests effortlessly.',
    description: 'Set recurring weekly availability, apply date overrides, and approve student meetings with notes.',
    shortDesc: 'Configure weekly office hours and review student consultation requests.'
  },
  ADMIN: {
    image: '/images/login-admin.svg',
    alt: 'Administrator overseeing university portal operations',
    eyebrow: 'ADMINISTRATION PORTAL',
    badge: 'Administrator',
    title: 'Oversee campus-wide scheduling & governance.',
    description: 'Monitor department capacity, registered accounts, and appointment activity across the university.',
    shortDesc: 'Full oversight of users, departments, and system appointments.'
  }
}

const resolveAuthView = pathname => {
  if (pathname.endsWith('/reset-password')) return 'reset'
  if (pathname.endsWith('/verify-email')) return 'verify'
  if (pathname.endsWith('/register')) return 'register'
  if (pathname.endsWith('/forgot-password')) return 'forgot'
  return 'login'
}

export default function AuthPages({
  onLogin,
  onRegister,
  onForgotPassword,
  onVerifyEmail,
  onResetPassword
}) {
  const location = useLocation()
  const navigate = useNavigate()

  const [email, setEmail] = useState('student@lams.lk')
  const [password, setPassword] = useState('demo123')
  const [role, setRole] = useState('STUDENT')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [authView, setAuthView] = useState(() => resolveAuthView(location.pathname))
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

  useEffect(() => {
    setAuthView(resolveAuthView(location.pathname))
    setError('')
    setNotice('')
  }, [location.pathname])

  useEffect(() => {
    if (authView !== 'verify') return
    const token = new URLSearchParams(location.search).get('token')
    if (!token) {
      setError('This verification link is missing its token.')
      return
    }
    setSubmitting(true)
    onVerifyEmail(token)
      .then(result => setNotice(result.message || 'Email verified. You can now sign in.'))
      .catch(err => setError(err.message || 'Could not verify this email address.'))
      .finally(() => setSubmitting(false))
  }, [authView, location.search, onVerifyEmail])

  const openView = view => {
    setError('')
    setNotice('')
    setAuthView(view)
  }

  const selectRole = selectedRole => {
    setRole(selectedRole)
    if (!email || Object.values(demoEmails).includes(email)) {
      setEmail(demoEmails[selectedRole])
    }
  }

  const submit = async e => {
    e.preventDefault()
    setError('')
    setNotice('')
    setSubmitting(true)

    try {
      await onLogin(email, password, role)
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.')
    } finally {
      setSubmitting(false)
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

    setSubmitting(true)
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
    } finally {
      setSubmitting(false)
    }
  }

  const submitForgotPassword = async e => {
    e.preventDefault()
    setError('')
    setNotice('')
    setSubmitting(true)
    try {
      const result = await onForgotPassword(email)
      setNotice(result.message || 'If that account exists, a password reset email has been sent.')
    } catch (err) {
      setError(err.message || 'Could not send the password reset email.')
    } finally {
      setSubmitting(false)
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
    const token = new URLSearchParams(location.search).get('token')
    if (!token) {
      setError('This password reset link is missing its token.')
      return
    }
    setSubmitting(true)
    try {
      const result = await onResetPassword(token, resetPasswordValue)
      setAuthView('login')
      setPassword('')
      setNotice(result.message || 'Password updated. You can now sign in.')
      navigate('/login', { replace: true })
    } catch (err) {
      setError(err.message || 'Could not reset your password.')
    } finally {
      setSubmitting(false)
    }
  }

  const activeVisual = authView === 'register'
    ? roleVisuals[registration.role]
    : authView === 'login'
      ? roleVisuals[role]
      : null

  const heading =
    authView === 'register' ? 'Create your account'
      : authView === 'forgot' ? 'Reset your password'
        : authView === 'reset' ? 'Choose a new password'
          : authView === 'verify' ? 'Email verification'
            : 'Welcome back'

  const subtitle =
    authView === 'register' ? 'Register as a student or lecturer using your university details.'
      : authView === 'login' ? 'Sign in to access your personalized LAMS workspace.'
        : authView === 'forgot' ? 'Enter your registered email to receive password reset instructions.'
          : authView === 'verify' ? 'Validating your university email verification link.'
            : 'Set a strong new password for your LAMS account.'

  return (
    <div className="login-page">
      <aside className="login-art">
        <div className="login-art-grid" aria-hidden="true" />
        <Link className="login-art-brand" to="/">
          <span className="art-logo">
            <GraduationCap size={22} />
          </span>
          <div>
            <b>LAMS</b>
            <small>Academic Appointment Portal</small>
          </div>
        </Link>

        <div className="login-art-body">
          {activeVisual ? (
            <div className="login-role-showcase">
              <div className="login-role-image-wrap">
                <img
                  key={`${authView}-${authView === 'register' ? registration.role : role}`}
                  src={activeVisual.image}
                  alt={activeVisual.alt}
                  className="login-role-image"
                />
              </div>
              <div className="login-role-caption">
                <span className="eyebrow light">
                  <Sparkles size={13} /> {activeVisual.eyebrow}
                </span>
                <h3>{activeVisual.title}</h3>
                <p>{activeVisual.description}</p>
              </div>
            </div>
          ) : (
            <>
              <span className="eyebrow light">UNIVERSITY PORTAL</span>
              <h1>Academic meetings, thoughtfully organized.</h1>
              <p className="login-art-copy">
                Coordinate office hours, book consultations, and track appointment approvals
                across your university department in one clean workspace.
              </p>

              <div className="login-highlights">
                <div className="login-highlight-item">
                  <span className="login-highlight-icon"><CalendarDays size={18} /></span>
                  <div>
                    <b>Live Availability Scheduling</b>
                    <small>Students book directly into open faculty consultation slots.</small>
                  </div>
                </div>
                <div className="login-highlight-item">
                  <span className="login-highlight-icon"><ShieldCheck size={18} /></span>
                  <div>
                    <b>Role-Based Workspaces</b>
                    <small>Dedicated dashboards for Students, Lecturers, and Administrators.</small>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="login-art-foot">
          Lecturer Appointment Management System · University Portal
        </div>
      </aside>

      <main className="login-form-pane">
        <section className="login-card">
          <div className="login-card-top">
            <Link className="login-card-back" to="/">
              <ArrowLeft size={15} /> Back to home
            </Link>

            {(authView === 'login' || authView === 'register') && (
              <div className="auth-mode-tabs" role="tablist" aria-label="Authentication mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={authView === 'login'}
                  className={`auth-mode-tab ${authView === 'login' ? 'active' : ''}`}
                  onClick={() => openView('login')}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authView === 'register'}
                  className={`auth-mode-tab ${authView === 'register' ? 'active' : ''}`}
                  onClick={() => openView('register')}
                >
                  Create Account
                </button>
              </div>
            )}
          </div>

          <div className="login-card-header">
            <span className="eyebrow">
              {authView === 'register' ? 'NEW ACCOUNT' : 'PORTAL ACCESS'}
            </span>
            <h2>{heading}</h2>
            <p className="muted">{subtitle}</p>
          </div>

          {error && (
            <div className="alert error" role="alert">
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="alert info" role="status">
              <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{notice}</span>
            </div>
          )}

          {authView === 'login' && (
            <form className="auth-form" onSubmit={submit}>
              <div className="register-role-banner compact">
                <img
                  key={`login-banner-${role}`}
                  src={roleVisuals[role].image}
                  alt={roleVisuals[role].alt}
                  className="register-role-thumb"
                />
                <div className="register-role-info">
                  <span className={`tag ${role === 'LECTURER' ? 'teal' : role === 'ADMIN' ? 'neutral' : ''}`}>
                    {roleVisuals[role].badge}
                  </span>
                  <p>{roleVisuals[role].shortDesc}</p>
                </div>
              </div>

              <div>
                <label className="field-label-text">Account role</label>
                <div className="role-pills" role="group" aria-label="Account role">
                  {[
                    ['STUDENT', 'Student', GraduationCap],
                    ['LECTURER', 'Lecturer', UserCheck],
                    ['ADMIN', 'Admin', ShieldCheck]
                  ].map(([value, label, Icon]) => (
                    <button
                      key={value}
                      type="button"
                      className={`role-pill ${role === value ? 'active' : ''}`}
                      onClick={() => selectRole(value)}
                    >
                      <Icon size={15} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <label>
                Email address
                <div className="input-with-icon">
                  <Mail size={16} className="input-icon" />
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="name@university.edu"
                    required
                  />
                </div>
              </label>

              <label>
                Password
                <div className="input-with-icon password-input">
                  <Lock size={16} className="input-icon" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(current => !current)}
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

              <button className="primary full auth-submit-btn" type="submit" disabled={submitting}>
                {submitting ? 'Signing in...' : 'Sign in to Portal'}
                {!submitting && <ArrowRight size={17} />}
              </button>

              <p className="auth-switcher">
                New to LAMS?{' '}
                <button type="button" className="text-btn" onClick={() => openView('register')}>
                  Create an account
                </button>
              </p>

              <div className="demo-hint">
                Local demo accounts use password: <b>demo123</b>
              </div>
            </form>
          )}

          {authView === 'register' && (
            <form className="auth-form" onSubmit={submitRegistration}>
              <div className="register-role-banner">
                <img
                  key={`banner-${registration.role}`}
                  src={roleVisuals[registration.role].image}
                  alt={roleVisuals[registration.role].alt}
                  className="register-role-thumb"
                />
                <div className="register-role-info">
                  <span className={`tag ${registration.role === 'LECTURER' ? 'teal' : ''}`}>
                    {roleVisuals[registration.role].badge}
                  </span>
                  <p>{roleVisuals[registration.role].shortDesc}</p>
                </div>
              </div>

              <div>
                <label htmlFor="register-role-select" className="field-label-text">Register as</label>
                <div className="register-role-cards" role="group" aria-label="Choose account type">
                  <button
                    type="button"
                    className={`register-role-card ${registration.role === 'STUDENT' ? 'active' : ''}`}
                    onClick={() => setRegistration({ ...registration, role: 'STUDENT' })}
                  >
                    <span className="register-role-card-icon"><GraduationCap size={18} /></span>
                    <div>
                      <b>Student</b>
                      <small>Book consultations</small>
                    </div>
                  </button>
                  <button
                    type="button"
                    className={`register-role-card teal ${registration.role === 'LECTURER' ? 'active' : ''}`}
                    onClick={() => setRegistration({ ...registration, role: 'LECTURER' })}
                  >
                    <span className="register-role-card-icon"><UserCheck size={18} /></span>
                    <div>
                      <b>Lecturer</b>
                      <small>Manage office hours</small>
                    </div>
                  </button>
                </div>
                <select
                  id="register-role-select"
                  className="sr-only-select"
                  value={registration.role}
                  onChange={e => setRegistration({ ...registration, role: e.target.value })}
                  aria-label="Register as"
                >
                  <option value="STUDENT">Student</option>
                  <option value="LECTURER">Lecturer</option>
                </select>
              </div>

              <div className="auth-two-col">
                <label>
                  Full name
                  <div className="input-with-icon">
                    <User size={16} className="input-icon" />
                    <input
                      value={registration.name}
                      onChange={e => setRegistration({ ...registration, name: e.target.value })}
                      placeholder="e.g. Amaya Perera"
                      maxLength="100"
                      required
                    />
                  </div>
                </label>

                <label>
                  Department
                  <div className="input-with-icon">
                    <Building2 size={16} className="input-icon" />
                    <input
                      value={registration.department}
                      onChange={e => setRegistration({ ...registration, department: e.target.value })}
                      placeholder="e.g. Computer Science"
                      maxLength="100"
                      required
                    />
                  </div>
                </label>
              </div>

              <label>
                University email
                <div className="input-with-icon">
                  <Mail size={16} className="input-icon" />
                  <input
                    type="email"
                    autoComplete="email"
                    value={registration.email}
                    onChange={e => setRegistration({ ...registration, email: e.target.value })}
                    placeholder="you@university.lk"
                    maxLength="150"
                    required
                  />
                </div>
              </label>

              {registration.role === 'STUDENT' ? (
                <div className="auth-two-col">
                  <label>
                    Student number
                    <div className="input-with-icon">
                      <Hash size={16} className="input-icon" />
                      <input
                        value={registration.studentNumber}
                        onChange={e => setRegistration({ ...registration, studentNumber: e.target.value })}
                        placeholder="e.g. CS/2023/045"
                        maxLength="30"
                        required
                      />
                    </div>
                  </label>
                  <label>
                    Study year
                    <select
                      value={registration.studyYear}
                      onChange={e => setRegistration({ ...registration, studyYear: e.target.value })}
                    >
                      {[1, 2, 3, 4].map(year => (
                        <option key={year} value={year}>Year {year}</option>
                      ))}
                    </select>
                  </label>
                </div>
              ) : (
                <>
                  <label>
                    Academic title
                    <div className="input-with-icon">
                      <Award size={16} className="input-icon" />
                      <input
                        value={registration.title}
                        onChange={e => setRegistration({ ...registration, title: e.target.value })}
                        placeholder="e.g. Senior Lecturer"
                        maxLength="100"
                        required
                      />
                    </div>
                  </label>
                  <label>
                    Profile / research interests
                    <div className="input-with-icon">
                      <BookOpen size={16} className="input-icon" />
                      <input
                        value={registration.bio}
                        onChange={e => setRegistration({ ...registration, bio: e.target.value })}
                        placeholder="e.g. Software Engineering and Distributed Systems"
                        maxLength="500"
                      />
                    </div>
                  </label>
                </>
              )}

              <label>
                Phone (optional)
                <div className="input-with-icon">
                  <Phone size={16} className="input-icon" />
                  <input
                    type="tel"
                    value={registration.phone}
                    onChange={e => setRegistration({ ...registration, phone: e.target.value })}
                    placeholder="+94 77 000 0000"
                    maxLength="20"
                  />
                </div>
              </label>

              <div className="auth-two-col">
                <label>
                  Password
                  <div className="input-with-icon password-input">
                    <Lock size={16} className="input-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={registration.password}
                      onChange={e => setRegistration({ ...registration, password: e.target.value })}
                      minLength="8"
                      maxLength="72"
                      pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,72}"
                      title="Use 8-72 characters with at least one letter and one number."
                      placeholder="Min 8 chars, letter + num"
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(current => !current)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </label>

                <label>
                  Confirm password
                  <div className="input-with-icon">
                    <Lock size={16} className="input-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={registration.confirmPassword}
                      onChange={e => setRegistration({ ...registration, confirmPassword: e.target.value })}
                      placeholder="Repeat password"
                      required
                    />
                  </div>
                </label>
              </div>

              <button className="primary full auth-submit-btn" type="submit" disabled={submitting}>
                {submitting ? 'Creating account...' : 'Create account'}
                {!submitting && <ArrowRight size={17} />}
              </button>

              <p className="auth-switcher">
                Already registered?{' '}
                <button type="button" className="text-btn" onClick={() => openView('login')}>
                  Sign in
                </button>
              </p>
            </form>
          )}

          {authView === 'forgot' && (
            <form className="auth-form" onSubmit={submitForgotPassword}>
              <label>
                Account email
                <div className="input-with-icon">
                  <Mail size={16} className="input-icon" />
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="Enter your university email"
                    required
                  />
                </div>
              </label>

              <button className="primary full auth-submit-btn" type="submit" disabled={submitting}>
                <Mail size={16} />
                {submitting ? 'Sending reset link...' : 'Send password reset email'}
              </button>

              <p className="auth-switcher">
                <button type="button" className="text-btn" onClick={() => openView('login')}>
                  Back to sign in
                </button>
              </p>
            </form>
          )}

          {authView === 'reset' && (
            <form className="auth-form" onSubmit={submitPasswordReset}>
              <label>
                New password
                <div className="input-with-icon password-input">
                  <Lock size={16} className="input-icon" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={resetPasswordValue}
                    onChange={e => setResetPasswordValue(e.target.value)}
                    minLength="8"
                    maxLength="72"
                    pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,72}"
                    placeholder="8–72 characters with letter & number"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(current => !current)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>

              <label>
                Confirm password
                <div className="input-with-icon">
                  <Lock size={16} className="input-icon" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmResetPassword}
                    onChange={e => setConfirmResetPassword(e.target.value)}
                    placeholder="Repeat your new password"
                    required
                  />
                </div>
              </label>

              <button className="primary full auth-submit-btn" type="submit" disabled={submitting}>
                <Lock size={16} />
                {submitting ? 'Updating password...' : 'Update password'}
              </button>
            </form>
          )}

          {authView === 'verify' && (
            <div className="auth-form">
              <button
                type="button"
                className="primary full auth-submit-btn"
                disabled={submitting}
                onClick={() => navigate('/login', { replace: true })}
              >
                {submitting ? 'Verifying email...' : 'Continue to sign in'}
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
