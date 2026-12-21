import React, { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Clock3,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  User,
  Users,
  X
} from 'lucide-react'
import { roleLabel } from './UI'

export default function Layout({ session, data, error, onSignOut, children }) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const profileMenuRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()

  const unreadCount = data.notifications.filter(
    n => Number(n.userId) === Number(session.id) && !n.read
  ).length

  useEffect(() => {
    setMobileNavOpen(false)
    setProfileMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!profileMenuOpen) return undefined
    const onPointerDown = event => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setProfileMenuOpen(false)
      }
    }
    const onKeyDown = event => {
      if (event.key === 'Escape') setProfileMenuOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [profileMenuOpen])

  const workspaceTitle =
    session.role === 'STUDENT'
      ? 'Student Portal'
      : session.role === 'LECTURER'
        ? 'Lecturer Portal'
        : 'Administration Portal'

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${mobileNavOpen ? 'is-open' : ''}`}
        onClick={() => setMobileNavOpen(false)}
        aria-hidden="true"
      />

      <aside className={`sidebar ${mobileNavOpen ? 'is-open' : ''}`} aria-label="Primary sidebar">
        <div className="sidebar-header">
          <NavLink to="/" className="brand" onClick={() => setMobileNavOpen(false)}>
            <div className="brand-icon">
              <GraduationCap size={21} />
            </div>
            <div>
              <b>LAMS</b>
              <small>Appointment Portal</small>
            </div>
          </NavLink>

          <button
            type="button"
            className="sidebar-close"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="profile-mini">
          <div className="avatar">
            {session.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="profile-mini-info">
            <b>{session.name}</b>
            <small>
              {roleLabel[session.role] || session.role}
              {session.department ? ` · ${session.department}` : ''}
            </small>
          </div>
        </div>

        <div className="sidebar-nav-label">Workspace</div>
        <nav>
          <NavLink to="/" end onClick={() => setMobileNavOpen(false)}>
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>

          {session.role === 'STUDENT' && (
            <>
              <NavLink to="/lecturers" onClick={() => setMobileNavOpen(false)}>
                <Users size={18} />
                <span>Find lecturers</span>
              </NavLink>
              <NavLink to="/appointments" onClick={() => setMobileNavOpen(false)}>
                <CalendarDays size={18} />
                <span>My appointments</span>
              </NavLink>
            </>
          )}

          {session.role === 'LECTURER' && (
            <>
              <NavLink to="/availability" onClick={() => setMobileNavOpen(false)}>
                <Clock3 size={18} />
                <span>Availability</span>
              </NavLink>
              <NavLink to="/appointments" onClick={() => setMobileNavOpen(false)}>
                <CalendarDays size={18} />
                <span>Requests</span>
              </NavLink>
            </>
          )}

          {session.role === 'ADMIN' && (
            <>
              <NavLink to="/users" onClick={() => setMobileNavOpen(false)}>
                <Users size={18} />
                <span>User management</span>
              </NavLink>
              <NavLink to="/appointments" onClick={() => setMobileNavOpen(false)}>
                <CalendarDays size={18} />
                <span>All appointments</span>
              </NavLink>
              <NavLink to="/audit" onClick={() => setMobileNavOpen(false)}>
                <ClipboardList size={18} />
                <span>Audit logs</span>
              </NavLink>
            </>
          )}

          <NavLink to="/notifications" onClick={() => setMobileNavOpen(false)}>
            <Bell size={18} />
            <span>Notifications</span>
            {unreadCount > 0 && <span className="nav-badge">{unreadCount}</span>}
          </NavLink>

          <NavLink to="/profile" onClick={() => setMobileNavOpen(false)}>
            <Settings size={18} />
            <span>My profile</span>
          </NavLink>
        </nav>

        <div className="sidebar-bottom">
          <button type="button" className="logout" onClick={onSignOut}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>

          <div className="sidebar-foot">
            Lecturer Appointment Management System
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div className="topbar-title-wrap">
              <span className="eyebrow">UNIVERSITY PORTAL</span>
              <h1>{workspaceTitle}</h1>
            </div>
          </div>

          <div className="top-actions">
            <span className="today">
              <CalendarDays size={14} />
              {new Date().toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
              })}
            </span>

            <button
              type="button"
              className="icon-btn"
              onClick={() => navigate('/notifications')}
              aria-label={unreadCount ? `Notifications (${unreadCount} unread)` : 'Notifications'}
            >
              <Bell size={19} />
              {unreadCount > 0 && <span className="icon-btn-badge">{unreadCount}</span>}
            </button>

            <div className="profile-menu-wrapper" ref={profileMenuRef}>
              <button
                type="button"
                className="profile-trigger"
                onClick={() => setProfileMenuOpen(open => !open)}
                aria-expanded={profileMenuOpen}
                aria-label="Open profile menu"
              >
                <span className="avatar small">
                  {session.name?.[0]?.toUpperCase() || 'U'}
                </span>
                <span className="profile-trigger-name">{session.name}</span>
                <ChevronDown size={15} />
              </button>

              {profileMenuOpen && (
                <div className="profile-dropdown">
                  <div className="dropdown-user">
                    <b>{session.name}</b>
                    <small>{session.email}</small>
                    <small>{roleLabel[session.role] || session.role}</small>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      navigate('/profile')
                      setProfileMenuOpen(false)
                    }}
                  >
                    <User size={16} /> My profile
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      navigate('/profile')
                      setProfileMenuOpen(false)
                    }}
                  >
                    <Settings size={16} /> Account settings
                  </button>

                  <button type="button" className="dropdown-logout" onClick={onSignOut}>
                    <LogOut size={16} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="page-content">
          {error && <div className="alert error" role="alert">{error}</div>}
          {children}
        </div>
      </main>
    </div>
  )
}
