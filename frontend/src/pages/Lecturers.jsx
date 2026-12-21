import React, { useState } from 'react'
import toast from 'react-hot-toast'
import { ArrowRight, CalendarDays, Mail, MapPin, Search, Users, Video, X } from 'lucide-react'
import { EmptyState, PageIntro } from '../components/UI'

export default function Lecturers({ data, session, onBook }) {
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
      l.department.toLowerCase().includes(query.toLowerCase()) ||
      (l.bio || '').toLowerCase().includes(query.toLowerCase())
    ) &&
    (department === 'All' || l.department === department)
  )

  const slots = data.slots.filter(s =>
    Number(s.lecturerId) === Number(selected?.id) &&
    s.date === selectedDate &&
    s.active &&
    s.booked < s.capacity
  )

  const selectedSlotObj = slots.find(s => String(s.id) === String(slot))

  return (
    <>
      <PageIntro
        eyebrow="FACULTY DIRECTORY"
        title="Find your lecturer"
        description="Browse lecturer profiles, choose a consultation date, and request an open appointment slot."
      />

      <div className="filters">
        <div className="searchbox">
          <Search size={18} />
          <input
            placeholder="Search by lecturer name, department, or research interest..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            aria-label="Search lecturers"
          />
        </div>

        <select
          value={department}
          onChange={e => setDepartment(e.target.value)}
          aria-label="Filter by department"
        >
          <option value="All">All departments</option>
          {data.departments.map(d => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      {list.length ? (
        <div className="lecturer-grid">
          {list.map(l => {
            const openSlots = data.slots.filter(
              s => Number(s.lecturerId) === Number(l.id) && s.active && s.booked < s.capacity && s.date >= minDate
            ).length

            return (
              <article className="lecturer-card" key={l.id}>
                <div className="lecturer-card-top">
                  <div className="lecturer-avatar">
                    {l.name.split(' ').filter(Boolean).slice(-1)[0]?.[0] || 'L'}
                  </div>
                  <span className="tag">{l.department}</span>
                </div>

                <h3>{l.name}</h3>
                <p className="lecturer-title">{l.title || 'Academic Faculty'}</p>
                <p className="lecturer-bio">{l.bio || 'Available for academic consultations and student guidance.'}</p>

                <div className="lecturer-meta">
                  <div className="lecturer-meta-row">
                    <Mail size={14} />
                    <span>{l.email}</span>
                  </div>
                  <div className="lecturer-meta-row">
                    <CalendarDays size={14} />
                    <span>{openSlots} upcoming {openSlots === 1 ? 'slot' : 'slots'} available</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="primary full"
                  onClick={() => {
                    setSelected(l)
                    setSelectedDate('')
                    setSlot('')
                    setReason('')
                    setType('Individual')
                  }}
                >
                  View available times <ArrowRight size={16} />
                </button>
              </article>
            )
          })}
        </div>
      ) : (
        <section className="panel">
          <EmptyState
            icon={Users}
            title="No lecturers found"
            description="Try clearing your search query or selecting a different department filter."
          />
        </section>
      )}

      {selected && (
        <div
          className="modal-backdrop"
          onClick={() => !submitting && setSelected(null)}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="book-appointment-title"
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              className="close"
              disabled={submitting}
              onClick={() => setSelected(null)}
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <span className="eyebrow">BOOK AN APPOINTMENT</span>
            <h2 id="book-appointment-title">{selected.name}</h2>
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
                <option value="">
                  {selectedDate ? 'Choose an available slot' : 'Select a date first'}
                </option>
                {slots.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.date} · {s.start}–{s.end} · {s.mode} · {s.capacity - s.booked} spaces
                  </option>
                ))}
              </select>
            </label>

            {selectedDate && !slots.length && (
              <div className="alert info" style={{ margin: 0 }}>
                No available time slots for this lecturer on {selectedDate}. Try another date.
              </div>
            )}

            {selectedSlotObj && (
              <div className="mini-item" style={{ background: 'var(--teal-soft)', borderColor: 'var(--teal-border)' }}>
                <div className="mini-item-main">
                  <b>
                    {selectedSlotObj.mode === 'Online' ? <Video size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} /> : <MapPin size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />}
                    {selectedSlotObj.mode} · {selectedSlotObj.location}
                  </b>
                  <small>{selectedSlotObj.capacity - selectedSlotObj.booked} of {selectedSlotObj.capacity} spaces remaining</small>
                </div>
                <span className="tag teal">{selectedSlotObj.start}–{selectedSlotObj.end}</span>
              </div>
            )}

            <label>
              Appointment type
              <select
                value={type}
                onChange={e => setType(e.target.value)}
              >
                <option value="Individual">Individual</option>
                <option value="Group">Group</option>
              </select>
            </label>

            <label>
              Reason for meeting
              <textarea
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="Briefly explain what you would like to discuss during the session."
              />
            </label>

            <button
              type="button"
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
              {submitting ? 'Submitting request...' : 'Submit appointment request'}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
