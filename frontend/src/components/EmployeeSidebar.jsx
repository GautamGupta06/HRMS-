import { useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import GlobalChat from '../admin/GlobalChat';

export default function EmployeeSidebar({ activeModule, setActiveModule }) {
    const navigate = useNavigate();
    const location = useLocation();
    const scrollRef = useRef(null);
    const [empData, setEmpData] = useState(null);
    const [isMobileOpen, setIsMobileOpen] = useState(false);

    useEffect(() => {
        const fetchEmpProfile = async () => {
            const cached = sessionStorage.getItem('empProfileData');
            if (cached) {
                try { setEmpData(JSON.parse(cached)); } catch (err) { console.error('Cache parse error', err); }
                return;
            }
            try {
                const token = localStorage.getItem('authToken');
                if (!token) return;
                const res = await fetch('/api/employees/profile', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    sessionStorage.setItem('empProfileData', JSON.stringify(data));
                    setEmpData(data.employee || data);
                }
            } catch (err) {
                console.error('Employee Sidebar profile fetch error:', err);
            }
        };
        fetchEmpProfile();

        const savedScroll = sessionStorage.getItem('empSidebarScroll');
        if (scrollRef.current && savedScroll) {
            scrollRef.current.scrollTop = parseInt(savedScroll, 10);
        }

        const handleScroll = (e) => {
            sessionStorage.setItem('empSidebarScroll', e.target.scrollTop);
        };

        const currentRef = scrollRef.current;
        if (currentRef) currentRef.addEventListener('scroll', handleScroll);
        return () => {
            if (currentRef) currentRef.removeEventListener('scroll', handleScroll);
        };
    }, []);

    const [activeFeatures, setActiveFeatures] = useState(null);
    const [isInTeam, setIsInTeam] = useState(true);

    useEffect(() => {
        const fetchFeaturesAndTeam = async () => {
            try {
                const token = localStorage.getItem('authToken');
                if (!token) return;
                
                // Fetch features
                // Always fetch fresh features (no cache) to reflect latest subscription/plan
                const resFeatures = await fetch('/api/auth/active-features', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (resFeatures.ok) {
                    const data = await resFeatures.json();
                    sessionStorage.setItem('activeFeatures', JSON.stringify(data));
                    setActiveFeatures(data);
                }

                // Check if user is in a team
                const resTeam = await fetch('/api/employees/my-team', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (resTeam.ok) {
                    const data = await resTeam.json();
                    setIsInTeam(data && data.length > 0);
                }
            } catch (err) {
                console.error('Failed to load features/team in sidebar:', err);
            }
        };
        fetchFeaturesAndTeam();
    }, []);

    const navItems = [
        { id: 'profile', label: 'My Profile', icon: '👤', path: '/employee/profile' },
        { id: 'dashboard', label: 'Dashboard', icon: '📊', path: '/employee/dashboard' },
        { id: 'attendance', label: 'Attendance', icon: '⏱️', path: '/employee/attendance' },
        { id: 'leave', label: 'Apply for Leave', icon: '📅', path: '/employee/leave' },
        { id: 'payroll', label: 'Payroll & Salary', icon: '💰', path: '/employee/payroll' },
        { id: 'training', label: 'Training', icon: '🎓', path: '/employee/training' },
        { id: 'projects', label: 'Projects', icon: '💼', path: '/employee/projects' },
        { id: 'performance', label: 'Performance', icon: '📈', path: '/employee/performance' },
        { id: 'assets', label: 'My Assets', icon: '💻', path: '/employee/assets' },
        { id: 'expenses', label: 'Expenses', icon: '💵', path: '/employee/expenses' },
        { id: 'documents', label: 'Documents', icon: '📁', path: '/employee/documents' },
        { id: 'announcements', label: 'Announcements', icon: '📋', path: '/employee/announcements' },
        { id: 'compliance', label: 'Compliance', icon: '⚖️', path: '/employee/compliance' },
        { id: 'helpdesk', label: 'Helpdesk', icon: '🎧', path: '/employee/helpdesk' },
    ];

    const featureMapping = {
        attendance: 'attendance',
        leave: 'leave',
        payroll: 'payroll',
        training: 'training',
        performance: 'performance',
        assets: 'asset',
        expenses: 'expense',
        documents: 'documents',
        announcements: 'announcement',
        projects: 'projects',
        compliance: 'compliance',
    };

    const filteredNavItems = navItems.filter(item => {
        if (item.id === 'projects') return true;
        const featureKey = featureMapping[item.id];
        if (featureKey === undefined) return true;
        return activeFeatures ? !!activeFeatures[featureKey] : true;
    });

    const handleNavigation = (id, path) => {
        setIsMobileOpen(false);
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

    return (
        <>
            {/* ── MOBILE TOGGLE ── */}
            <button 
                type="button" 
                className="emp-mobile-toggle" 
                onClick={() => setIsMobileOpen(!isMobileOpen)}
            >
                {isMobileOpen ? '✕' : '☰'}
            </button>

            {/* ── MOBILE BACKDROP ── */}
            {isMobileOpen && <div className="emp-sidebar-backdrop" onClick={() => setIsMobileOpen(false)} />}

            <aside className={`fixed inset-y-0 left-0 w-64 h-screen bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 z-50 select-none emp-sidebar ${isMobileOpen ? 'emp-sidebar--open' : ''}`}>

                {/* --- 1. FIXED TOP HEADER --- */}
                <div className="flex-none p-4 md:p-6 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-3 px-2 py-1">
                        <div className="w-10 h-10 rounded-xl bg-linear-to-br from-rose-400 to-rose-600 flex items-center justify-center text-white text-sm font-bold shadow-md shadow-rose-200 shrink-0 overflow-hidden relative">
                            {empData?.company?.companyLogo || empData?.companyLogo ? (
                                <img src={empData.company?.companyLogo || empData.companyLogo} alt="Logo" className="w-full h-full object-cover" />
                            ) : (
                                <div className="flex flex-col gap-0.5">
                                    <span className="text-white font-black text-lg">⚡</span>
                                </div>
                            )}
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-base font-black text-slate-900 tracking-tight leading-none truncate">
                                {empData?.company?.companyName || empData?.companyName || 'NEXUS'}
                            </h2>
                            <span className="text-[10px] font-bold text-slate-400 font-mono mt-1 block tracking-tighter truncate">
                                SINCE {empData?.company?.companyStartDate ? new Date(empData.company.companyStartDate).getFullYear() : empData?.companyStartDate ? new Date(empData.companyStartDate).getFullYear() : 2026}
                            </span>
                        </div>
                    </div>
                </div>

                {/* --- 2. SCROLLABLE MIDDLE NAVIGATION --- */}
                <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 md:px-4 emp-custom-scrollbar pb-4 pt-4">
                    <nav className="space-y-1.5">
                        <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 mb-4 mt-2">
                            Employee Access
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
                                    <span className="tracking-tight">{item.label}</span>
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
                                {empData?.profilePhoto ? (
                                    <img src={empData.profilePhoto} alt="User" className="w-full h-full object-cover bg-white" />
                                ) : (
                                    empData?.name ? empData.name.charAt(0).toUpperCase() : 'E'
                                )}
                            </div>
                            <div className="text-left min-w-0">
                                <span className="block text-xs font-bold text-slate-900 leading-none truncate tracking-tight">
                                    {empData?.name || 'Employee'}
                                </span>
                                <span className="text-[9px] text-rose-600 font-bold uppercase tracking-widest mt-1.5 block truncate">
                                    {empData?.role || 'Staff'} · {empData?.department || 'Operations'}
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

            <style>{`
                .emp-custom-scrollbar::-webkit-scrollbar { width: 4px; }
                .emp-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .emp-custom-scrollbar::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 10px; }
                .dark .emp-custom-scrollbar::-webkit-scrollbar-thumb { background-color: #475569; }

                .emp-mobile-toggle {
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
                .emp-sidebar-backdrop {
                    display: none;
                    position: fixed;
                    inset: 0;
                    background: rgba(17, 24, 39, 0.55);
                    z-index: 45;
                }

                @media (max-width: 1024px) {
                    .emp-mobile-toggle {
                        display: flex;
                    }
                    .emp-sidebar {
                        transform: translateX(-100%);
                        transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    }
                    .emp-sidebar--open {
                        transform: translateX(0);
                        box-shadow: 4px 0 24px rgba(0,0,0,0.15);
                    }
                    .emp-sidebar-backdrop {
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
            <GlobalChat />
        </>
    );
}
