import React, { useState } from 'react'
import { ClipboardList, GraduationCap, Search, ShieldCheck, UserCheck, Users } from 'lucide-react'
import { EmptyState, PageIntro, Status } from '../components/UI'

export function UsersPage({ data }) {
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [deptFilter, setDeptFilter] = useState('ALL')

  const studentCount = data.users.filter(u => u.role === 'STUDENT').length
  const lecturerCount = data.users.filter(u => u.role === 'LECTURER').length
  const adminCount = data.users.filter(u => u.role === 'ADMIN').length

  const filtered = data.users.filter(u => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false
    if (deptFilter !== 'ALL' && u.department !== deptFilter) return false
    if (!query.trim()) return true
    const q = query.toLowerCase()
    return (
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.department || '').toLowerCase().includes(q) ||
      (u.studentNumber || '').toLowerCase().includes(q)
    )
  })

  return (
    <>
      <PageIntro
        eyebrow="ADMINISTRATION"
        title="User management"
        description="Overview of registered student, lecturer, and administrator accounts."
      />

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span>Total Accounts</span>
            <span className="stat-icon"><Users size={18} /></span>
          </div>
          <strong>{data.users.length}</strong>
          <small>All registered users</small>
        </div>

        <div className="stat-card accent-teal">
          <div className="stat-top">
            <span>Students</span>
            <span className="stat-icon"><GraduationCap size={18} /></span>
          </div>
          <strong>{studentCount}</strong>
          <small>Student accounts</small>
        </div>

        <div className="stat-card accent-green">
          <div className="stat-top">
            <span>Lecturers</span>
            <span className="stat-icon"><UserCheck size={18} /></span>
          </div>
          <strong>{lecturerCount}</strong>
          <small>Academic faculty</small>
        </div>

        <div className="stat-card accent-navy">
          <div className="stat-top">
            <span>Administrators</span>
            <span className="stat-icon"><ShieldCheck size={18} /></span>
          </div>
          <strong>{adminCount}</strong>
          <small>System operators</small>
        </div>
      </div>

      <div className="filters">
        <div className="searchbox">
          <Search size={18} />
          <input
            placeholder="Search by name, email, department, or student ID..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            aria-label="Search users"
          />
        </div>

        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} aria-label="Filter by role">
          <option value="ALL">All roles</option>
          <option value="STUDENT">Student</option>
          <option value="LECTURER">Lecturer</option>
          <option value="ADMIN">Administrator</option>
        </select>

        <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)} aria-label="Filter by department">
          <option value="ALL">All departments</option>
          {data.departments.map(d => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>Registered users</h3>
            <p>Showing {filtered.length} of {data.users.length} accounts in the system</p>
          </div>
          <span className="tag">USERS</span>
        </div>

        {filtered.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Academic Info</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map(u => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="avatar small">{u.name?.[0]?.toUpperCase() || 'U'}</span>
                        <b>{u.name}</b>
                      </div>
                    </td>
                    <td>{u.email}</td>
                    <td><Status value={u.role} /></td>
                    <td>{u.department || '—'}</td>
                    <td>
                      {u.studentNumber
                        ? `${u.studentNumber}${u.studyYear ? ` · Year ${u.studyYear}` : ''}`
                        : u.title || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Users}
            title="No users match your filters"
            description="Adjust the search query, role, or department filter to see registered accounts."
          />
        )}

        <p className="muted small-note">
          This page displays registered users from the connected directory. Creating,
          editing, disabling, or deleting accounts requires the corresponding backend endpoints.
        </p>
      </section>
    </>
  )
}

export function AuditPage() {
  return (
    <>
      <PageIntro
        eyebrow="SECURITY & COMPLIANCE"
        title="Audit logs"
        description="Administrative activity records and system event history."
      />

      <section className="panel">
        <EmptyState
          icon={ClipboardList}
          title="Audit log stream not yet connected"
          description="Audit log records are not available yet. Once the backend audit-log API endpoint is connected, system security and administrative activity will appear here automatically."
        />
      </section>
    </>
  )
}
