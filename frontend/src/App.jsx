import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginGateway from './login';
import AdminSignup from './admin/AdminSignup';
import UpgradePlan from './UpgradePlan';
import SignupPlanSelect from './SignupPlanSelect';
import SsoCallback from './SsoCallback';

// ==========================================
// 🧑‍💻 EMPLOYEE COMPONENTS
// ==========================================
import EmployeeDashboard from './employee/dashboard';
import EmployeeProfile from './employee/profile';
import AttendancePage from './employee/attendance';
import LeavePage from './employee/leave';
import EmployeePayroll from './employee/payroll';
import EmployeePerformance from './employee/performance';
import EmployeeTraining from './employee/training';
import EmployeeAssets from './employee/assets';
import EmployeeExpenses from './employee/expenses';
import EmployeeDocuments from './employee/documents';
import EmployeeAnnouncements from './employee/announcements';
import EmployeeHelpdesk from './employee/helpdesk';
import EmployeeProjects from './employee/projects';
import EmployeeCompliance from './employee/compliance';

// ==========================================
// 👔 HR COMPONENTS
// ==========================================
import HRDashboard from './hr/dashboard';
import HRProfile from './hr/profile';
import HRLeavePage from './hr/leave';
import HRAttendance from './hr/attendance';
import HrCreateUser from './hr/CreateUser';
import HRPayrollPage from './hr/payroll';
import HRRecruitmentPage from './hr/recruitment';
import HRPerformancePage from './hr/performance';
import HRTrainingPage from './hr/training';
import HRAssetPage from './hr/asset';
import HRCompliancePage from './hr/compliance';
import HRReportsPage from './hr/reports';
import HrAnnouncementManagement from './hr/HrAnnouncementManagement';

// ==========================================
// 👑 ADMIN COMPONENTS
// ==========================================
import AdminDashboard from './admin/Dashboard';
import AdminCreateUser from './admin/CreateUser';
import EmployeesTab from './admin/EmployeesTab';
import EmployeesArchive from './admin/EmployeesArchive';
import AdminSalaryManagement from './admin/SalaryManagement';
import AdminLeaveAcceptance from './admin/LeaveAcceptance';
import AdminAttendanceManagement from './admin/AttendanceManagement';
import AdminProfile from './admin/Profile';
import RecruitmentManagement from './admin/RecruitmentManagement';
import PerformanceManagement from './admin/PerformanceManagement';
import TrainingManagement from './admin/TrainingManagement';
import AssetManagement from './admin/AssetManagement';
import ExpenseManagement from './admin/ExpenseManagement';
import DocumentManagement from './admin/DocumentManagement';
import AnnouncementManagement from './admin/AnnouncementManagement';
import ComplianceManagement from './admin/ComplianceManagement';
import ReportsManagement from './admin/ReportsManagement';
import ShiftManagement from './admin/ShiftManagement';
import CompanySettings from './admin/CompanySettings';
import DepartmentManagement from './admin/DepartmentManagement';
import DesignationManagement from './admin/DesignationManagement';
import ProjectsManagement from './admin/ProjectsManagement';
import AdminHelpdesk from './admin/Helpdesk';
import AdminMasterDataManagement from './admin/MasterDataManagement';

// ==========================================
// 👑 SUPER ADMIN COMPONENTS
// ==========================================
import SuperAdminDashboard from './superadmin/SuperAdminDashboard';
import RoleManagement from './superadmin/RoleManagement';
import MasterDataManagement from './superadmin/MasterDataManagement';
import SecurityAuditConsole from './superadmin/SecurityAuditConsole';
import SupportHelpdesk from './superadmin/SupportHelpdesk';
import PlanManagement from './superadmin/PlanManagement';

// ==========================================
// 🛡️ ROLE GUARD AUTHENTICATION
// ==========================================
function RoleGuard({ children, allowedRoles }) {
  const token = localStorage.getItem('authToken');
  const userRole = localStorage.getItem('userRole');

  if (!token) {
    return <Navigate to="/" replace />;
  }

  // If role is not explicitly authorized for this route group, redirect to their home space
  if (!allowedRoles.includes(userRole)) {
    if (userRole === 'employee') return <Navigate to="/employee/dashboard" replace />;
    if (userRole === 'hr') return <Navigate to="/hr/dashboard" replace />;
    if (userRole === 'admin') return <Navigate to="/admin/Dashboard" replace />;
    if (userRole === 'superadmin') return <Navigate to="/superadmin/dashboard" replace />;
    return <Navigate to="/" replace />;
  }

  // Authorization cleared -> Render target component view safely
  return children;
}

export default function App() {
  const [updateRequired, setUpdateRequired] = useState(false);
  const [newVersion, setNewVersion] = useState('');

  useEffect(() => {
    const handleForceUpdate = (e) => {
      setUpdateRequired(true);
      setNewVersion(e.detail?.version || 'new');
    };
    window.addEventListener('force-update-required', handleForceUpdate);
    return () => window.removeEventListener('force-update-required', handleForceUpdate);
  }, []);

  // Idle Session Timeout Handler
  useEffect(() => {
    let timeoutId;
    let activityListeners = [];
    
    const checkSessionTimeout = async () => {
      const token = localStorage.getItem('authToken');
      if (!token) return;

      try {
        const res = await fetch('/api/auth/active-features', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) return;

        const data = await res.json();
        const settings = data.sessionTimeoutSettings;
        if (!settings || !settings.enableSessionTimeout) {
          // If session timeout gets disabled, clear any existing timers
          if (timeoutId) clearTimeout(timeoutId);
          activityListeners.forEach(({ event, resetTimer }) => {
            window.removeEventListener(event, resetTimer);
          });
          activityListeners = [];
          return;
        }

        const timeoutMinutes = settings.sessionTimeoutMinutes !== undefined ? Number(settings.sessionTimeoutMinutes) : 30;
        if (timeoutMinutes <= 0) {
          if (timeoutId) clearTimeout(timeoutId);
          activityListeners.forEach(({ event, resetTimer }) => {
            window.removeEventListener(event, resetTimer);
          });
          activityListeners = [];
          return;
        }
        const timeoutMs = timeoutMinutes * 60 * 1000;

        const logoutUser = () => {
          localStorage.removeItem('authToken');
          localStorage.removeItem('userRole');
          localStorage.removeItem('userPositionLevel');
          alert("Your session has expired due to inactivity. Please log in again.");
          window.location.href = '/';
        };

        const resetTimer = () => {
          if (timeoutId) clearTimeout(timeoutId);
          timeoutId = setTimeout(logoutUser, timeoutMs);
        };

        // Initialize timer
        resetTimer();

        // Clear existing listeners to avoid duplicates
        activityListeners.forEach(({ event, resetTimer }) => {
          window.removeEventListener(event, resetTimer);
        });

        // Activity events
        const events = ['mousemove', 'keydown', 'mousedown', 'scroll', 'touchstart'];
        events.forEach(event => {
          window.addEventListener(event, resetTimer);
        });

        // Save reference to clean up later
        activityListeners = events.map(event => ({ event, resetTimer }));

      } catch (err) {
        console.error("Session timeout check failed:", err);
      }
    };

    // Check on mount or when storage changes
    checkSessionTimeout();

    // Check periodically if token appears or settings updated
    const intervalId = setInterval(checkSessionTimeout, 15000);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      clearInterval(intervalId);
      activityListeners.forEach(({ event, resetTimer }) => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, []);

  if (updateRequired) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: '#0f172a',
        color: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 999999,
        fontFamily: 'Inter, system-ui, sans-serif',
        padding: '20px',
        textAlign: 'center'
      }}>
        <div style={{
          maxWidth: '450px',
          padding: '40px',
          borderRadius: '16px',
          backgroundColor: '#1e293b',
          border: '1px solid #334155',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
        }}>
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>🚀</div>
          <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '16px', color: '#f1f5f9' }}>
            Critical Update Required
          </h2>
          <p style={{ color: '#94a3b8', fontSize: '15px', lineHeight: '1.6', marginBottom: '30px' }}>
            The system has been updated to version <strong style={{ color: '#38bdf8' }}>v{newVersion}</strong>. To continue using the platform securely, you must reload the page.
          </p>
          <button 
            onClick={() => window.location.reload(true)}
            style={{
              backgroundColor: '#38bdf8',
              color: '#0f172a',
              border: 'none',
              borderRadius: '8px',
              padding: '12px 32px',
              fontSize: '15px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'background-color 0.2s',
              outline: 'none',
              boxShadow: '0 4px 14px 0 rgba(56, 189, 248, 0.4)'
            }}
            onMouseOver={(e) => e.target.style.backgroundColor = '#7dd3fc'}
            onMouseOut={(e) => e.target.style.backgroundColor = '#38bdf8'}
          >
            Update & Reload Now
          </button>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        {/* ==========================================
            🌐 PUBLIC ENTRY GATEWAYS
           ========================================== */}
        <Route path="/" element={<LoginGateway />} />
        <Route path="/admin/signup" element={<AdminSignup />} />
        <Route path="/admin/upgrade" element={<UpgradePlan />} />
        <Route path="/admin/signup-plan" element={<SignupPlanSelect />} />
        <Route path="/sso-callback" element={<SsoCallback />} />

        {/* ==========================================
            🔒 SECURE EMPLOYEE WORKSPACE
           ========================================== */}
        <Route path="/employee/dashboard" element={<RoleGuard allowedRoles={['employee']}><EmployeeDashboard /></RoleGuard>} />
        <Route path="/employee/profile" element={<RoleGuard allowedRoles={['employee']}><EmployeeProfile /></RoleGuard>} />
        <Route path="/employee/attendance" element={<RoleGuard allowedRoles={['employee']}><AttendancePage /></RoleGuard>} />
        <Route path="/employee/leave" element={<RoleGuard allowedRoles={['employee']}><LeavePage /></RoleGuard>} />
        <Route path="/employee/payroll" element={<RoleGuard allowedRoles={['employee']}><EmployeePayroll /></RoleGuard>} />
        <Route path="/employee/performance" element={<RoleGuard allowedRoles={['employee']}><EmployeePerformance /></RoleGuard>} />
        <Route path="/employee/training" element={<RoleGuard allowedRoles={['employee']}><EmployeeTraining /></RoleGuard>} />
        <Route path="/employee/assets" element={<RoleGuard allowedRoles={['employee']}><EmployeeAssets /></RoleGuard>} />
        <Route path="/employee/expenses" element={<RoleGuard allowedRoles={['employee']}><EmployeeExpenses /></RoleGuard>} />
        <Route path="/employee/documents" element={<RoleGuard allowedRoles={['employee']}><EmployeeDocuments /></RoleGuard>} />
        <Route path="/employee/announcements" element={<RoleGuard allowedRoles={['employee']}><EmployeeAnnouncements /></RoleGuard>} />
        <Route path="/employee/helpdesk" element={<RoleGuard allowedRoles={['employee']}><EmployeeHelpdesk /></RoleGuard>} />
        <Route path="/employee/compliance" element={<RoleGuard allowedRoles={['employee']}><EmployeeCompliance /></RoleGuard>} />
        <Route path="/employee/projects" element={<RoleGuard allowedRoles={['employee']}><EmployeeProjects /></RoleGuard>} />

        {/* ==========================================
            🔒 SECURE HR WORKSPACE
           ========================================== */}
        <Route path="/hr/dashboard" element={<RoleGuard allowedRoles={['hr']}><HRDashboard /></RoleGuard>} />
        <Route path="/hr/profile" element={<RoleGuard allowedRoles={['hr']}><HRProfile /></RoleGuard>} />
        <Route path="/hr/leave" element={<RoleGuard allowedRoles={['hr']}><HRLeavePage /></RoleGuard>} />
        <Route path="/hr/attendance" element={<RoleGuard allowedRoles={['hr']}><HRAttendance /></RoleGuard>} />
        <Route path="/hr/create-user" element={<RoleGuard allowedRoles={['hr']}><HrCreateUser /></RoleGuard>} />
        <Route path="/hr/payroll" element={<RoleGuard allowedRoles={['hr']}><HRPayrollPage /></RoleGuard>} />
        <Route path="/hr/recruitment" element={<RoleGuard allowedRoles={['hr']}><HRRecruitmentPage /></RoleGuard>} />
        <Route path="/hr/performance" element={<RoleGuard allowedRoles={['hr']}><HRPerformancePage /></RoleGuard>} />
        <Route path="/hr/training" element={<RoleGuard allowedRoles={['hr']}><HRTrainingPage /></RoleGuard>} />
        <Route path="/hr/asset" element={<RoleGuard allowedRoles={['hr']}><HRAssetPage /></RoleGuard>} />
        <Route path="/hr/compliance" element={<RoleGuard allowedRoles={['hr']}><HRCompliancePage /></RoleGuard>} />
        <Route path="/hr/reports" element={<RoleGuard allowedRoles={['hr']}><HRReportsPage /></RoleGuard>} />
        <Route path="/hr/projects" element={<RoleGuard allowedRoles={['hr']}><ProjectsManagement /></RoleGuard>} />
        <Route path="/hr/announcements" element={<RoleGuard allowedRoles={['hr']}><HrAnnouncementManagement /></RoleGuard>} />
        <Route path="/hr/helpdesk" element={<RoleGuard allowedRoles={['hr']}><AdminHelpdesk /></RoleGuard>} />

        {/* ==========================================
            🔒 SECURE ADMIN WORKSPACE
           ========================================== */}
        <Route path="/admin/Profile" element={<RoleGuard allowedRoles={['admin']}><AdminProfile /></RoleGuard>} />
        <Route path="/admin/Dashboard" element={<RoleGuard allowedRoles={['admin']}><AdminDashboard /></RoleGuard>} />
        <Route path="/admin/Settings" element={<RoleGuard allowedRoles={['admin']}><CompanySettings /></RoleGuard>} />
        <Route path="/admin/CreateUser" element={<RoleGuard allowedRoles={['admin']}><AdminCreateUser /></RoleGuard>} />
        <Route path="/admin/Employees" element={<RoleGuard allowedRoles={['admin', 'hr']}><EmployeesTab /></RoleGuard>} />
        <Route path="/admin/Employees/offboarded" element={<RoleGuard allowedRoles={['admin', 'hr']}><EmployeesArchive /></RoleGuard>} />
        <Route path="/admin/Departments" element={<RoleGuard allowedRoles={['admin']}><DepartmentManagement /></RoleGuard>} />
        <Route path="/admin/Designations" element={<RoleGuard allowedRoles={['admin']}><DesignationManagement /></RoleGuard>} />
        <Route path="/admin/Projects" element={<RoleGuard allowedRoles={['admin']}><ProjectsManagement /></RoleGuard>} />

        {/* 🏢 Core HR Operations */}
        <Route path="/admin/SalaryManagement" element={<RoleGuard allowedRoles={['admin']}><AdminSalaryManagement /></RoleGuard>} />
        <Route path="/admin/LeaveAcceptance" element={<RoleGuard allowedRoles={['admin']}><AdminLeaveAcceptance /></RoleGuard>} />
        <Route path="/admin/AttendanceManagement" element={<RoleGuard allowedRoles={['admin']}><AdminAttendanceManagement /></RoleGuard>} />

        {/* Advanced Modules */}
        <Route path="/admin/RecruitmentManagement" element={<RoleGuard allowedRoles={['admin']}><RecruitmentManagement /></RoleGuard>} />
        <Route path="/admin/PerformanceManagement" element={<RoleGuard allowedRoles={['admin']}><PerformanceManagement /></RoleGuard>} />
        <Route path="/admin/TrainingManagement" element={<RoleGuard allowedRoles={['admin']}><TrainingManagement /></RoleGuard>} />
        <Route path="/admin/AssetManagement" element={<RoleGuard allowedRoles={['admin']}><AssetManagement /></RoleGuard>} />
        <Route path="/admin/ExpenseManagement" element={<RoleGuard allowedRoles={['admin']}><ExpenseManagement /></RoleGuard>} />
        <Route path="/admin/DocumentManagement" element={<RoleGuard allowedRoles={['admin']}><DocumentManagement /></RoleGuard>} />
        <Route path="/admin/AnnouncementManagement" element={<RoleGuard allowedRoles={['admin']}><AnnouncementManagement /></RoleGuard>} />
        <Route path="/admin/ComplianceManagement" element={<RoleGuard allowedRoles={['admin']}><ComplianceManagement /></RoleGuard>} />
        <Route path="/admin/ReportsManagement" element={<RoleGuard allowedRoles={['admin']}><ReportsManagement /></RoleGuard>} />
        <Route path="/admin/helpdesk" element={<RoleGuard allowedRoles={['admin']}><AdminHelpdesk /></RoleGuard>} />
        <Route path="/admin/master-data" element={<RoleGuard allowedRoles={['admin']}><AdminMasterDataManagement /></RoleGuard>} />

        {/* Shared Modules (Admin & HR) */}
        <Route path="/admin/ShiftManagement" element={<RoleGuard allowedRoles={['admin', 'hr']}><ShiftManagement /></RoleGuard>} />

        {/* ==========================================
            🔒 SECURE SUPER ADMIN WORKSPACE (God Mode)
           ========================================== */}
        <Route path="/superadmin/dashboard" element={
          <RoleGuard allowedRoles={['superadmin']}>
            <SuperAdminDashboard />
          </RoleGuard>
        } />
        <Route path="/superadmin/roles" element={
          <RoleGuard allowedRoles={['superadmin']}><RoleManagement /></RoleGuard>
        } />
        <Route path="/superadmin/plans" element={
          <RoleGuard allowedRoles={['superadmin']}><PlanManagement /></RoleGuard>
        } />
        <Route path="/superadmin/master-data" element={
          <RoleGuard allowedRoles={['superadmin']}>
            <MasterDataManagement />
          </RoleGuard>
        } />
        <Route path="/superadmin/security" element={
          <RoleGuard allowedRoles={['superadmin']}>
            <SecurityAuditConsole />
          </RoleGuard>
        } />
        <Route path="/superadmin/helpdesk" element={
          <RoleGuard allowedRoles={['superadmin']}>
            <SupportHelpdesk />
          </RoleGuard>
        } />

        {/* ==========================================
            ⚠️ FALLBACK CATCH-ALL
           ========================================== */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}