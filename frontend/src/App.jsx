import React, { useEffect, useState } from 'react'
import toast, { Toaster } from 'react-hot-toast'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import {
  getData,
  login,
  bookAppointment,
  updateAppointment,
  markNotificationRead,
  updateProfile,
  saveWeeklyAvailability,
  saveDateOverride,
  removeDateOverride,
  updateSlot,
  registerAccount,
  forgotPassword,
  verifyEmail,
  resetPassword
} from './api'
import Layout from './components/Layout'
import { WorkspaceSkeleton } from './components/UI'
import LandingPage from './pages/LandingPage'
import AuthPages from './pages/AuthPages'
import Dashboard from './pages/Dashboard'
import Lecturers from './pages/Lecturers'
import Appointments from './pages/Appointments'
import Availability from './pages/Availability'
import Notifications from './pages/Notifications'
import Profile from './pages/Profile'
import { UsersPage, AuditPage } from './pages/AdminPages'

function App() {
  const [session, setSession] = useState(() =>
    JSON.parse(localStorage.getItem('lams_session') || 'null')
  )
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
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
    navigate('/')
  }

  if (!session) {
    return (
      <>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              borderRadius: '12px',
              border: '1px solid #E2E8F0',
              color: '#172B4D',
              fontSize: '13.5px',
              boxShadow: '0 8px 24px rgba(20, 43, 74, 0.1)'
            }
          }}
        />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="*"
            element={
              <AuthPages
                onLogin={signIn}
                onRegister={registerAccount}
                onForgotPassword={forgotPassword}
                onVerifyEmail={verifyEmail}
                onResetPassword={resetPassword}
              />
            }
          />
        </Routes>
      </>
    )
  }

  if (!data) {
    return (
      <WorkspaceSkeleton message={error || 'Loading your workspace...'} />
    )
  }

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            borderRadius: '12px',
            border: '1px solid #E2E8F0',
            color: '#172B4D',
            fontSize: '13.5px',
            boxShadow: '0 8px 24px rgba(20, 43, 74, 0.1)'
          }
        }}
      />
      <Layout session={session} data={data} error={error} onSignOut={signOut}>
        <Routes>
          <Route path="/" element={<Dashboard session={session} data={data} />} />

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
      </Layout>
    </>
  )
}

export default App
