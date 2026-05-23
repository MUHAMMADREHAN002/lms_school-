import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, CalendarBlank, CaretDown, ChartBar, ChatCircle, CheckCircle,
  Clock, FileText, GraduationCap, House, Money, Receipt, SignOut,
  Student, Warning
} from '@phosphor-icons/react';
import API_BASE_URL from '../../config/api';
import { useToast } from '../../components/Toast';
import { S } from '../student/sections/SDStyles';
import SDAttendance from '../student/sections/SDAttendance';
import SDGrades from '../student/sections/SDGrades';
import SDFees from '../student/sections/SDFees';
import SDTimetable from '../student/sections/SDTimetable';

const SidebarBtn = ({ active, icon, label, count, onClick }) => (
  <button
    onClick={onClick}
    style={{ ...S.navBtn, ...(active ? S.navBtnActive : {}) }}
    className={`nav-btn ${active ? 'active' : ''}`}
  >
    {active && <div style={S.activeIndicator}></div>}
    {icon}
    <span>{label}</span>
    {count !== null && count !== undefined && <span style={S.navBadge}>{count}</span>}
  </button>
);

const MetricCard = ({ icon, label, value, color, sub }) => (
  <div style={S.metricCard}>
    <div style={S.metricIconWrapper(color)}>{icon}</div>
    <div>
      <p style={S.metricLabel}>{label}</p>
      <h3 style={{ ...S.metricValue, color }}>{value}</h3>
      {sub && <span style={S.metricTrend}>{sub}</span>}
    </div>
  </div>
);

const EmptyPanel = ({ title, text, icon }) => (
  <div style={S.emptyState}>
    {icon}
    <h3 style={{ margin: '12px 0 4px', color: '#0f172a' }}>{title}</h3>
    <p style={{ margin: 0 }}>{text}</p>
  </div>
);

function ParentDashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const token = sessionStorage.getItem('token');

  const [activePage, setActivePage] = useState('overview');
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState(null);
  const [overview, setOverview] = useState(null);
  const [attendanceStats, setAttendanceStats] = useState({});
  const [attendanceLogs, setAttendanceLogs] = useState([]);
  const [grades, setGrades] = useState([]);
  const [challans, setChallans] = useState([]);
  const [timetable, setTimetable] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  const selectedChild = useMemo(
    () => children.find(child => String(child.student_id) === String(selectedChildId)),
    [children, selectedChildId]
  );

  useEffect(() => {
    fetchChildren();
  }, []);

  useEffect(() => {
    if (selectedChildId) fetchChildData(selectedChildId);
  }, [selectedChildId]);

  const request = async (path) => {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await response.json();
    if (!data.success) throw new Error(data.message || 'Request failed');
    return data;
  };

  const fetchChildren = async () => {
    setLoading(true);
    try {
      const data = await request('/api/parents/children');
      setChildren(data.children || []);
      if (data.children?.length) {
        setSelectedChildId(data.children[0].student_id);
      }
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchChildData = async (studentId) => {
    setLoading(true);
    try {
      const [overviewData, attendanceData, resultsData, feeData, timetableData, assignmentsData, noticesData] = await Promise.all([
        request(`/api/parents/children/${studentId}/overview`),
        request(`/api/parents/children/${studentId}/attendance`),
        request(`/api/parents/children/${studentId}/results`),
        request(`/api/parents/children/${studentId}/fees`),
        request(`/api/parents/children/${studentId}/timetable`),
        request(`/api/parents/children/${studentId}/assignments`),
        request(`/api/parents/children/${studentId}/notices`)
      ]);

      setOverview(overviewData);
      setAttendanceStats(attendanceData.stats || {});
      setAttendanceLogs(attendanceData.records || []);
      setGrades(resultsData.grades || []);
      setChallans(feeData.challans || []);
      setTimetable(timetableData.timetable || []);
      setAssignments(assignmentsData.assignments || []);
      setNotices(noticesData.notices || []);
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const calculateGPA = () => {
    const allGrades = grades.flatMap(course => course.grades || []);
    if (allGrades.length === 0) return 'N/A';
    const avg = allGrades.reduce((sum, grade) => sum + Number(grade.percentage || 0), 0) / allGrades.length;
    return `${avg.toFixed(1)}%`;
  };

  const groupTimetableByDay = () => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    return days.reduce((acc, day) => {
      acc[day] = timetable.filter(entry => entry.day_of_week === day);
      return acc;
    }, {});
  };

  const handlePrintChallan = (challan) => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Fee Challan - ${challan.challan_no}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 32px; color: #0f172a; }
            .box { max-width: 760px; margin: auto; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; }
            h1 { margin: 0 0 8px; color: #4f46e5; }
            table { width: 100%; border-collapse: collapse; margin-top: 24px; }
            td, th { padding: 12px; border-bottom: 1px solid #e2e8f0; text-align: left; }
            .total { font-weight: 800; color: #4f46e5; }
          </style>
        </head>
        <body>
          <div class="box">
            <h1>Fee Challan</h1>
            <p><strong>Student:</strong> ${challan.student_name || selectedChild?.name || ''}</p>
            <p><strong>Roll No:</strong> ${challan.roll_number || selectedChild?.roll_number || ''}</p>
            <p><strong>Challan No:</strong> ${challan.challan_no}</p>
            <table>
              <tr><th>Particular</th><th>Amount</th></tr>
              <tr><td>Tuition Fee</td><td>Rs. ${Number(challan.tuition_fee || 0).toLocaleString()}</td></tr>
              <tr><td>Lab Fee</td><td>Rs. ${Number(challan.lab_fee || 0).toLocaleString()}</td></tr>
              <tr><td>Library Fee</td><td>Rs. ${Number(challan.library_fee || 0).toLocaleString()}</td></tr>
              <tr><td>Other Fee</td><td>Rs. ${Number(challan.other_fee || 0).toLocaleString()}</td></tr>
              <tr class="total"><td>Total</td><td>Rs. ${Number(challan.total_amount || 0).toLocaleString()}</td></tr>
            </table>
          </div>
          <script>window.onload = function(){ window.print(); }</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const renderOverview = () => {
    const data = overview?.overview || {};
    return (
      <div style={S.overviewContainer}>
        <div style={S.statsGrid}>
          <MetricCard
            icon={<CheckCircle size={24} weight="duotone" />}
            label="Attendance"
            value={`${data.attendance?.percentage || 0}%`}
            color="#10b981"
            sub={`${data.attendance?.present || 0} present`}
          />
          <MetricCard
            icon={<Receipt size={24} weight="duotone" />}
            label="Pending Fees"
            value={`Rs. ${Number(data.pendingFees || 0).toLocaleString()}`}
            color="#f59e0b"
            sub={`${data.overdueFees || 0} overdue`}
          />
          <MetricCard
            icon={<GraduationCap size={24} weight="duotone" />}
            label="Results"
            value={data.totalGrades || 0}
            color="#7c3aed"
            sub="grade entries"
          />
          <MetricCard
            icon={<FileText size={24} weight="duotone" />}
            label="Assignments"
            value={data.upcomingAssignments || 0}
            color="#2563eb"
            sub="pending"
          />
        </div>

        <div style={S.classInfoCard}>
          <div style={S.classInfoHeader}>
            <div>
              <h3 style={S.classInfoTitle}>{selectedChild?.name || 'Child Profile'}</h3>
              <p style={S.classInfoSubtitle}>
                {selectedChild?.class_name || 'Class not assigned'} {selectedChild?.section ? `(${selectedChild.section})` : ''} • Roll No: {selectedChild?.roll_number || 'N/A'}
              </p>
            </div>
            <span style={S.classBadge}>{selectedChild?.relation || 'Guardian'}</span>
          </div>
          <div style={S.classSubjectsGrid}>
            <span style={S.subjectPill}><Student size={16} /> {selectedChild?.campus_name || 'School'}</span>
            <span style={S.subjectPill}><Clock size={16} /> {data.timetableCount || 0} schedule entries</span>
            <span style={S.subjectPill}><Warning size={16} /> {data.overdueFees || 0} overdue challans</span>
          </div>
        </div>

        <div style={S.tableCard}>
          <div style={S.tableHeader}>
            <h3 style={S.tableTitle}>Recent Assignments</h3>
          </div>
          <div style={S.tableContainer} className="table-container">
            <table style={S.table}>
              <thead>
                <tr style={S.tableHeadRow}>
                  <th style={S.th}>TITLE</th>
                  <th style={S.th}>SUBJECT</th>
                  <th style={S.th}>DUE DATE</th>
                  <th style={S.th}>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {(overview?.recentAssignments || []).map(item => (
                  <tr key={item.id} style={S.tableRow}>
                    <td style={S.tdName}>{item.title}</td>
                    <td style={S.td}>{item.course_title}</td>
                    <td style={S.td}>{item.due_date ? new Date(item.due_date).toLocaleDateString() : 'N/A'}</td>
                    <td style={S.td}>
                      <span style={{
                        ...S.statusBadge,
                        background: item.submission_status ? '#dcfce7' : '#fffbeb',
                        color: item.submission_status ? '#166534' : '#a16207'
                      }}>
                        {item.submission_status || 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))}
                {(overview?.recentAssignments || []).length === 0 && (
                  <tr><td colSpan="4" style={S.emptyTableCell}>No recent assignments found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderAssignments = () => (
    <div style={S.tableCard}>
      <div style={S.tableHeader}>
        <h3 style={S.tableTitle}>Homework & Assignments</h3>
      </div>
      <div style={S.tableContainer} className="table-container">
        <table style={S.table}>
          <thead>
            <tr style={S.tableHeadRow}>
              <th style={S.th}>TITLE</th>
              <th style={S.th}>SUBJECT</th>
              <th style={S.th}>DUE DATE</th>
              <th style={S.th}>MARKS</th>
              <th style={S.th}>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {assignments.map(item => (
              <tr key={item.id} style={S.tableRow}>
                <td style={S.tdName}>{item.title}</td>
                <td style={S.td}>{item.course_title}</td>
                <td style={S.td}>{item.due_date ? new Date(item.due_date).toLocaleDateString() : 'N/A'}</td>
                <td style={S.td}>{item.marks_obtained ?? '-'} / {item.max_marks || 100}</td>
                <td style={S.td}>
                  <span style={{
                    ...S.statusBadge,
                    background: item.submission_status ? '#dcfce7' : '#fee2e2',
                    color: item.submission_status ? '#166534' : '#991b1b'
                  }}>
                    {item.submission_status || 'Not Submitted'}
                  </span>
                </td>
              </tr>
            ))}
            {assignments.length === 0 && (
              <tr><td colSpan="5" style={S.emptyTableCell}>No homework or assignment records found</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderNotices = () => (
    <div style={{ display: 'grid', gap: 16 }}>
      {notices.map(notice => (
        <div key={notice.id} style={S.alertCard}>
          <Bell size={26} weight="duotone" color="#4f46e5" />
          <div style={S.alertContent}>
            <h3 style={S.alertTitle}>{notice.title}</h3>
            <p style={S.alertText}>{notice.body}</p>
          </div>
        </div>
      ))}
      {notices.length === 0 && (
        <EmptyPanel title="No notices" text="School notices will appear here." icon={<Bell size={48} weight="duotone" color="#94a3b8" />} />
      )}
    </div>
  );

  const renderActivePage = () => {
    if (!selectedChild) {
      return <EmptyPanel title="No child linked" text="Ask admin to link your parent account with a student." icon={<Student size={56} weight="duotone" color="#94a3b8" />} />;
    }

    if (loading) return <div style={S.emptyState}>Loading parent dashboard...</div>;

    switch (activePage) {
      case 'attendance':
        return <SDAttendance attendanceStats={attendanceStats} attendanceLogs={attendanceLogs} />;
      case 'assignments':
        return renderAssignments();
      case 'results':
        return <SDGrades grades={grades} calculateGPA={calculateGPA} />;
      case 'fees':
        return <SDFees challans={challans} onPrint={handlePrintChallan} />;
      case 'timetable':
        return <SDTimetable groupTimetableByDay={groupTimetableByDay} exams={[]} />;
      case 'notices':
        return renderNotices();
      case 'messages':
        return <EmptyPanel title="Messaging coming next" text="Parent-teacher messaging will be connected in the next phase." icon={<ChatCircle size={48} weight="duotone" color="#94a3b8" />} />;
      default:
        return renderOverview();
    }
  };

  return (
    <div style={{ ...S.container, overflow: 'visible' }}>
      <button style={S.mobileMenuBtn}>
        <CaretDown size={22} />
      </button>

      <aside style={S.sidebar} className="sidebar">
        <div style={S.logoWrapper}>
          <div style={S.logoIcon}><Student size={26} weight="bold" /></div>
          <div style={S.logoText}>Parent<span style={S.logoAccent}>Portal</span></div>
        </div>

        <div style={S.studentBadge}>
          <span>{user?.name || 'Parent'}</span>
          <span style={S.liveIndicator}></span>
        </div>

        {children.length > 0 && (
          <div style={{ margin: '0 8px 20px' }}>
            <label style={{ display: 'block', color: '#a5b4fc', fontSize: 11, fontWeight: 800, marginBottom: 8, textTransform: 'uppercase' }}>Child</label>
            <select
              value={selectedChildId || ''}
              onChange={(event) => setSelectedChildId(event.target.value)}
              style={{
                width: '100%',
                border: '1px solid rgba(255,255,255,0.14)',
                background: 'rgba(255,255,255,0.08)',
                color: '#fff',
                borderRadius: 14,
                padding: '11px 12px',
                outline: 'none',
                fontWeight: 700
              }}
            >
              {children.map(child => (
                <option key={child.student_id} value={child.student_id} style={{ color: '#0f172a' }}>
                  {child.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <nav style={S.nav}>
          <div style={S.navLabel}>Guardian Access</div>
          <SidebarBtn active={activePage === 'overview'} onClick={() => setActivePage('overview')} icon={<House size={20} />} label="Overview" />
          <SidebarBtn active={activePage === 'attendance'} onClick={() => setActivePage('attendance')} icon={<CheckCircle size={20} />} label="Attendance" count={attendanceStats.percentage ? `${attendanceStats.percentage}%` : null} />
          <SidebarBtn active={activePage === 'assignments'} onClick={() => setActivePage('assignments')} icon={<FileText size={20} />} label="Homework" count={assignments.filter(a => !a.submission_status).length || null} />
          <SidebarBtn active={activePage === 'results'} onClick={() => setActivePage('results')} icon={<GraduationCap size={20} />} label="Results" count={grades.length || null} />
          <SidebarBtn active={activePage === 'fees'} onClick={() => setActivePage('fees')} icon={<Money size={20} />} label="Fees" count={challans.filter(c => c.status !== 'paid').length || null} />
          <SidebarBtn active={activePage === 'timetable'} onClick={() => setActivePage('timetable')} icon={<CalendarBlank size={20} />} label="Timetable" count={timetable.length || null} />
          <SidebarBtn active={activePage === 'notices'} onClick={() => setActivePage('notices')} icon={<Bell size={20} />} label="Notices" />
          <SidebarBtn active={activePage === 'messages'} onClick={() => setActivePage('messages')} icon={<ChatCircle size={20} />} label="Messages" />
        </nav>

        <button style={S.logoutBtn} onClick={onLogout}>
          <SignOut size={20} weight="bold" /> Logout
        </button>
      </aside>

      <main style={{ ...S.main, marginRight: 0 }} className="main-content">
        <header style={S.header}>
          <div>
            <h1 style={S.title}>Parent Dashboard</h1>
            <p style={S.subtitle}>
              Monitoring <span style={S.studentName}>{selectedChild?.name || 'linked child'}</span>
            </p>
          </div>
          <div style={S.dateBadge}>
            <CalendarBlank size={18} /> {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
          </div>
        </header>

        {renderActivePage()}
      </main>
    </div>
  );
}

export default ParentDashboard;
