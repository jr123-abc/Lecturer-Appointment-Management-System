import React, { useState } from 'react'
import { NavLink } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Bell, CalendarDays, ChevronDown } from 'lucide-react'
import { PageIntro, Status, roleLabel } from '../components/UI'

export default function Profile({ session, onSave }) {
  const [name, setName] = useState(session.name || '')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  return (
    <>
      <PageIntro
        eyebrow="ACCOUNT"
        title="My profile"
        description="View your portal account details and update your display name."
      />

      <div className="profile-layout">
        <section className="panel profile-form">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div className="avatar large">
              {name[0]?.toUpperCase() || 'U'}
            </div>
            <div>
              <h3 style={{ margin: 0 }}>{name.trim() || session.name || 'User'}</h3>
              <p className="muted">{session.email}</p>
            </div>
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

          <div className="auth-two-col">
            <label>
              Role
              <input value={roleLabel[session.role] || session.role || 'Member'} disabled />
            </label>

            <label>
              Department
              <input value={session.department || 'Not specified'} disabled />
            </label>
          </div>

          {session.studentNumber && (
            <label>
              Student number
              <input value={session.studentNumber} disabled />
            </label>
          )}

          {session.title && (
            <label>
              Academic title
              <input value={session.title} disabled />
            </label>
          )}

          <button
            type="button"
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
            {saving ? 'Saving changes...' : 'Save changes'}
          </button>

          {saved && (
            <p className="profile-feedback" role="status">
              Your profile has been updated.
            </p>
          )}
        </section>

        <aside className="profile-aside" aria-label="Profile preview and shortcuts">
          <section className="panel profile-preview">
            <div className="profile-preview-heading">
              <span className="eyebrow">LIVE PREVIEW</span>
              <span className="profile-live-indicator"><i /> Active</span>
            </div>
            <div className="avatar large profile-preview-avatar">
              {name[0]?.toUpperCase() || 'U'}
            </div>
            <h3>{name.trim() || 'Your name'}</h3>
            <p className="profile-preview-email">{session.email || 'No email address'}</p>
            <Status value={session.role} />
            <p className="profile-preview-hint">
              This is how your name and role appear to others across the LAMS portal.
            </p>
          </section>

          <section className="panel profile-shortcuts">
            <h3>Quick access</h3>
            <div className="profile-shortcuts-list">
              <NavLink to="/appointments">
                <CalendarDays size={17} />
                <span>Appointments</span>
                <ChevronDown size={15} />
              </NavLink>
              <NavLink to="/notifications">
                <Bell size={17} />
                <span>Notifications</span>
                <ChevronDown size={15} />
              </NavLink>
            </div>
          </section>
        </aside>
      </div>
    </>
  )
}
