const express = require('express');
const { pool } = require('../config/database');
const { verifyToken, isParent } = require('../middleware/auth');

const router = express.Router();

router.use(verifyToken);
router.use(isParent);

const parentTableMissingMessage = 'Parent panel database table is missing. Please run the parent panel SQL migration first.';

const handleParentError = (res, error, fallbackMessage) => {
  if (error.code === 'ER_NO_SUCH_TABLE') {
    return res.status(500).json({ success: false, message: parentTableMissingMessage });
  }
  console.error(fallbackMessage, error);
  return res.status(500).json({ success: false, message: fallbackMessage });
};

const getMappedChild = async (parentUserId, studentId) => {
  const [rows] = await pool.query(
    `SELECT 
       ps.relation,
       ps.is_primary,
       s.id as student_id,
       s.user_id as student_user_id,
       s.roll_number,
       s.semester,
       u.name,
       u.email,
       u.campus_id,
       c.name as campus_name,
       cl.id as class_id,
       cl.name as class_name,
       cl.section
     FROM parent_students ps
     JOIN students s ON ps.student_id = s.id
     JOIN users u ON s.user_id = u.id
     LEFT JOIN campuses c ON u.campus_id = c.id
     LEFT JOIN student_classes sc ON sc.student_id = s.id AND (sc.status IS NULL OR sc.status IN ('approved', 'pending'))
     LEFT JOIN classes cl ON sc.class_id = cl.id
     WHERE ps.parent_user_id = ? AND ps.student_id = ?
     ORDER BY ps.is_primary DESC, sc.assigned_at DESC
     LIMIT 1`,
    [parentUserId, studentId]
  );
  return rows[0] || null;
};

const requireChildAccess = async (req, res) => {
  const child = await getMappedChild(req.user.id, req.params.studentId);
  if (!child) {
    res.status(403).json({ success: false, message: 'You are not authorized to view this student.' });
    return null;
  }
  return child;
};

const getAttendance = async (studentId) => {
  const [records] = await pool.query(
    `SELECT 
      a.date as attendance_date,
      a.status,
      c.title as course_name,
      cl.name as class_name
     FROM attendance a
     JOIN courses c ON a.course_id = c.id
     JOIN classes cl ON a.class_id = cl.id
     WHERE a.student_id = ?
     ORDER BY a.date DESC
     LIMIT 50`,
    [studentId]
  );

  const total = records.length;
  const present = records.filter(r => r.status === 'present').length;
  const absent = records.filter(r => r.status === 'absent').length;
  const late = records.filter(r => r.status === 'late').length;
  const percentage = total > 0 ? Number(((present / total) * 100).toFixed(1)) : 0;

  return { records, stats: { total, present, absent, late, percentage } };
};

const getFees = async (studentId) => {
  try {
    await pool.query(`ALTER TABLE finance_challans ADD COLUMN reminder_count INT DEFAULT 0`);
  } catch (e) {}
  try {
    await pool.query(`ALTER TABLE finance_challans ADD COLUMN last_reminder_at DATETIME NULL`);
  } catch (e) {}

  const [challans] = await pool.query(
    `SELECT fc.*, u.name as student_name, s.roll_number
     FROM finance_challans fc
     JOIN students s ON fc.student_id = s.id
     JOIN users u ON s.user_id = u.id
     WHERE fc.student_id = ?
     ORDER BY fc.created_at DESC`,
    [studentId]
  );

  return challans;
};

const getGrades = async (studentId) => {
  const [grades] = await pool.query(
    `SELECT g.*, c.title as course_title, u.name as teacher_name
     FROM grades g
     JOIN courses c ON g.course_id = c.id
     JOIN employees e ON g.teacher_id = e.id
     JOIN users u ON e.user_id = u.id
     WHERE g.student_id = ?
     ORDER BY g.exam_date DESC`,
    [studentId]
  );

  const groupedGrades = {};
  grades.forEach(grade => {
    if (!groupedGrades[grade.course_id]) {
      groupedGrades[grade.course_id] = {
        course_id: grade.course_id,
        course_title: grade.course_title,
        teacher_name: grade.teacher_name,
        grades: []
      };
    }
    groupedGrades[grade.course_id].grades.push(grade);
  });

  return Object.values(groupedGrades);
};

const getTimetable = async (studentId) => {
  const [timetable] = await pool.query(
    `SELECT t.*, c.title as course_title, u.name as teacher_name, cl.name as class_name, cl.section
     FROM timetables t
     JOIN courses c ON t.course_id = c.id
     LEFT JOIN employees e ON t.teacher_id = e.id
     LEFT JOIN users u ON e.user_id = u.id
     LEFT JOIN classes cl ON t.class_id = cl.id
     WHERE t.course_id IN (
       SELECT course_id FROM enrollments WHERE student_id = ?
     ) OR t.class_id IN (
       SELECT class_id FROM student_classes WHERE student_id = ?
     )
     ORDER BY FIELD(t.day_of_week, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'), t.start_time`,
    [studentId, studentId]
  );
  return timetable;
};

const getAssignments = async (studentId) => {
  const [assignments] = await pool.query(
    `SELECT 
       a.id,
       a.title,
       a.description,
       a.due_date,
       a.max_marks,
       c.title as course_title,
       CASE WHEN ss.id IS NULL THEN NULL ELSE 'submitted' END as submission_status,
       ss.marks_obtained,
       ss.feedback
     FROM assignments a
     JOIN courses c ON a.course_id = c.id
     LEFT JOIN submissions ss ON ss.assignment_id = a.id AND ss.student_id = ?
     WHERE a.course_id IN (
       SELECT course_id FROM enrollments WHERE student_id = ? AND status = 'approved'
     )
     OR a.course_id IN (
       SELECT id FROM courses WHERE class_id IN (
         SELECT class_id FROM student_classes WHERE student_id = ?
       )
     )
     ORDER BY a.due_date ASC
     LIMIT 20`,
    [studentId, studentId, studentId]
  );
  return assignments;
};

router.get('/children', async (req, res) => {
  try {
    const [children] = await pool.query(
      `SELECT 
         ps.relation,
         ps.is_primary,
         s.id as student_id,
         s.roll_number,
         s.semester,
         u.name,
         u.email,
         c.name as campus_name,
         cl.name as class_name,
         cl.section
       FROM parent_students ps
       JOIN students s ON ps.student_id = s.id
       JOIN users u ON s.user_id = u.id
       LEFT JOIN campuses c ON u.campus_id = c.id
       LEFT JOIN student_classes sc ON sc.student_id = s.id AND (sc.status IS NULL OR sc.status IN ('approved', 'pending'))
       LEFT JOIN classes cl ON sc.class_id = cl.id
       WHERE ps.parent_user_id = ?
       ORDER BY ps.is_primary DESC, u.name`,
      [req.user.id]
    );

    res.json({ success: true, children });
  } catch (error) {
    return handleParentError(res, error, 'Error fetching linked children');
  }
});

router.get('/children/:studentId/overview', async (req, res) => {
  try {
    const child = await requireChildAccess(req, res);
    if (!child) return;

    const attendance = await getAttendance(child.student_id);
    const fees = await getFees(child.student_id);
    const grades = await getGrades(child.student_id);
    const assignments = await getAssignments(child.student_id);
    const timetable = await getTimetable(child.student_id);

    const pendingFees = fees
      .filter(c => ['pending', 'overdue'].includes(c.status))
      .reduce((sum, c) => sum + Number(c.total_amount || 0), 0);
    const overdueFees = fees.filter(c => c.status === 'overdue').length;
    const totalGrades = grades.reduce((count, course) => count + course.grades.length, 0);
    const upcomingAssignments = assignments.filter(a => !a.submission_status).length;

    res.json({
      success: true,
      child,
      overview: {
        attendance: attendance.stats,
        pendingFees,
        overdueFees,
        totalGrades,
        upcomingAssignments,
        timetableCount: timetable.length
      },
      recentAssignments: assignments.slice(0, 5),
      recentGrades: grades.slice(0, 4),
      notices: []
    });
  } catch (error) {
    return handleParentError(res, error, 'Error fetching parent overview');
  }
});

router.get('/children/:studentId/attendance', async (req, res) => {
  try {
    const child = await requireChildAccess(req, res);
    if (!child) return;

    const attendance = await getAttendance(child.student_id);
    res.json({ success: true, ...attendance });
  } catch (error) {
    return handleParentError(res, error, 'Error fetching child attendance');
  }
});

router.get('/children/:studentId/assignments', async (req, res) => {
  try {
    const child = await requireChildAccess(req, res);
    if (!child) return;

    const assignments = await getAssignments(child.student_id);
    res.json({ success: true, assignments });
  } catch (error) {
    return handleParentError(res, error, 'Error fetching child assignments');
  }
});

router.get('/children/:studentId/results', async (req, res) => {
  try {
    const child = await requireChildAccess(req, res);
    if (!child) return;

    const grades = await getGrades(child.student_id);
    res.json({ success: true, grades });
  } catch (error) {
    return handleParentError(res, error, 'Error fetching child results');
  }
});

router.get('/children/:studentId/fees', async (req, res) => {
  try {
    const child = await requireChildAccess(req, res);
    if (!child) return;

    const challans = await getFees(child.student_id);
    res.json({ success: true, challans });
  } catch (error) {
    return handleParentError(res, error, 'Error fetching child fee records');
  }
});

router.get('/children/:studentId/timetable', async (req, res) => {
  try {
    const child = await requireChildAccess(req, res);
    if (!child) return;

    const timetable = await getTimetable(child.student_id);
    res.json({ success: true, timetable });
  } catch (error) {
    return handleParentError(res, error, 'Error fetching child timetable');
  }
});

router.get('/children/:studentId/notices', async (req, res) => {
  try {
    const child = await requireChildAccess(req, res);
    if (!child) return;

    res.json({
      success: true,
      notices: [
        { id: 'attendance', title: 'Attendance Monitoring', body: 'Attendance is updated by class and subject teachers.', type: 'info' },
        { id: 'fees', title: 'Fee Ledger', body: 'Pending and paid challans are available in the Fees tab.', type: 'finance' }
      ]
    });
  } catch (error) {
    return handleParentError(res, error, 'Error fetching notices');
  }
});

module.exports = router;
