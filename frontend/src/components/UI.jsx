import React from 'react'
import { CalendarDays } from 'lucide-react'

export const roleLabel = {
  STUDENT: 'Student',
  LECTURER: 'Lecturer',
  ADMIN: 'Administrator'
}

export function PageIntro({ eyebrow, title, description, action }) {
  return (
    <div className="page-intro">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action && <div className="page-intro-action">{action}</div>}
    </div>
  )
}

export function Status({ value }) {
  return (
    <span className={`status ${(value || 'unknown').toLowerCase()}`}>
      {value || 'UNKNOWN'}
    </span>
  )
}

export function EmptyState({ icon: Icon = CalendarDays, title, description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon" aria-hidden="true">
        <Icon size={24} />
      </div>
      <b>{title}</b>
      <p>{description}</p>
      {action}
    </div>
  )
}

export function AppointmentTable({ appointments, data, showRoleColumn = 'auto', sessionRole }) {
  if (!appointments.length) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="No appointments yet"
        description="Appointments will appear here as soon as requests are created or scheduled."
      />
    )
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Appointment</th>
            {showRoleColumn !== 'none' && (
              <th>{sessionRole === 'LECTURER' ? 'Student' : sessionRole === 'STUDENT' ? 'Lecturer' : 'Participants'}</th>
            )}
            <th>Date &amp; time</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {appointments.map(a => {
            const slot = data.slots.find(x => Number(x.id) === Number(a.slotId))
            const lecturerId = a.lecturerId ?? slot?.lecturerId
            const lecturer = data.lecturers.find(l => Number(l.id) === Number(lecturerId))
            const student = data.users.find(u => Number(u.id) === Number(a.studentId))
            const studentName = a.organizerName || student?.name || `Student #${a.studentId}`
            const lecturerName = lecturer?.name || (lecturerId ? `Lecturer #${lecturerId}` : 'Lecturer')

            return (
              <tr key={a.id}>
                <td>
                  <b>#{a.id} · {a.type || 'Individual'}</b>
                  <small title={a.reason}>{a.reason || 'Academic consultation'}</small>
                </td>
                {showRoleColumn !== 'none' && (
                  <td>
                    {sessionRole === 'LECTURER' ? (
                      <b>{studentName}</b>
                    ) : sessionRole === 'STUDENT' ? (
                      <>
                        <b>{lecturerName}</b>
                        {lecturer?.department && <small>{lecturer.department}</small>}
                      </>
                    ) : (
                      <>
                        <b>{studentName}</b>
                        <small>with {lecturerName}</small>
                      </>
                    )}
                  </td>
                )}
                <td>
                  <b>{slot ? `${slot.date}` : 'Slot unavailable'}</b>
                  {slot && <small>{slot.start}–{slot.end} · {slot.mode}</small>}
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

export function WorkspaceSkeleton({ message }) {
  return (
    <div className="skeleton-shell" aria-busy="true" aria-label="Loading workspace">
      <div className="skeleton-box" style={{ height: 112, marginBottom: 22 }} />
      <div className="stats-grid" style={{ marginBottom: 22 }}>
        <div className="skeleton-box" style={{ height: 120 }} />
        <div className="skeleton-box" style={{ height: 120 }} />
        <div className="skeleton-box" style={{ height: 120 }} />
        <div className="skeleton-box" style={{ height: 120 }} />
      </div>
      <div className="dashboard-grid">
        <div className="skeleton-box" style={{ height: 280 }} />
        <div className="skeleton-box" style={{ height: 280 }} />
      </div>
      {message && (
        <p className="muted" style={{ textAlign: 'center', marginTop: 20 }}>
          {message}
        </p>
      )}
    </div>
  )
}
