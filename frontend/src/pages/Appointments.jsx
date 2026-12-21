import React, { useState } from 'react'
import toast from 'react-hot-toast'
import { CalendarDays, Check, Search, X } from 'lucide-react'
import { EmptyState, PageIntro, Status } from '../components/UI'

export default function Appointments({ data, session, onUpdate }) {
  const [note, setNote] = useState({})
  const [updatingId, setUpdatingId] = useState(null)
  const [cancellationTarget, setCancellationTarget] = useState(null)
  const [cancellationReason, setCancellationReason] = useState('')
  const [updateError, setUpdateError] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [query, setQuery] = useState('')

  const list = data.appointments.filter(a =>
    session.role === 'ADMIN' ||
    (
      session.role === 'STUDENT'
        ? Number(a.studentId) === Number(session.id)
        : data.slots.some(
            s => Number(s.id) === Number(a.slotId) && Number(s.lecturerId) === Number(session.id)
          )
    )
  )

  const filteredList = list.filter(a => {
    if (statusFilter !== 'ALL' && a.status !== statusFilter) return false
    if (!query.trim()) return true
    const q = query.toLowerCase()
    const slot = data.slots.find(s => Number(s.id) === Number(a.slotId))
    const student = data.users.find(u => Number(u.id) === Number(a.studentId))
    const lecturer = data.lecturers.find(l => Number(l.id) === Number(a.lecturerId ?? slot?.lecturerId))
    return (
      String(a.id).includes(q) ||
      (a.reason || '').toLowerCase().includes(q) ||
      (a.organizerName || student?.name || '').toLowerCase().includes(q) ||
      (lecturer?.name || '').toLowerCase().includes(q) ||
      (slot?.date || '').includes(q)
    )
  })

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
        toast.success('Appointment cancelled.')
      } else if (status === 'APPROVED') {
        toast.success('Appointment approved.')
      } else if (status === 'REJECTED') {
        toast.success('Appointment declined.')
      }
    } catch (error) {
      setUpdateError(error.message || 'Could not update appointment.')
    } finally {
      setUpdatingId(null)
    }
  }

  const sortedList = filteredList.slice().reverse()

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
        description="View appointment details, filter by status, manage requests, and track updates."
      />

      <div className="filters">
        <div className="searchbox">
          <Search size={18} />
          <input
            placeholder="Search by ID, person, date, or reason..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            aria-label="Search appointments"
          />
        </div>

        <div className="filter-tabs" role="group" aria-label="Filter appointments by status">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'].map(status => (
            <button
              key={status}
              type="button"
              className={`filter-tab ${statusFilter === status ? 'active' : ''}`}
              onClick={() => setStatusFilter(status)}
            >
              {status === 'ALL' ? 'All' : status.charAt(0) + status.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {updateError && !cancellationTarget && (
        <div className="alert error" role="alert">{updateError}</div>
      )}

      {!sortedList.length ? (
        <section className="panel">
          <EmptyState
            icon={CalendarDays}
            title="No appointments found"
            description={
              list.length
                ? 'No appointments match your current search or status filter.'
                : 'No appointment requests have been recorded yet.'
            }
          />
        </section>
      ) : (
        <div className="appointment-list">
          {sortedList.map(a => {
            const slot = data.slots.find(s => Number(s.id) === Number(a.slotId))
            const student = data.users.find(u => Number(u.id) === Number(a.studentId))
            const lecturer = data.lecturers.find(
              l => Number(l.id) === Number(a.lecturerId ?? slot?.lecturerId)
            )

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
                      <b>{a.organizerName || student?.name || `Student #${a.studentId}`}</b>
                    </div>
                  )}

                  {session.role !== 'LECTURER' && lecturer && (
                    <div>
                      <small>Lecturer</small>
                      <b>{lecturer.name}</b>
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
                          placeholder="Add guidance, room updates, or feedback (optional)"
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
                          type="button"
                          className="primary"
                          disabled={updatingId !== null}
                          onClick={() => handleUpdate(a.id, 'APPROVED')}
                        >
                          <Check size={16} /> {updatingId === a.id ? 'Updating...' : 'Approve'}
                        </button>

                        <button
                          type="button"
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
                        type="button"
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
              <X size={18} />
            </button>

            <div className="cancel-dialog-icon"><CalendarDays size={22} /></div>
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
                  className="danger danger-solid"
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
