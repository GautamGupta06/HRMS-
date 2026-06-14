import { useNavigate, useLocation } from 'react-router-dom';
import GlobalChat from '../admin/GlobalChat';
import { useEffect, useRef, useState } from 'react';

export default function AdminSidebar({ activeModule, setActiveModule }) {
    const navigate = useNavigate();
    const location = useLocation();
    const scrollRef = useRef(null);
    const [adminData, setAdminData] = useState(null);
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const lastCheckedUpgradeRef = useRef(false);

    useEffect(() => {
        const fetchAdminProfile = async () => {
            const cached = sessionStorage.getItem('adminProfileData');
            if (cached) {
                try {
                    setAdminData(JSON.parse(cached));
                } catch {
                    sessionStorage.removeItem('adminProfileData');
                }
                return;
            }
            try {
                const token = localStorage.getItem('authToken');
                if (!token) return;
                const res = await fetch('/api/auth/admin-profile', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    sessionStorage.setItem('adminProfileData', JSON.stringify(data));
                    setAdminData(data);
                }
            } catch (err) {
                console.error('Admin Sidebar profile fetch error:', err);
            }
        };
        fetchAdminProfile();

        // Listen for storage changes (when cache is cleared after upgrade)
        const handleStorageChange = (e) => {
            if (e.key === 'adminProfileData' && e.newValue === null) {
                // Cache was cleared, refetch immediately
                fetchAdminProfile();
            }
        };

        // Listen for custom event when subscription is updated
        const handleSubscriptionUpdate = () => {
            sessionStorage.removeItem('adminProfileData');
            // Force immediate refetch
            const token = localStorage.getItem('authToken');
            if (token) {
                fetch('/api/auth/admin-profile', {
                    headers: { Authorization: `Bearer ${token}` }
                })
                    .then(res => res.ok && res.json())
                    .then(data => {
                        if (data) {
                            console.log('Subscription updated - new data:', data);
                            sessionStorage.setItem('adminProfileData', JSON.stringify(data));
                            setAdminData(data);
                        }
                    })
                    .catch(err => console.error('Failed to refetch after upgrade:', err));
            }
        };

        window.addEventListener('storage', handleStorageChange);
        window.addEventListener('subscriptionUpdated', handleSubscriptionUpdate);

        const savedScroll = sessionStorage.getItem('adminSidebarScroll');
        if (scrollRef.current && savedScroll) {
            scrollRef.current.scrollTop = parseInt(savedScroll, 10);
        }

        const handleScroll = (e) => {
            sessionStorage.setItem('adminSidebarScroll', e.target.scrollTop);
        };

        const currentRef = scrollRef.current;
        if (currentRef) currentRef.addEventListener('scroll', handleScroll);
        return () => {
            if (currentRef) currentRef.removeEventListener('scroll', handleScroll);
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener('subscriptionUpdated', handleSubscriptionUpdate);
        };
    }, []);

    // Refetch admin profile when returning from upgrade page
    useEffect(() => {
        if (location.pathname !== '/admin/upgrade' && lastCheckedUpgradeRef.current) {
            // User just returned from upgrade page, refetch to get updated subscription status
            lastCheckedUpgradeRef.current = false;
            sessionStorage.removeItem('adminProfileData');
            const token = localStorage.getItem('authToken');
            if (token) {
                fetch('/api/auth/admin-profile', {
                    headers: { Authorization: `Bearer ${token}` }
                })
                    .then(res => res.ok && res.json())
                    .then(data => {
                        if (data) {
                            sessionStorage.setItem('adminProfileData', JSON.stringify(data));
                            setAdminData(data);
                        }
                    })
                    .catch(err => console.error('Refetch admin profile error:', err));
            }
        }
        if (location.pathname === '/admin/upgrade') {
            lastCheckedUpgradeRef.current = true;
        }
    }, [location.pathname]);

    const [activeFeatures, setActiveFeatures] = useState(null);

    useEffect(() => {
        const fetchFeatures = async () => {
            try {
                const token = localStorage.getItem('authToken');
                if (!token) return;
                // Always fetch fresh — never rely on stale session cache
                const res = await fetch('/api/auth/active-features', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    sessionStorage.setItem('activeFeatures', JSON.stringify(data));
                    setActiveFeatures(data);
                }
            } catch (err) {
                console.error('Failed to fetch active features:', err);
            }
        };
        fetchFeatures();

        // Refetch active features if subscription updates
        const handleSubUpdate = () => {
            sessionStorage.removeItem('activeFeatures');
            fetchFeatures();
        };
        window.addEventListener('subscriptionUpdated', handleSubUpdate);
        return () => {
            window.removeEventListener('subscriptionUpdated', handleSubUpdate);
        };
    }, []);

    const navItems = [
        { id: 'profile', label: 'Profile', icon: '👤', path: '/admin/Profile' },
        { id: 'dashboard', label: 'Dashboard', icon: '📊', path: '/admin/Dashboard' },
        { id: 'departments', label: 'Departments', icon: '🏢', path: '/admin/Departments' },
        { id: 'designations', label: 'Designations', icon: '🏷️', path: '/admin/Designations' },
        { id: 'employees', label: 'Employees', icon: '👥', path: '/admin/Employees' },
        { id: 'recruitment', label: 'Recruitment', icon: '🎁', path: '/admin/RecruitmentManagement' },
        { id: 'onboard', label: 'Onboard Staff', icon: '✏', path: '/admin/CreateUser' },
        { id: 'salary', label: 'Payroll', icon: '💵', path: '/admin/SalaryManagement' },
        { id: 'attendance', label: 'Staff Attendance', icon: '📋', path: '/admin/AttendanceManagement' },
        { id: 'leaves', label: 'Review Leaves', icon: '📅', path: '/admin/LeaveAcceptance' },
        { id: 'performance', label: 'Performance', icon: '📈', path: '/admin/PerformanceManagement' },
        { id: 'training', label: 'Training', icon: '🎓', path: '/admin/TrainingManagement' },
        { id: 'projects', label: 'Projects', icon: '💼', path: '/admin/Projects' },
        { id: 'assets', label: 'Assets', icon: '💻', path: '/admin/AssetManagement' },
        { id: 'expenses', label: 'Expenses', icon: '💰', path: '/admin/ExpenseManagement' },
        { id: 'documents', label: 'Documents', icon: '📁', path: '/admin/DocumentManagement' },
        { id: 'announcements', label: 'Announcements', icon: '📋', path: '/admin/AnnouncementManagement' },
        { id: 'compliance', label: 'Compliance', icon: '⚖️', path: '/admin/ComplianceManagement' },
        { id: 'reports', label: 'Reports', icon: '📊', path: '/admin/ReportsManagement' },
        { id: 'helpdesk', label: 'Support Helpdesk', icon: '💬', path: '/admin/helpdesk' },
        { id: 'settings', label: 'Company Settings', icon: '⚙️', path: '/admin/Settings' },
        { id: 'subscriptions', label: 'Subscriptions', icon: '💳', path: '/admin/upgrade' }
    ];

    const featureMapping = {
        attendance: 'attendance',
        leaves: 'leave',
        salary: 'payroll',
        performance: 'performance',
        recruitment: 'recruitment',
        training: 'training',
        assets: 'asset',
        expenses: 'expense',
        documents: 'documents',
        announcements: 'announcement',
        compliance: 'compliance',
        projects: 'projects'
    };

    const filteredNavItems = navItems.filter(item => {
        const featureKey = featureMapping[item.id];
        if (featureKey === undefined) return true; // core items always allowed
        return activeFeatures ? !!activeFeatures[featureKey] : true; // fallback to true during load
    });

    const handleNavigation = (id, path) => {
        setIsMobileOpen(false);
        if (isSubscriptionBlocked && path !== '/admin/upgrade') {
            navigate('/admin/upgrade');
            return;
        }
        if (setActiveModule) {
            setActiveModule(id);
        } else {
            navigate(path);
        }
    };

    const handleLogout = () => {
        const saToken = localStorage.getItem('superAdminAuthToken');
        if (saToken) {
            localStorage.setItem('authToken', saToken);
            localStorage.setItem('userRole', 'superadmin');
            localStorage.removeItem('superAdminAuthToken');
            sessionStorage.clear();
            window.location.href = '/superadmin/dashboard';
        } else {
            localStorage.clear();
            sessionStorage.clear();
            navigate('/');
        }
    };

    const isPlanExpired = adminData?.subscriptionExpiry ? new Date(adminData.subscriptionExpiry) < new Date() : false;
    const isNoPlan = adminData ? (!adminData.hasPaidTier || adminData.selectedPlanName === 'None') : false;
    const isSubscriptionBlocked = adminData && (isPlanExpired || isNoPlan) && !localStorage.getItem('superAdminAuthToken');

    const expiryDate = adminData?.subscriptionExpiry ? new Date(adminData.subscriptionExpiry) : null;
    const today = new Date();
    const msLeft = expiryDate ? expiryDate.getTime() - today.getTime() : 0;
    const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));
    const showReminder = expiryDate && daysLeft > 0 && daysLeft <= 7 && !localStorage.getItem('superAdminAuthToken');

    return (
        <>
            {isSubscriptionBlocked && location.pathname !== '/admin/upgrade' && (
                <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4" style={{zIndex: 9999}}>
                    <div className="bg-white rounded-4xl p-8 max-w-md w-full text-center shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-2 bg-linear-to-r from-rose-500 to-orange-500"></div>
                        <span className="text-5xl mb-4 block mt-2">⏳</span>
                        <h2 className="text-2xl font-black text-slate-900 mb-2 uppercase tracking-tight">Plan Expired</h2>
                        <p className="text-slate-500 font-bold mb-8 text-sm leading-relaxed">
                            Your subscription has expired or no active plan was found. You must renew or select a plan to continue using the workspace.
                        </p>
                        <button 
                            onClick={() => navigate('/admin/upgrade')} 
                            className="w-full bg-linear-to-r from-rose-500 to-orange-600 text-white font-black py-4 rounded-2xl uppercase tracking-widest shadow-xl hover:scale-[1.02] transition-transform"
                        >
                            Checkout / Renew Plan
                        </button>
                    </div>
                </div>
            )}

            {/* ── MOBILE TOGGLE ── */}
            <button 
                type="button" 
                className="admin-mobile-toggle" 
                onClick={() => setIsMobileOpen(!isMobileOpen)}
            >
                {isMobileOpen ? '✕' : '☰'}
            </button>

            {/* ── MOBILE BACKDROP ── */}
            {isMobileOpen && <div className="admin-sidebar-backdrop" onClick={() => setIsMobileOpen(false)} />}

            <aside className={`fixed inset-y-0 left-0 w-64 h-screen bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 z-50 select-none text-slate-600 admin-sidebar ${isMobileOpen ? 'admin-sidebar--open' : ''}`}>

                {/* --- 1. FIXED TOP HEADER --- */}
                <div className="flex-none p-4 md:p-6 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-3 px-2 py-1">
                        <div className="w-10 h-10 rounded-xl bg-linear-to-br from-rose-400 to-rose-600 flex items-center justify-center text-xl shadow-md shadow-rose-200 shrink-0 overflow-hidden relative">
                            {adminData?.companyLogo ? (
                                <img src={adminData.companyLogo} alt="Logo" className="w-full h-full object-cover bg-white" />
                            ) : (
                                <span className="text-white font-black text-lg">⚡</span>
                            )}
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-base font-black text-slate-900 tracking-tight leading-none truncate">
                                {adminData?.companyName || 'NEXUS'}
                            </h2>
                            
                            <span className="text-[10px] font-bold text-slate-400 font-mono mt-1 block tracking-tighter truncate">
                                SINCE {adminData?.companyStartDate ? new Date(adminData.companyStartDate).getFullYear() : 2026}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Subscription Expiry Warning Alert Banner */}
                {showReminder && (
                    <div className="mx-4 mb-3 p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 rounded-xl flex items-start gap-2 shadow-xs">
                        <span className="text-sm">⚠️</span>
                        <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider">Subscription Alert</p>
                            <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300/90 leading-tight mt-0.5">
                                Plan expires in {daysLeft} day{daysLeft > 1 ? 's' : ''}. Please renew soon.
                            </p>
                        </div>
                    </div>
                )}

                {/* --- 2. SCROLLABLE MIDDLE NAVIGATION --- */}
                <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 md:px-4 admin-custom-scrollbar pb-4 pt-4">
                    <nav className="space-y-1.5">
                        <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 mb-4 mt-2">
                            Admin Access
                        </span>
                        {filteredNavItems.map((item) => {
                            const isSelected = activeModule === item.id || location.pathname === item.path;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => handleNavigation(item.id, item.path)}
                                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all duration-200 border relative ${isSelected
                                        ? 'bg-rose-50 text-rose-600 border-rose-100 shadow-sm'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border-transparent'
                                        }`}
                                >
                                    {isSelected && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-3/5 bg-rose-600 rounded-r-md"></div>}
                                    <span className={`text-lg leading-none transition-colors ${isSelected ? 'text-rose-600' : 'text-slate-400'}`}>{item.icon}</span>
                                    <span className="tracking-wide">{item.label}</span>
                                </button>
                            );
                        })}
                    </nav>
                </div>

                {/* --- 3. FIXED BOTTOM FOOTER --- */}
                <div className="flex-none p-4 pt-4 border-t border-slate-100 bg-slate-50/50">
                    <div
                        onClick={handleLogout}
                        className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200 shadow-sm hover:border-rose-200 hover:shadow-md transition-all group cursor-pointer"
                        title="Click to Logout"
                    >
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-linear-to-br from-rose-400 to-rose-600 flex items-center justify-center text-white text-xs font-black shadow-sm shrink-0 overflow-hidden relative">
                                {adminData?.companyLogo ? (
                                    <img src={adminData.companyLogo} alt="User" className="w-full h-full object-cover bg-white" />
                               ) : (
                                    <span>A</span>
                                )}
                            </div>
                            <div className="text-left min-w-0">
                                <span className="block text-xs font-bold text-slate-900 leading-none truncate tracking-tight">
                                    {adminData?.name || 'Admin'}
                                </span>
                                <span className="text-[9px] text-rose-600 font-bold uppercase tracking-widest mt-1.5 block truncate">
                                    Admin Owner
                                </span>
                            </div>
                        </div>
                        <button
                            type="button"
                            className="p-1.5 rounded-lg text-slate-400 group-hover:text-rose-600 transition-colors"
                            title="Secure Logout"
                        >
                            🚪
                        </button>
                    </div>
                
                </div>
            </aside>

            <GlobalChat />

            <style>{`
                .admin-custom-scrollbar::-webkit-scrollbar { width: 4px; }
                .admin-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .admin-custom-scrollbar::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 10px; }
                .dark .admin-custom-scrollbar::-webkit-scrollbar-thumb { background-color: #475569; }

                .admin-mobile-toggle {
                    display: none;
                    position: fixed;
                    top: 16px;
                    left: 16px;
                    z-index: 60;
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    width: 40px;
                    height: 40px;
                    font-size: 20px;
                    cursor: pointer;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
                    color: #e11d48;
                    align-items: center;
                    justify-content: center;
                }
                .admin-sidebar-backdrop {
                    display: none;
                    position: fixed;
                    inset: 0;
                    background: rgba(17, 24, 39, 0.55);
                    z-index: 45;
                }

                @media (max-width: 1024px) {
                    .admin-mobile-toggle {
                        display: flex;
                    }
                    .admin-sidebar {
                        transform: translateX(-100%);
                        transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    }
                    .admin-sidebar--open {
                        transform: translateX(0);
                        box-shadow: 4px 0 24px rgba(0,0,0,0.5);
                    }
                    .admin-sidebar-backdrop {
                        display: block;
                    }
                    
                    /* Reset inline margin / tailwind margins for main content wrappers */
                    main,
                    .md\\:ml-64,
                    div[style*="margin-left: 256px"],
                    div[style*="margin-left:256px"] {
                        margin-left: 0 !important;
                    }
                }
            `}</style>
        </>
    );
}