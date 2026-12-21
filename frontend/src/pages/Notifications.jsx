import React, { useState } from 'react'
import { Bell, ChevronDown, X } from 'lucide-react'
import { EmptyState, PageIntro, Status } from '../components/UI'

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

export default function Notifications({ data, session, onRead }) {
  const [selected, setSelected] = useState(null)
  const [markingRead, setMarkingRead] = useState(false)
  const [readError, setReadError] = useState('')
  const [filter, setFilter] = useState('ALL')

  const allItems = data.notifications
    .filter(n => Number(n.userId) === Number(session.id))
    .slice()
    .reverse()

  const items = filter === 'UNREAD' ? allItems.filter(n => !n.read) : allItems
  const unreadCount = allItems.filter(n => !n.read).length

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
    ? data.lecturers.find(lecturer => Number(lecturer.id) === Number(linkedAppointment.lecturerId ?? linkedSlot?.lecturerId))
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
        action={
          <div className="filter-tabs" role="group" aria-label="Filter notifications">
            <button
              type="button"
              className={`filter-tab ${filter === 'ALL' ? 'active' : ''}`}
              onClick={() => setFilter('ALL')}
            >
              All ({allItems.length})
            </button>
            <button
              type="button"
              className={`filter-tab ${filter === 'UNREAD' ? 'active' : ''}`}
              onClick={() => setFilter('UNREAD')}
            >
              Unread ({unreadCount})
            </button>
          </div>
        }
      />

      <section className="panel">
        {items.length ? (
          <div className="notification-list">
            {items.map(n => (
              <button
                type="button"
                className={`notification ${n.read ? '' : 'unread'}`}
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
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Bell}
            title={filter === 'UNREAD' ? 'No unread notifications' : 'You have no notifications'}
            description={
              filter === 'UNREAD'
                ? 'Every notification has been read.'
                : 'Appointment updates and status changes will appear here.'
            }
          />
        )}
      </section>

      {selected && (
        <div className="modal-backdrop" onClick={closeDetails}>
          <section
            className="modal notification-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notification-details-title"
            onClick={event => event.stopPropagation()}
          >
            <button className="close" type="button" onClick={closeDetails} aria-label="Close notification details">
              <X size={18} />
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

            {readError && <div className="alert error">{readError}</div>}

            <section className="notification-full-message">
              <h3>Message</h3>
              <p>{selected.message}</p>
            </section>

            {linkedAppointment && (
              <section className="notification-appointment-details">
                <div className="notification-appointment-heading">
                  <h3>Related appointment</h3>
                  <Status value={linkedAppointment.status} />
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
