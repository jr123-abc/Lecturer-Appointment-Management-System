import React, { useEffect, useState } from 'react'
import { CalendarDays, Plus, X } from 'lucide-react'
import { getRecurringSchedule } from '../api'
import { PageIntro } from '../components/UI'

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

export default function Availability({
  data,
  session,
  onSaveWeekly,
  onSaveException,
  onRemoveException,
  onSaveSlot,
  onRefresh
}) {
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
    .filter(slot => Number(slot.lecturerId) === Number(session.id) && slot.active && slot.date >= localDateString(new Date()))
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
        <div className="panel empty">Loading your availability schedule...</div>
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
                          {[10, 15, 20, 30, 45, 60].map(minutes => (
                            <option value={minutes} key={minutes}>{minutes} minutes</option>
                          ))}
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
                  <button className="primary" type="submit" disabled={savingWeekly}>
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
                      <select
                        value={exceptionForm.type}
                        onChange={event => setExceptionForm(current => ({
                          ...current,
                          type: event.target.value,
                          ranges: event.target.value === 'UNAVAILABLE'
                            ? []
                            : current.ranges.length ? current.ranges : [{ start: '09:00', end: '10:00' }]
                        }))}
                      >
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
                              <input
                                type="time"
                                value={range.start}
                                onChange={event => updateExceptionRange(index, 'start', event.target.value)}
                                required
                              />
                            </label>
                            <label>
                              <span>Until</span>
                              <input
                                type="time"
                                value={range.end}
                                onChange={event => updateExceptionRange(index, 'end', event.target.value)}
                                required
                              />
                            </label>
                            <button
                              type="button"
                              className="remove-range"
                              aria-label="Remove one-time range"
                              onClick={() => removeExceptionRange(index)}
                            >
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
                    <button className="primary" type="submit" disabled={savingException || !weekly.weeklyRanges.length}>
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
                            <b>
                              {exception.type === 'UNAVAILABLE'
                                ? 'Unavailable'
                                : exception.type === 'REPLACE'
                                  ? 'Replaced weekly times'
                                  : 'Extra availability'}
                            </b>
                            {exception.ranges?.length
                              ? <small>{exception.ranges.map(range => `${range.start}–${range.end}`).join(', ')}</small>
                              : <small>No appointment times</small>}
                          </div>
                          <button
                            type="button"
                            className="text-btn"
                            disabled={removingDate === exception.date}
                            onClick={() => removeException(exception.date)}
                          >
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
                      onChange={event => setSlotDateFilter(event.target.value)}
                    />
                    {slotDateFilter && <small>{formatAvailabilityDate(slotDateFilter)}</small>}
                  </label>
                  {slotDateFilter && (
                    <button
                      type="button"
                      className="text-btn clear-slot-date"
                      onClick={() => setSlotDateFilter('')}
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
                    <button
                      type="button"
                      className="close"
                      disabled={savingSlot}
                      onClick={() => setEditingSlot(null)}
                      aria-label="Close"
                    >
                      <X size={18} />
                    </button>
                    <span className="eyebrow">INDIVIDUAL OVERRIDE</span>
                    <h2>Customize this slot</h2>
                    <p className="muted">
                      Changes apply only to {formatAvailabilityDate(editingSlot.date)}, {editingSlot.start}. Weekly defaults stay unchanged.
                    </p>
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
                      <select
                        value={slotForm.mode}
                        onChange={event => setSlotForm(current => ({ ...current, mode: event.target.value }))}
                      >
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
                    <div className="availability-actions">
                      <button type="button" className="secondary" disabled={savingSlot} onClick={() => setEditingSlot(null)}>
                        Cancel
                      </button>
                      <button className="primary" type="submit" disabled={savingSlot}>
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
