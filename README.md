# Lecturer Appointment Management System (LAMS)

## 1. Project Overview

The Lecturer Appointment Management System (LAMS) is a web-based application developed to simplify and manage appointment scheduling between university students and lecturers.

The system provides separate functionalities for students, lecturers, and administrators to manage appointments and related academic activities efficiently.

## 2. User Roles

- **Student:** Register, view lecturer profiles, book appointments, cancel appointments, and view appointment history.
- **Lecturer:** Manage profiles, configure recurring weekly availability and date-specific exceptions, approve or reject appointment requests, and manage appointments.
- **Administrator:** Manage student and lecturer accounts, departments, faculties, and system activities.

Lecturers can define multiple available time ranges for each day of the week. The system generates bookable appointment slots for a rolling 90-day window. One-time date changes can mark a date unavailable, replace its usual ranges, or add extra availability without changing the weekly schedule. Schedule changes that would affect booked slots are rejected.

## 3. Main Features

- User Authentication and Authorization
- Student Management
- Lecturer Management
- Appointment Booking and Cancellation
- Lecturer Availability Management
- Group Appointment Support
- Notification Management
- Administrator Dashboard
- Audit Logging

## 4. Technologies Used

### Frontend
- React.js
- JavaScript
- HTML
- CSS

### Backend
- Java
- Spring Boot
- REST APIs

### Database
- MongoDB

### Tools
- Visual Studio Code
- Git and GitHub
- Postman
- Vercel

## 5. Project Structure

```text
Lecturer-Appointment-Management-System/
│
├── frontend/
├── backend/
├── database/
└── README.md
```

## 6. Installation and Setup

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

### Backend Setup

Backend configuration and execution instructions will be updated according to the implemented Spring Boot project.

### Email delivery

Account verification, password reset, and appointment notifications are sent by the backend mail service. Configure SMTP through Spring Boot environment variables before starting the backend:

```text
SPRING_MAIL_HOST=<SMTP host>
SPRING_MAIL_PORT=587
SPRING_MAIL_USERNAME=<SMTP username>
SPRING_MAIL_PASSWORD=<SMTP password>
SPRING_MAIL_PROPERTIES_MAIL_SMTP_AUTH=true
SPRING_MAIL_PROPERTIES_MAIL_SMTP_STARTTLS_ENABLE=true
MAIL_FROM=<verified sender address>
FRONTEND_URL=<public frontend URL>
```

Keep SMTP credentials in environment variables or a local, untracked configuration file; do not commit them. Without SMTP configuration, development emails are written to the backend log and are not delivered.

## 7. Team Responsibilities

| Member | Responsibilities |
|---|---|
| Member 1 | Frontend, Integration, Testing and Deployment |
| Member 2 | Authentication, Student Management and Appointment Backend |
| Member 3 | Lecturer Management, Availability and Admin Backend |

## 8. Deployment

The React frontend will be deployed using Vercel.

