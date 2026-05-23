# School LMS PRD, Gap Analysis, and Implementation Plan

## 1. Purpose

Ye document existing `summary.md`, `school_lms_plan.txt`, aur current codebase analysis ke basis par School LMS ke liye Product Requirements Document (PRD) hai. Iska goal ye define karna hai ke existing University LMS ko school-focused LMS me convert/update karne ke liye kya-kya required hai, kis panel me kya functionality already available hai, kya missing hai, aur step-by-step implementation ka roadmap kya hoga.

Important rule:

- Existing extra modules remove nahi karne.
- Jo module school ke liye direct required nahi hai, usko optional/future/commented module ke taur par retain karna.
- Agar kisi feature ko UI se temporarily hide karna ho to code delete na kiya jaye; route/nav item comment ya feature flag ke through disable kiya jaye.

## 2. Current Codebase Summary

Current project ek multi-portal LMS hai:

- Frontend: React 18 + Vite
- Backend: Node.js + Express
- Database: MySQL
- Auth: JWT + OTP flow
- Realtime: Socket.io chat
- UI: Role-based dashboards

Main role router:

- `frontend/src/pages/Dashboard.jsx`

Backend entry point:

- `backend/server.js`

Auth middleware:

- `backend/middleware/auth.js`

Database config:

- `backend/config/database.js`

## 3. Existing Implemented Portals

Current frontend me ye portals implemented hain:

| Current Role | Current Portal | School LMS Status |
|---|---|---|
| `super_admin` | SuperAdminDashboard | Required, rename/context align as School Owner / Super Admin |
| `principal` | PrincipalDashboard | Required, align as Principal/HOD/Campus Head |
| `admin` | PrincipalDashboard | Keep as legacy/admin alias |
| `rector` | RectorDashboard | Extra university module, retain as optional/future |
| `bd_agent` | BDDashboard | Extra business module, retain as optional/future |
| `finance_manager` | FinanceDashboard | Required as Accountant/Finance Officer |
| `hr_manager` | HRDashboard | Useful for staff management, retain and school-align |
| `registrar` | RegistrarDashboard | Partially useful; school records/TC/transcripts equivalent |
| `admission_officer` | AdmissionsDashboard | Required for admission inquiries/applications |
| `exam_controller` | ExamsDashboard | Required for exam scheduling/results |
| `librarian` | LibraryDashboard | Required |
| `it_admin` | ITDashboard | Useful for system admin/audit/support |
| `lab_assistant` | LabAssistantDashboard | Optional; useful if school has labs |
| `teacher` | TeacherDashboard | Required; split responsibilities into Class Teacher and Subject Teacher |
| `student` | StudentDashboard | Required |

## 4. Target School LMS Panels

According to `school_lms_plan.txt`, target school hierarchy is:

1. Super Admin
2. Principal
3. Vice Principal
4. HOD
5. Class Teacher
6. Subject Teacher
7. Librarian
8. Accountant / Finance Officer
9. Receptionist / Front Desk
10. Student

Future optional:

- Parent Panel

Current code does not fully separate Vice Principal, HOD, Class Teacher, Subject Teacher, Receptionist, or Parent as dedicated portals. Ye main gap hai.

## 5. Target Organizational Hierarchy

```text
Super Admin / School Owner
  |
  +-- Principal
  |     |
  |     +-- Vice Principal
  |     |     +-- Discipline
  |     |     +-- Daily operations
  |     |     +-- Timetable/substitution
  |     |
  |     +-- HOD
  |     |     +-- Department teachers
  |     |     +-- Subject planning
  |     |     +-- Syllabus tracking
  |     |
  |     +-- Class Teacher
  |     |     +-- One class/section
  |     |     +-- Daily attendance
  |     |     +-- Class diary/homework
  |     |     +-- Parent communication
  |     |
  |     +-- Subject Teacher
  |           +-- Assigned subjects/classes
  |           +-- Assignments/quizzes
  |           +-- Marks entry
  |           +-- Study material
  |
  +-- Librarian
  +-- Accountant / Finance Officer
  +-- Receptionist / Front Desk
  +-- IT Admin
  +-- Students
  +-- Parents (Phase 2)
```

## 6. School Terminology Update Required

Existing code me university words use ho rahe hain. School version ke liye labels update karne honge:

| Existing Word | School Word |
|---|---|
| University | School |
| Campus | Branch / Campus |
| Department | Department / Wing |
| Program | Class Group / Academic Program |
| Course | Subject |
| Semester | Term / Session |
| Faculty | Teachers / Staff |
| Registrar | Records Office |
| Rector | Board / Director / Optional |
| BD Agent | Business/Admin Outreach / Optional |
| Lab Assistant | Lab Incharge |
| Admission Officer | Admission Office |
| Finance Manager | Accountant / Finance Officer |

Implementation note:

- First phase me labels/UI text update karna.
- Database table names immediately rename na karein; risk high hai.
- Backend API names bhi initially same rehne dein.
- User-facing labels ko school context me convert karein.

## 7. Current Architecture

```text
React Frontend
  |
  | Bearer JWT REST requests
  v
Express Backend
  |
  | mysql2/promise pool
  v
MySQL Database

Socket.io:
  - Chat
  - Typing events
  - User private rooms
```

## 8. Current Route Map

Frontend public routes:

- `/signin`
- `/signup`
- `/teacher/signin`
- `/verify-otp`
- `/apply`
- `/apply/:jobId`

Frontend protected routes:

- `/dashboard`
- `/teacher/dashboard`
- `/courses`
- `/analytics`
- `/assignments`
- `/pending-students`
- `/labs/:labId`
- `/chat`

School PRD update:

- Keep current routes.
- Add or map future school routes:
  - `/parent/dashboard`
  - `/reception/dashboard`
  - `/front-desk`
  - `/notices`
  - `/events`
  - `/discipline`
  - `/diary`
  - `/homework`

## 9. Authentication and Roles

Current roles in code:

- `super_admin`
- `principal`
- `admin`
- `rector`
- `bd_agent`
- `finance_manager`
- `hr_manager`
- `registrar`
- `admission_officer`
- `exam_controller`
- `librarian`
- `it_admin`
- `lab_assistant`
- `teacher`
- `student`

Required school roles to add:

- `vice_principal`
- `hod`
- `class_teacher`
- `subject_teacher`
- `receptionist`
- `parent`

Recommended approach:

1. Keep existing `teacher` role for backward compatibility.
2. Add `teacher_type` or `staff_role_detail` field:
   - `class_teacher`
   - `subject_teacher`
   - both
3. Add permissions table or role-permission mapping instead of only hardcoded role checks.
4. Add parent-child relation table for future parent panel.

## 10. Panel-Wise PRD and Gap Analysis

### 10.1 Super Admin Panel

Current implementation:

- Portal exists: `frontend/src/pages/superadmin/SuperAdminDashboard.jsx`
- Backend exists: `backend/api/superadmin.js`
- Can manage campuses, principals/HOD-like users, BD users, staff roles.
- Has reports section.

School requirements:

- School profile setup:
  - School name
  - Logo
  - Address
  - Contact
  - Academic year
  - Terms
  - School branches/campuses
- User management:
  - Create/edit/disable all roles
  - Reset password
  - Assign permissions
  - Lock/unlock panels
- Academic setup:
  - Classes
  - Sections
  - Subjects
  - Departments/wings
  - Subject-class mapping
- Policy setup:
  - Attendance policy
  - Grading scale
  - Fee structure
  - Notification settings
- Reports:
  - School-wide attendance
  - Results
  - Financial reports
  - Audit logs

Missing functionality:

- School profile settings page.
- Panel lock/unlock.
- Role permissions matrix.
- Academic year/term setup.
- Subject master setup separate from courses.
- Fee structure master.
- Grading policy master.
- Notification settings.
- Backup/restore UI.

Implementation steps:

1. Add school settings API and UI.
2. Add role/permission management.
3. Add academic year and term CRUD.
4. Add subject master CRUD.
5. Add grading policy CRUD.
6. Add fee structure CRUD.
7. Add audit log dashboard improvements.

Priority: High

### 10.2 Principal Panel

Current implementation:

- Portal exists: `frontend/src/pages/principal/PrincipalDashboard.jsx`
- Backend exists: `backend/api/principal.js`
- Supports teachers, students, classes, courses, pending approvals, labs, timetable, feedback, reports, payroll/leaves/expenses views.

School requirements:

- School academic and administrative head.
- Manage staff oversight.
- Approve admissions.
- Approve exam schedule/results.
- View class progress.
- View teacher performance.
- Manage announcements/events/holidays.
- Handle scholarship, suspension, TC/transfer certificate.

Missing functionality:

- Staff notice/warning system.
- Staff attendance oversight.
- Exam schedule approval flow.
- Result sheet approval flow.
- Syllabus completion tracking.
- Student discipline/suspension/expulsion workflow.
- TC/Transfer Certificate issuance.
- Scholarship approval.
- School-wide announcements.
- Event/holiday calendar.
- Principal dashboard currently has university/campus wording.

Implementation steps:

1. Rename UI labels to school context.
2. Add announcements/events/holiday module.
3. Add teacher performance report.
4. Add result approval workflow with exam controller.
5. Add discipline and TC module.
6. Add scholarship/concession approval linked with finance.
7. Add staff warning/notice records.

Priority: High

### 10.3 Vice Principal Panel

Current implementation:

- Dedicated role/portal does not exist.
- Some duties overlap with Principal, Exams, Timetable, HR.

School requirements:

- Daily school operations.
- Timetable and substitution.
- Student discipline.
- Staff coordination.
- Exam duty roster and seating coordination.

Missing functionality:

- `vice_principal` role.
- Dedicated dashboard.
- Substitute teacher assignment.
- Discipline case management.
- Detention/warning history.
- Staff meeting scheduler.
- Exam duty roster.

Implementation steps:

1. Add `vice_principal` role in backend auth and Dashboard router.
2. Create `VicePrincipalDashboard`.
3. Reuse timetable, discipline, staff, exams modules.
4. Add substitution table/API:
   - absent_teacher_id
   - substitute_teacher_id
   - class_id
   - subject_id
   - date
   - period
5. Add discipline records API/UI.
6. Add exam duty roster API/UI.

Priority: High

### 10.4 HOD Panel

Current implementation:

- HOD is mostly represented as `principal`/department head wording in Super Admin and Principal sections.
- Dedicated `hod` role does not exist separately.

School requirements:

- Department-specific academic incharge.
- Manage teachers of own department only.
- Review lesson plans.
- Track syllabus completion.
- Review exam papers and marking schemes.
- Request department resources.

Missing functionality:

- `hod` role.
- Department-scoped permissions.
- Lesson plan approval.
- Syllabus tracker.
- Paper review workflow.
- Department meeting records.
- Resource request workflow.

Implementation steps:

1. Add `hod` role and map to a new HOD dashboard or scoped Principal dashboard.
2. Add department_id to teachers/staff if missing.
3. Add lesson plan module.
4. Add syllabus/topic completion module.
5. Add paper review and marking scheme approval.
6. Add resource requests linked to library/lab/admin.

Priority: High

### 10.5 Class Teacher Panel

Current implementation:

- Teacher portal exists.
- Attendance, students, assignments, grades, class view exist.
- Class teacher is not separated from subject teacher.

School requirements:

- One class/section incharge.
- Daily attendance.
- Student profile and remarks.
- Parent communication.
- Class diary/homework.
- Class-level progress reports.
- Result slips compilation.

Missing functionality:

- `class_teacher` role or teacher subtype.
- Class diary module.
- Homework diary module.
- Parent communication.
- Student remarks/behavior notes.
- Class-level progress report.
- Attendance alerts for low attendance.
- Result slip generation.

Implementation steps:

1. Add teacher subtype: class teacher / subject teacher / both.
2. Assign class teacher to class/section.
3. Add class diary API/UI.
4. Add homework diary API/UI.
5. Add student remarks table/API.
6. Add parent messaging once parent panel exists.
7. Add attendance threshold alerts.
8. Add result slip PDF/print view.

Priority: High

### 10.6 Subject Teacher Panel

Current implementation:

- Teacher portal supports:
  - assigned courses/classes
  - assignments
  - submissions
  - grading
  - attendance
  - reports
  - timetable

School requirements:

- Study material upload.
- Lecture slides/notes.
- Homework/assignments.
- Quizzes.
- Marks entry.
- Syllabus progress.
- Lesson plan upload.
- Subject announcements.

Missing functionality:

- Study material repository.
- Online quiz builder.
- Lesson plan upload/approval.
- Syllabus topic tracker.
- Subject-specific announcements.
- Period-wise attendance toggle.

Implementation steps:

1. Rename courses to subjects in UI.
2. Add study material API/UI.
3. Add quiz module or extend assignments with type=`quiz`.
4. Add lesson plan table/API.
5. Add syllabus topics table/API.
6. Add subject announcement module.

Priority: High

### 10.7 Librarian Panel

Current implementation:

- Portal exists: `frontend/src/pages/library/LibraryDashboard.jsx`
- Backend exists: `backend/api/library.js`
- Supports books, members, issue/return style transactions, fines.

School requirements:

- Book add/update/delete.
- Categories.
- Availability.
- Damaged/lost books.
- Issue/return.
- Fine calculation.
- Reservations.
- Most issued/overdue/student history reports.

Missing functionality:

- Book categories master.
- Return action may need full workflow verification.
- Damaged/lost status.
- Reservation system.
- Student-wise borrowing history report.
- Most issued books report.
- Overdue books report.

Implementation steps:

1. Add category field/master.
2. Complete issue/return lifecycle.
3. Add reservation table/API/UI.
4. Add damaged/lost workflow.
5. Add reports page.

Priority: Medium

### 10.8 Accountant / Finance Officer Panel

Current implementation:

- Portal exists: `frontend/src/pages/finance/FinanceDashboard.jsx`
- Backend exists: `backend/api/finance.js`
- Supports challans, payroll, expenses, reports.

School requirements:

- Fee structure.
- Fee collection.
- Receipts.
- Outstanding fee list.
- Fee reminders.
- Scholarship/concession.
- Expenses.
- Payroll.
- Salary slips.
- Financial reports.

Missing functionality:

- Fee structure master by class/section/month/term.
- Scholarship/concession approval integration.
- Late fee rules.
- Receipt PDF/download.
- Salary slip PDF/download.
- Budget planning.
- Purchase request approval.

Implementation steps:

1. Add fee structure CRUD.
2. Add concession/scholarship workflow with principal approval.
3. Add late fee automation.
4. Add receipt PDF/print.
5. Add salary slip PDF/print.
6. Add purchase request module.
7. Add budget vs expense report.

Priority: High

### 10.9 Receptionist / Front Desk Panel

Current implementation:

- Dedicated role/portal does not exist.
- Admission pipeline can partially support inquiries.

School requirements:

- Visitor management.
- Visitor pass.
- Appointment scheduling.
- Student late arrival.
- Early leaving gate pass.
- Admission inquiries.
- Incoming call log.
- Lost and found.
- Notice board updates.

Missing functionality:

- `receptionist` role.
- Front desk dashboard.
- Visitor log.
- Gate pass module.
- Appointment scheduler.
- Call log.
- Lost/found.
- Admission inquiry quick form.

Implementation steps:

1. Add `receptionist` role.
2. Create `ReceptionDashboard`.
3. Add visitors table/API/UI.
4. Add gate pass table/API/UI.
5. Add appointments table/API/UI.
6. Add call logs and lost/found.
7. Link admission inquiries to admissions pipeline.

Priority: High

### 10.10 Student Panel

Current implementation:

- Portal exists: `frontend/src/pages/student/StudentDashboard.jsx`
- Supports dashboard, registration, assignments, timetable, labs, fees, attendance, results.

School requirements:

- Own dashboard.
- Attendance.
- Assignments/homework.
- Study material.
- Results/report cards.
- Timetable.
- Library records.
- Fee receipts.
- Communication.
- Complaints/feedback.

Missing functionality:

- Study material view if teacher uploads material.
- Homework/class diary view.
- Digital report card download.
- Library issued books/reservations in student portal.
- Complaint/feedback tracking.
- Parent-visible summary.

Implementation steps:

1. Add study material page.
2. Add homework/diary page.
3. Add report card PDF.
4. Add library issued books view.
5. Add complaint/feedback status.
6. Prepare parent read-only data APIs.

Priority: High

### 10.11 Parent Panel (Phase 2)

Current implementation:

- Not implemented.

School requirements:

- View child attendance.
- View results/progress.
- View fee status/receipts.
- View timetable.
- View announcements.
- Message teachers.
- View homework/diary.

Missing functionality:

- `parent` role.
- Parent-child mapping.
- Parent dashboard.
- Parent communication rules.

Implementation steps:

1. Add parent role.
2. Add `parent_students` mapping table.
3. Create parent dashboard.
4. Add read-only APIs:
   - attendance
   - results
   - fees
   - timetable
   - homework
5. Add parent-teacher messaging.

Priority: Medium, Phase 2

### 10.12 Extra Modules to Retain but School-Align or Keep Optional

These modules exist but are extra compared to basic school plan:

#### Rector

- Keep as optional Board/Director portal.
- Do not remove.
- If not needed, hide from Super Admin nav via feature flag/comment.

#### Business Development

- Keep for admissions marketing, hiring, partnerships, or optional outreach.
- Do not remove.
- Could be renamed to Outreach / Recruitment.

#### Registrar

- Keep and school-align as Records Office.
- Can handle TC, transcripts, alumni, certificates.

#### HR

- Keep for employee records, leave, recruitment.
- School plan does not explicitly list HR but staff management needs it.

#### IT

- Keep for platform settings, user access, audit logs, helpdesk.

#### Lab Assistant

- Keep if school has science/computer labs.
- Otherwise hide from nav but retain code.

## 11. Missing Global School Features

These are required across multiple panels:

### Academic Structure

Missing:

- Academic year master
- Term/session master
- Class-section master refinement
- Subject master
- Subject-class-teacher mapping
- Class teacher assignment
- Department/HOD mapping

Required APIs:

- `/api/academic-years`
- `/api/terms`
- `/api/subjects`
- `/api/class-sections`
- `/api/teacher-subjects`
- `/api/class-teachers`
- `/api/departments`

### Attendance

Existing:

- Attendance marking and student attendance view exist.

Missing:

- School-wide attendance policy.
- Late/half-day status.
- Leave-aware attendance.
- Attendance alerts to parents/principal.
- Daily attendance lock/edit approval.

### Exams and Results

Existing:

- Exams and grades modules exist.

Missing:

- Result approval workflow.
- Report card generation.
- Exam duty roster.
- Seating plan persistence.
- Grading scheme configuration.
- Term-wise result compilation.

### Communication

Existing:

- Chat exists.
- Feedback exists.

Missing:

- Announcements.
- Notices.
- SMS/email notification settings.
- Parent-teacher messaging.
- Class/subject announcements.

### Discipline

Missing:

- Student warning records.
- Detention records.
- Incident reports.
- Suspension workflow.
- Principal approval for serious cases.

### Certificates and Documents

Partially existing:

- Registrar degree/transcript style modules.

Missing school documents:

- Transfer Certificate (TC)
- Character Certificate
- Bonafide Certificate
- Fee clearance certificate
- Result card download

### Fees

Existing:

- Challans, payroll, expenses.

Missing:

- School fee structure.
- Concession/scholarship workflow.
- Late fine rules.
- Monthly/term invoices.
- Receipt PDF.

### Library

Existing:

- Books, members, transactions, fines.

Missing:

- Reservations.
- Categories.
- Overdue report.
- Student borrowing history in student/parent portal.

## 12. Database Updates Required

Recommended new/updated tables:

```text
school_settings
academic_years
terms
subjects
departments
teacher_subjects
class_teachers
role_permissions
panel_locks
announcements
events
holidays
lesson_plans
syllabus_topics
syllabus_progress
study_materials
class_diary
homework_diary
student_remarks
discipline_cases
substitute_assignments
exam_duty_rosters
result_approvals
report_cards
fee_structures
fee_concessions
purchase_requests
visitor_logs
gate_passes
appointments
call_logs
lost_found
parent_students
book_categories
book_reservations
document_requests
```

Do not rename existing tables in Phase 1. Add compatibility fields/tables first.

## 13. Backend API Updates Required

Add new API modules:

```text
backend/api/schoolSettings.js
backend/api/academic.js
backend/api/subjects.js
backend/api/announcements.js
backend/api/events.js
backend/api/discipline.js
backend/api/diary.js
backend/api/studyMaterials.js
backend/api/lessonPlans.js
backend/api/syllabus.js
backend/api/permissions.js
backend/api/frontDesk.js
backend/api/parents.js
backend/api/certificates.js
```

Update existing APIs:

- `auth.js`: add new roles.
- `middleware/auth.js`: add role guards.
- `superadmin.js`: manage new roles and school settings.
- `principal.js`: add approvals, discipline, announcements.
- `teachers.js`: support teacher subtype and class teacher features.
- `finance.js`: fee structures, receipts, concessions.
- `library.js`: categories, reservations, reports.
- `exams.js`: result approvals, duty roster.
- `registrar.js`: TC/certificates.

## 14. Frontend Updates Required

Add new pages/sections:

```text
frontend/src/pages/viceprincipal
frontend/src/pages/hod
frontend/src/pages/reception
frontend/src/pages/parent
frontend/src/pages/school-settings
```

Add or update sections:

- Super Admin:
  - School Settings
  - Academic Setup
  - Role Permissions
  - Panel Locks
- Principal:
  - Announcements
  - Events/Holidays
  - Discipline
  - Result Approvals
  - TC/Certificates
  - Staff Notices
- Teacher:
  - Study Materials
  - Lesson Plans
  - Syllabus Tracker
  - Class Diary
  - Homework Diary
  - Student Remarks
- Student:
  - Study Materials
  - Homework/Diary
  - Report Card
  - Library Books
- Finance:
  - Fee Structure
  - Concessions
  - Receipts
  - Purchase Requests
- Library:
  - Reservations
  - Categories
  - Reports
- Reception:
  - Visitors
  - Gate Pass
  - Appointments
  - Call Log
  - Lost and Found

## 15. Permissions Matrix Draft

| Module | Super Admin | Principal | Vice Principal | HOD | Class Teacher | Subject Teacher | Librarian | Finance | Reception | Student | Parent |
|---|---|---|---|---|---|---|---|---|---|---|---|
| School Settings | Full | View | No | No | No | No | No | No | No | No | No |
| Users/Roles | Full | Staff/Students | View | Dept only | No | No | No | No | No | No | No |
| Classes/Sections | Full | Full | View/Edit | Dept view | Own class | Assigned | No | No | No | View own | View child |
| Subjects | Full | Full | Dept edit | Dept edit | View | Own subject | No | No | No | View own | View child |
| Attendance | Full | Full | Full | Dept view | Own class edit | Period edit | No | No | Late entry | View own | View child |
| Assignments | Full | View | View | Dept view | Own class | Own subject edit | No | No | No | Submit | View |
| Results | Full | Approve | View | Dept review | Class compile | Marks entry | No | No | No | View | View |
| Fees | Full | Approve concessions | View | No | No | No | No | Full | Inquiry only | View own | View child |
| Library | Full | View | View | View | View | View | Full | Fine reports | No | Own books | Child books |
| Discipline | Full | Full | Full | Dept view | Own class create | Create incident | No | No | Gate pass | Own record view limited | Child view |
| Announcements | Full | School-wide | School-wide | Dept | Class | Subject | Library | Fee notices | Front desk notices | View | View |

## 16. Implementation Roadmap

### Phase 1: School Context and Role Foundation

1. Update UI labels from university to school terminology.
2. Add missing school roles:
   - vice_principal
   - hod
   - receptionist
   - parent
3. Add teacher subtype support:
   - class_teacher
   - subject_teacher
   - both
4. Add school settings and academic year/term tables.
5. Add role permissions/panel lock structure.

Deliverable:

- Existing system still works.
- School-specific wording appears.
- New roles can be created.

### Phase 2: Academic Core

1. Add subject master.
2. Add subject-class-teacher mapping.
3. Add class teacher assignment.
4. Add syllabus tracker.
5. Add lesson plans.
6. Add study materials.
7. Add homework/class diary.

Deliverable:

- Class Teacher and Subject Teacher workflows become clear.
- Students can see homework/materials.

### Phase 3: Administration and Discipline

1. Add Vice Principal dashboard.
2. Add discipline cases.
3. Add substitute teacher assignment.
4. Add announcements/events/holidays.
5. Add staff notice/warning system.
6. Add front desk/reception dashboard.

Deliverable:

- Daily school operation workflows are supported.

### Phase 4: Exams, Results, and Certificates

1. Add exam duty roster.
2. Add result approval flow.
3. Add report card generation.
4. Add TC/character/bonafide certificates.
5. Add term-wise result reports.

Deliverable:

- School exam and result lifecycle is complete.

### Phase 5: Finance and Library Completion

1. Add fee structure.
2. Add concession/scholarship approval.
3. Add receipt PDF/print.
4. Add salary slips.
5. Add library categories/reservations/reports.

Deliverable:

- Accountant and Librarian panels become school-complete.

### Phase 6: Parent Portal

1. Add parent role.
2. Add parent-child mapping.
3. Add parent dashboard.
4. Add parent views:
   - attendance
   - fees
   - results
   - homework
   - announcements
   - timetable
5. Add parent-teacher messaging.

Deliverable:

- Parents can monitor their child without accessing other students.

## 17. Panel-Specific Priority List

### Must Implement First

- School Settings
- Academic Years / Terms
- Subjects
- Teacher subtype
- Class Teacher assignment
- Fee Structure
- Announcements
- Homework/Class Diary
- Study Materials
- Result Approval
- Receptionist dashboard

### Should Implement Next

- Discipline
- Substitute teacher
- Lesson plans
- Syllabus tracker
- TC/certificates
- Library reservations
- Report card PDF

### Optional / Future

- Parent portal
- Rector/Board portal school alignment
- BD/outreach school alignment
- Advanced analytics
- Backup/restore UI
- SMS gateway integration

## 18. Existing Extra Modules Handling Plan

Do not delete these modules:

- Rector
- Business Development
- Registrar
- HR
- IT
- Lab Assistant

Handling:

- Keep code in repository.
- Hide from navigation if school does not need them.
- Add feature flags later:

```text
ENABLE_RECTOR_PORTAL=false
ENABLE_BD_PORTAL=false
ENABLE_LAB_PORTAL=true
ENABLE_HR_PORTAL=true
ENABLE_IT_PORTAL=true
```

If code needs removal from UI, comment nav item only. Do not delete APIs/files.

## 19. Acceptance Criteria

School LMS conversion will be considered complete when:

1. Super Admin can configure school, academic year, classes, sections, subjects, fee structure, roles, and policies.
2. Principal can manage staff/students, approve admissions/results, issue announcements, review reports, and handle discipline/TC.
3. Vice Principal can manage timetable substitutions, discipline, and daily operations.
4. HOD can manage department teachers, syllabus progress, lesson plans, and resource requests.
5. Class Teacher can manage own class attendance, diary, homework, remarks, and reports.
6. Subject Teacher can upload materials, assign homework/quizzes, enter marks, and track syllabus.
7. Librarian can manage full book lifecycle including issue/return/fines/reservations.
8. Finance Officer can manage fee structures, challans, receipts, concessions, payroll, and expenses.
9. Receptionist can manage visitors, gate passes, calls, appointments, and inquiries.
10. Student can view attendance, homework, materials, assignments, results, fees, timetable, library records.
11. Parent can view child data only.
12. Role permissions prevent unauthorized access.
13. Existing portals continue to work after updates.

## 20. Developer Entry Points

Frontend:

- `frontend/src/App.jsx`
- `frontend/src/pages/Dashboard.jsx`
- `frontend/src/pages/*/*Dashboard.jsx`
- `frontend/src/components/ProtectedRoute.jsx`
- `frontend/src/components/TableColumnFilters.jsx`

Backend:

- `backend/server.js`
- `backend/middleware/auth.js`
- `backend/config/database.js`
- `backend/api/auth.js`
- `backend/api/superadmin.js`
- `backend/api/principal.js`
- `backend/api/teachers.js`
- `backend/api/students.js`
- `backend/api/finance.js`
- `backend/api/library.js`
- `backend/api/exams.js`

## 21. Immediate Next Development Checklist

1. Create `school_settings`, `academic_years`, `terms`, `subjects` tables.
2. Add new roles to backend auth:
   - vice_principal
   - hod
   - receptionist
   - parent
3. Add teacher subtype field.
4. Add Super Admin school settings UI.
5. Add subject master UI.
6. Update UI labels to school terminology.
7. Add announcements module.
8. Add class diary/homework module.
9. Add fee structure module.
10. Add receptionist dashboard.

