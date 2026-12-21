import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BellRing,
  Building2,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UsersRound,
  Video,
  X
} from 'lucide-react'

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return (
    <div className="landing-page">
      <header className="landing-header">
        <div className="landing-nav-wrap">
          <a className="landing-brand" href="#home" onClick={closeMenu} aria-label="LAMS home">
            <span className="landing-brand-icon">
              <GraduationCap size={22} />
            </span>
            <span>
              <b>LAMS</b>
              <small>Lecturer Appointment System</small>
            </span>
          </a>

          <button
            className="landing-menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(open => !open)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <nav className={`landing-nav${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
            <a href="#features" onClick={closeMenu}>Features</a>
            <a href="#how-it-works" onClick={closeMenu}>How It Works</a>
            <a href="#benefits" onClick={closeMenu}>Benefits</a>
            <a href="#contact" onClick={closeMenu}>Contact</a>
            <div className="landing-nav-actions">
              <Link className="landing-signin" to="/login" onClick={closeMenu}>
                Sign In
              </Link>
              <Link className="landing-register" to="/register" onClick={closeMenu}>
                Get Started <ArrowRight size={15} />
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <main>
        <section className="landing-hero" id="home">
          <div className="landing-hero-grid-bg" aria-hidden="true" />
          <div className="landing-hero-inner">
            <div className="landing-hero-copy">
              <span className="landing-pill">
                <Sparkles size={14} />
                University Academic Scheduling Platform
              </span>
              <h1>
                Smarter Lecturer Appointments for{' '}
                <span className="landing-hero-accent">Modern Campuses.</span>
              </h1>
              <p>
                LAMS replaces scattered emails and office-door waitlists with one structured,
                transparent scheduling portal for students, lecturers, and department administrators.
              </p>

              <div className="landing-hero-actions">
                <Link className="primary" to="/register">
                  Create Free Account <ArrowRight size={17} />
                </Link>
                <Link className="secondary" to="/login">
                  Sign In to Portal
                </Link>
              </div>

              <div className="landing-trust-row">
                <span><CheckCircle2 size={16} /> Student &amp; Lecturer Portals</span>
                <span><CheckCircle2 size={16} /> 90-Day Recurring Office Hours</span>
                <span><CheckCircle2 size={16} /> Instant Status Updates</span>
              </div>
            </div>

            <div className="landing-hero-visual" aria-label="Preview of LAMS appointment scheduling interface">
              <div className="landing-float-card landing-float-top">
                <span className="landing-float-icon teal"><CheckCircle2 size={16} /></span>
                <div>
                  <b>Slot Confirmed</b>
                  <small>Room B204 · 09:00 AM</small>
                </div>
              </div>

              <div className="landing-mockup">
                <div className="landing-mockup-chrome">
                  <div className="landing-chrome-dots" aria-hidden="true">
                    <span /><span /><span />
                  </div>
                  <span className="landing-chrome-url">portal.lams.lk / schedule</span>
                  <span className="tag teal">Live Portal</span>
                </div>

                <div className="landing-mockup-head">
                  <div className="landing-mockup-title">
                    <span className="landing-mockup-icon">
                      <CalendarDays size={20} />
                    </span>
                    <div>
                      <b>Academic Consultation Board</b>
                      <small>Department office hours &amp; online sessions</small>
                    </div>
                  </div>
                </div>

                <div className="landing-week-strip" aria-hidden="true">
                  <div className="landing-week-day"><span>Mon</span><b>4 slots</b></div>
                  <div className="landing-week-day active"><span>Tue</span><b>6 slots</b></div>
                  <div className="landing-week-day"><span>Wed</span><b>3 slots</b></div>
                  <div className="landing-week-day"><span>Thu</span><b>5 slots</b></div>
                  <div className="landing-week-day"><span>Fri</span><b>2 slots</b></div>
                </div>

                <div className="landing-mockup-list">
                  <div className="landing-mockup-item">
                    <div className="landing-mockup-person">
                      <span className="landing-mini-avatar">KS</span>
                      <div>
                        <b>Project Proposal Review</b>
                        <small>Dr. Kasun Silva · Room B204 · 09:00–09:20</small>
                      </div>
                    </div>
                    <span className="status approved">APPROVED</span>
                  </div>

                  <div className="landing-mockup-item">
                    <div className="landing-mockup-person">
                      <span className="landing-mini-avatar teal">TJ</span>
                      <div>
                        <b>Research Topic Consultation</b>
                        <small>Dr. Tharushi Jayawardena · Online · 13:00–13:30</small>
                      </div>
                    </div>
                    <span className="status pending">PENDING</span>
                  </div>

                  <div className="landing-mockup-item">
                    <div className="landing-mockup-person">
                      <span className="landing-mini-avatar navy">NP</span>
                      <div>
                        <b>Assignment Feedback Session</b>
                        <small>Mr. Nuwan Perera · Mathematics · 11:00–11:20</small>
                      </div>
                    </div>
                    <span className="tag">2 spaces open</span>
                  </div>
                </div>

                <div className="landing-mockup-footer">
                  <div><Video size={14} /> Physical &amp; Online consultation modes</div>
                  <span><Clock size={14} /> 90-day calendar</span>
                </div>
              </div>

              <div className="landing-float-card landing-float-bottom">
                <span className="landing-float-icon blue"><BellRing size={16} /></span>
                <div>
                  <b>Real-Time Notification</b>
                  <small>Lecturer note attached to #101</small>
                </div>
              </div>
            </div>
          </div>

          <div className="landing-metrics-bar">
            <div className="landing-metric-item">
              <Layers size={18} />
              <div>
                <b>3 Dedicated Portals</b>
                <small>Student, Lecturer &amp; Admin</small>
              </div>
            </div>
            <div className="landing-metric-item">
              <CalendarClock size={18} />
              <div>
                <b>90-Day Horizon</b>
                <small>Recurring weekly templates</small>
              </div>
            </div>
            <div className="landing-metric-item">
              <Video size={18} />
              <div>
                <b>Hybrid Ready</b>
                <small>In-person rooms &amp; online links</small>
              </div>
            </div>
            <div className="landing-metric-item">
              <ShieldCheck size={18} />
              <div>
                <b>Structured Governance</b>
                <small>Clear approvals &amp; audit trail</small>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-section" id="features">
          <div className="landing-section-head">
            <span className="eyebrow">PLATFORM CAPABILITIES</span>
            <h2>Built for purposeful academic collaboration.</h2>
            <p>
              Every tool in LAMS is designed to remove scheduling friction and keep
              consultations transparent for students, faculty, and administration.
            </p>
          </div>

          <div className="landing-features-grid">
            <article className="landing-feature-card">
              <span className="landing-feature-icon"><CalendarCheck2 size={22} /></span>
              <h3>Effortless Booking</h3>
              <p>
                Browse faculty by department, inspect open consultation slots, and submit
                individual or group meeting requests in seconds.
              </p>
              <span className="landing-feature-tag">Directory &amp; Slots</span>
            </article>

            <article className="landing-feature-card">
              <span className="landing-feature-icon teal"><CalendarClock size={22} /></span>
              <h3>Recurring Availability</h3>
              <p>
                Lecturers define weekly office hours once, apply date-specific overrides,
                and customize individual slots without disrupting future weeks.
              </p>
              <span className="landing-feature-tag">Smart Calendar</span>
            </article>

            <article className="landing-feature-card">
              <span className="landing-feature-icon"><BellRing size={22} /></span>
              <h3>Timely Notifications</h3>
              <p>
                Instant in-app notifications alert students and lecturers when requests are
                submitted, approved, declined, or cancelled with reasons.
              </p>
              <span className="landing-feature-tag">Live Alerts</span>
            </article>

            <article className="landing-feature-card">
              <span className="landing-feature-icon teal"><ShieldCheck size={22} /></span>
              <h3>Role-Based Governance</h3>
              <p>
                Dedicated workspaces for Students, Lecturers, and Administrators ensure
                each user sees the right controls and oversight tools.
              </p>
              <span className="landing-feature-tag">Campus Security</span>
            </article>
          </div>
        </section>

        <section className="landing-section-bg" id="how-it-works">
          <div className="landing-section">
            <div className="landing-section-head">
              <span className="eyebrow">HOW IT WORKS</span>
              <h2>From discovery to confirmed meeting in three steps.</h2>
              <p>A predictable workflow keeps students and faculty aligned before every session.</p>
            </div>

            <div className="landing-steps-grid">
              <article className="landing-step-card">
                <span className="landing-step-num">01</span>
                <span className="landing-feature-icon"><UsersRound size={22} /></span>
                <h3>Find Your Lecturer</h3>
                <p>
                  Search the faculty directory by name or academic department to view research
                  areas, office locations, and consultation availability.
                </p>
              </article>

              <article className="landing-step-card">
                <span className="landing-step-num">02</span>
                <span className="landing-feature-icon teal"><CalendarDays size={22} /></span>
                <h3>Select an Open Slot</h3>
                <p>
                  Pick a date, choose a Physical or Online slot with open capacity, specify the
                  meeting type, and share your consultation agenda.
                </p>
              </article>

              <article className="landing-step-card">
                <span className="landing-step-num">03</span>
                <span className="landing-feature-icon"><UserCheck size={22} /></span>
                <h3>Confirm &amp; Stay Updated</h3>
                <p>
                  Lecturers review requests with optional guidance notes, while both parties
                  receive clear notifications for every status update.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="landing-section" id="benefits">
          <div className="landing-section-head">
            <span className="eyebrow">DESIGNED FOR CAMPUS ROLES</span>
            <h2>Clear value for both students and lecturers.</h2>
            <p>Tailored workflows support academic mentoring, thesis supervision, and office hours.</p>
          </div>

          <div className="landing-benefits-grid">
            <article className="landing-benefit-card student">
              <div className="landing-benefit-head">
                <span className="tag">For Students</span>
                <GraduationCap size={20} />
              </div>
              <h3>Book consultations with clarity</h3>
              <p>No more waiting outside offices or chasing scattered email threads.</p>
              <ul className="landing-benefit-list">
                <li><CheckCircle2 size={18} /> Discover lecturers across departments with real-time slot capacity</li>
                <li><CheckCircle2 size={18} /> Choose between Physical campus rooms and Online meetings</li>
                <li><CheckCircle2 size={18} /> Track Pending, Approved, and Cancelled requests in one dashboard</li>
                <li><CheckCircle2 size={18} /> Receive lecturer notes and meeting instructions automatically</li>
              </ul>
              <Link className="landing-benefit-link" to="/register">
                Register as a Student <ArrowRight size={15} />
              </Link>
            </article>

            <article className="landing-benefit-card lecturer">
              <div className="landing-benefit-head">
                <span className="tag teal">For Lecturers</span>
                <UserCheck size={20} />
              </div>
              <h3>Protect your focus and manage office hours</h3>
              <p>Set clear boundaries while staying accessible to students who need guidance.</p>
              <ul className="landing-benefit-list">
                <li><CheckCircle2 size={18} /> Configure repeating weekly hours across a 90-day horizon</li>
                <li><CheckCircle2 size={18} /> Add one-time date exceptions for conferences or busy weeks</li>
                <li><CheckCircle2 size={18} /> Approve or decline requests with helpful guidance notes</li>
                <li><CheckCircle2 size={18} /> Monitor booked vs. open capacity across every upcoming slot</li>
              </ul>
              <Link className="landing-benefit-link teal" to="/register">
                Register as a Lecturer <ArrowRight size={15} />
              </Link>
            </article>
          </div>
        </section>

        <section className="landing-cta-box">
          <div className="landing-cta-glow" aria-hidden="true" />
          <div>
            <span className="eyebrow light">READY TO GET STARTED?</span>
            <h2>Bring clarity to your university’s academic consultations.</h2>
            <p>Sign in with your campus credentials or register a new student or lecturer account.</p>
          </div>
          <div className="landing-cta-actions">
            <Link className="primary" to="/register">
              Create an Account <ArrowRight size={17} />
            </Link>
            <Link className="secondary" to="/login">
              Sign In
            </Link>
          </div>
        </section>
      </main>

      <footer className="landing-footer" id="contact">
        <div className="landing-footer-grid">
          <div>
            <a className="landing-brand landing-footer-brand" href="#home">
              <span className="landing-brand-icon">
                <GraduationCap size={22} />
              </span>
              <span>
                <b>LAMS</b>
                <small>Lecturer Appointment Management System</small>
              </span>
            </a>
            <p className="landing-footer-desc">
              A unified university platform for scheduling academic consultations, managing
              faculty office hours, and supporting student success.
            </p>
          </div>

          <div>
            <h4>Platform</h4>
            <div className="landing-footer-links">
              <a href="#features">Features</a>
              <a href="#how-it-works">How It Works</a>
              <a href="#benefits">Benefits</a>
              <Link to="/login">Sign In</Link>
              <Link to="/register">Register</Link>
            </div>
          </div>

          <div>
            <h4>Academic Support &amp; Contact</h4>
            <div className="landing-contact-list">
              <div><Mail size={16} /> <span>support@lams.lk</span></div>
              <div><Phone size={16} /> <span>+94 11 265 0301</span></div>
              <div><Building2 size={16} /> <span>Academic Services Centre</span></div>
              <div><MapPin size={16} /> <span>University Campus · Mon–Fri, 08:30–16:30</span></div>
            </div>
          </div>
        </div>

        <div className="landing-footer-bottom">
          <span>© {new Date().getFullYear()} LAMS — Lecturer Appointment Management System.</span>
          <span>Built for university academic excellence.</span>
        </div>
      </footer>
    </div>
  )
}
