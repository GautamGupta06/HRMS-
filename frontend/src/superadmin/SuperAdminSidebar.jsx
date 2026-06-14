import { useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';

// ── SVG ICON COMPONENTS ────────────────────────────────────────────────
const Icon = ({ d, size = 16, stroke = 'currentColor', fill = 'none' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        {Array.isArray(d) ? d.map((path, i) => <path key={i} d={path} />) : <path d={d} />}
    </svg>
);

const ICONS = {
    analytics:       'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    companies:       ['M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4'],
    billing:         ['M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z'],
    plans:           ['M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4'],
    coupons:         ['M7 7h.01M17 17h.01M7 17h.01M17 7h.01M3 10h18M3 14h18m-9-7v14'],
    users:           ['M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z'],
    team:            ['M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z'],
    broadcast:       ['M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z'],
    settings:        ['M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z', 'M15 12a3 3 0 11-6 0 3 3 0 016 0z'],
    integrations:    ['M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1'],
    sso:             'M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z',
    'hr-oversight':  ['M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z'],
    reports:         ['M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'],
    'data-management': ['M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4'],
    roles:           ['M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z'],
    'master-data':   ['M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4'],
    security:        ['M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z'],
    helpdesk:        ['M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z'],
    logout:          ['M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1'],
    external:        ['M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14'],
    bolt:            'M13 10V3L4 14h7v7l9-11h-7z',
};

export default function SuperAdminSidebar({ activeTab, setActiveTab }) {
    const navigate = useNavigate();
    const location = useLocation();
    const scrollRef = useRef(null);
    const [saData] = useState({ name: 'Super Admin', email: 'superadmin@hrms.com' });

    useEffect(() => {
        const savedScroll = sessionStorage.getItem('saSidebarScroll');
        if (scrollRef.current && savedScroll) scrollRef.current.scrollTop = parseInt(savedScroll, 10);
        const handleScroll = (e) => sessionStorage.setItem('saSidebarScroll', e.target.scrollTop);
        const ref = scrollRef.current;
        if (ref) ref.addEventListener('scroll', handleScroll);
        return () => { if (ref) ref.removeEventListener('scroll', handleScroll); };
    }, []);

    const navGroups = [
        {
            label: 'Overview',
            items: [
                { id: 'analytics',       label: 'Dashboard',          icon: 'analytics',        path: null },
            ]
        },
        {
            label: 'Companies & Billing',
            items: [
                { id: 'companies',       label: 'Company Registry',   icon: 'companies',        path: null },
                { id: 'billing-revenue', label: 'Billing & Revenue',  icon: 'billing',          path: null },
            ]
        },
        {
            label: 'User Management',
            items: [
                { id: 'users',           label: 'Global Users',       icon: 'users',            path: null },
                { id: 'team',            label: 'SA Team',            icon: 'team',             path: null },
            ]
        },
        {
            label: 'Platform',
            items: [
                { id: 'broadcast',       label: 'Broadcasts',         icon: 'broadcast',        path: null },
                { id: 'settings',        label: 'App Configuration',  icon: 'settings',         path: null },
                { id: 'integrations',    label: 'API & Integrations', icon: 'integrations',     path: null },
                { id: 'sso',             label: 'SSO Management',     icon: 'sso',              path: null },
            ]
        },
        {
            label: 'Governance',
            items: [
                { id: 'hr-oversight',    label: 'HR Oversight',       icon: 'hr-oversight',     path: null },
                { id: 'reports',         label: 'Reports & Exports',  icon: 'reports',          path: null },
                { id: 'data-management', label: 'Data Management',    icon: 'data-management',  path: null },
            ]
        },
        {
            label: 'Modules',
            items: [
                { id: 'roles',           label: 'Role & Permissions', icon: 'roles',            path: '/superadmin/roles' },
                { id: 'master-data',     label: 'Master Data',        icon: 'master-data',      path: '/superadmin/master-data' },
                { id: 'security',        label: 'Audit & Security',   icon: 'security',         path: '/superadmin/security' },
                { id: 'helpdesk',        label: 'Support Helpdesk',   icon: 'helpdesk',         path: '/superadmin/helpdesk' },
            ]
        }
    ];

    const handleNav = (item) => {
        if (item.path) {
            navigate(item.path);
        } else {
            if (setActiveTab) {
                setActiveTab(item.id);
            } else {
                navigate('/superadmin/dashboard', { state: { initialTab: item.id } });
            }
        }
        setIsMobileOpen(false); // Close sidebar on mobile after navigation
    };

    const handleLogout = () => {
        localStorage.clear();
        sessionStorage.clear();
        navigate('/');
    };

    const getIsActive = (item) => {
        if (item.path) return location.pathname === item.path;
        return activeTab === item.id;
    };

    const [isMobileOpen, setIsMobileOpen] = useState(false);

    return (
        <>
            {/* ── MOBILE TOGGLE ── */}
            <button className="sa-mobile-toggle" onClick={() => setIsMobileOpen(!isMobileOpen)}>
                <Icon d={isMobileOpen ? ['M6 18L18 6M6 6l12 12'] : ['M4 6h16M4 12h16M4 18h16']} size={24} />
            </button>

            {/* ── MOBILE BACKDROP ── */}
            {isMobileOpen && <div className="sa-sidebar-backdrop" onClick={() => setIsMobileOpen(false)} />}

            <aside className={`sa-sidebar ${isMobileOpen ? 'sa-sidebar--open' : ''}`}>
                {/* ── BRAND HEADER ── */}
                <div className="sa-sidebar-header">
                    <div className="sa-brand-logo">
                        <Icon d={ICONS.bolt} size={16} fill="white" stroke="white" />
                    </div>
                    <div className="sa-brand-text">
                        <div className="sa-brand-name">God Mode</div>
                        <div className="sa-brand-sub">Super Admin Console</div>
                    </div>
                    <div className="sa-live-dot" title="System Live" />
                </div>

                {/* ── SCROLLABLE NAV ── */}
                <div ref={scrollRef} className="sa-nav-scroll">
                    {navGroups.map((group) => (
                        <div key={group.label} className="sa-nav-group">
                            <span className="sa-nav-group-label">{group.label}</span>
                            {group.items.map((item) => {
                                const active = getIsActive(item);
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        className={`sa-nav-item${active ? ' sa-nav-item--active' : ''}`}
                                        onClick={() => handleNav(item)}
                                    >
                                        <span className="sa-nav-icon">
                                            <Icon d={ICONS[item.icon]} size={15} />
                                        </span>
                                        <span className="sa-nav-label">{item.label}</span>
                                        {item.path && (
                                            <span className="sa-nav-external">
                                                <Icon d={ICONS.external} size={11} />
                                            </span>
                                        )}
                                        {active && <span className="sa-active-bar" />}
                                    </button>
                                );
                            })}
                        </div>
                    ))}
                </div>

                {/* ── USER FOOTER ── */}
                <div className="sa-sidebar-footer">
                    <div className="sa-user-card" onClick={handleLogout} title="Click to Logout">
                        <div className="sa-user-avatar">SA</div>
                        <div className="sa-user-info">
                            <span className="sa-user-name">{saData.name}</span>
                            <span className="sa-user-role">God Mode · Owner</span>
                        </div>
                        <span className="sa-logout-icon">
                            🚪
                        </span>
                    </div>
                </div>
            </aside>

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');

                .sa-sidebar {
                    position: fixed;
                    inset-y: 0;
                    left: 0;
                    width: 256px;
                    height: 100vh;
                    background: #ffffff;
                    border-right: 1px solid #f3f4f6;
                    display: flex;
                    flex-direction: column;
                    z-index: 50;
                    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
                    user-select: none;
                }

                /* ── HEADER ── */
                .sa-sidebar-header {
                    flex: none;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 20px 16px 16px;
                    border-bottom: 1px solid #f3f4f6;
                    position: relative;
                }
                .sa-brand-logo {
                    width: 34px;
                    height: 34px;
                    border-radius: 9px;
                    background: linear-gradient(135deg, #f43f5e, #e11d48);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    box-shadow: 0 4px 14px rgba(225, 29, 72, 0.5);
                }
                .sa-brand-text { flex: 1; min-width: 0; }
                .sa-brand-name {
                    font-size: 13.5px;
                    font-weight: 800;
                    color: #111827;
                    letter-spacing: -0.02em;
                    line-height: 1;
                }
                .sa-brand-sub {
                    font-size: 9.5px;
                    color: #475569;
                    font-weight: 600;
                    margin-top: 3px;
                    letter-spacing: 0.06em;
                    text-transform: uppercase;
                }
                .sa-live-dot {
                    width: 7px;
                    height: 7px;
                    border-radius: 50%;
                    background: #22c55e;
                    flex-shrink: 0;
                    animation: sa-pulse-live 2.5s ease-in-out infinite;
                }
                @keyframes sa-pulse-live {
                    0%, 100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.4); }
                    50% { box-shadow: 0 0 0 5px rgba(34, 197, 94, 0); }
                }

                /* ── NAV SCROLL ── */
                .sa-nav-scroll {
                    flex: 1;
                    overflow-y: auto;
                    padding: 10px 8px;
                }
                .sa-nav-scroll::-webkit-scrollbar { width: 3px; }
                .sa-nav-scroll::-webkit-scrollbar-track { background: transparent; }
                .sa-nav-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 10px; }

                /* ── GROUP ── */
                .sa-nav-group { margin-bottom: 6px; }
                .sa-nav-group-label {
                    display: block;
                    font-size: 9px;
                    font-weight: 700;
                    color: #334155;
                    text-transform: uppercase;
                    letter-spacing: 0.14em;
                    padding: 10px 10px 5px;
                }

                /* ── NAV ITEM ── */
                .sa-nav-item {
                    width: 100%;
                    display: flex;
                    align-items: center;
                    gap: 9px;
                    padding: 8px 10px;
                    border-radius: 8px;
                    border: 1px solid transparent;
                    background: transparent;
                    color: #4b5563;
                    font-size: 12.5px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.15s ease;
                    text-align: left;
                    position: relative;
                    letter-spacing: -0.01em;
                }
                .sa-nav-item:hover {
                    background: #f3f4f6;
                    color: #111827;
                }
                .sa-nav-item--active {
                    background: #ffe4e6 !important;
                    color: #e11d48 !important;
                    border-color: #fecdd3 !important;
                    font-weight: 600 !important;
                }
                .sa-active-bar {
                    position: absolute;
                    left: -8px;
                    top: 50%;
                    transform: translateY(-50%);
                    width: 3px;
                    height: 60%;
                    border-radius: 0 3px 3px 0;
                    background: #e11d48;
                }
                .sa-nav-icon {
                    display: flex;
                    align-items: center;
                    flex-shrink: 0;
                    opacity: 0.7;
                    transition: opacity 0.15s;
                }
                .sa-nav-item:hover .sa-nav-icon,
                .sa-nav-item--active .sa-nav-icon { opacity: 1; }
                .sa-nav-label { flex: 1; }
                .sa-nav-external {
                    display: flex;
                    align-items: center;
                    flex-shrink: 0;
                    opacity: 0.3;
                }

                /* ── FOOTER ── */
                .sa-sidebar-footer {
                    flex: none;
                    padding: 12px 10px;
                    border-top: 1px solid #f3f4f6;
                }
                .sa-user-card {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 10px 12px;
                    border-radius: 10px;
                    background: #f9fafb;
                    border: 1px solid #f3f4f6;
                    cursor: pointer;
                    transition: all 0.2s;
                }
                .sa-user-card:hover {
                    background: rgba(239, 68, 68, 0.08);
                    border-color: rgba(239, 68, 68, 0.2);
                }
                .sa-user-avatar {
                    width: 32px;
                    height: 32px;
                    border-radius: 8px;
                    background: linear-gradient(135deg, #f43f5e, #be123c);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 10px;
                    font-weight: 900;
                    color: #fff;
                    flex-shrink: 0;
                }
                .sa-user-info { flex: 1; min-width: 0; }
                .sa-user-name {
                    display: block;
                    font-size: 12px;
                    font-weight: 700;
                    color: #111827;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .sa-user-role {
                    display: block;
                    font-size: 9.5px;
                    color: #e11d48;
                    font-weight: 600;
                    text-transform: uppercase;
                    letter-spacing: 0.05em;
                    margin-top: 1px;
                }
                .sa-logout-icon {
                    display: flex;
                    align-items: center;
                    flex-shrink: 0;
                    color: #475569;
                    transition: color 0.2s, transform 0.2s;
                }
                .sa-user-card:hover .sa-logout-icon { color: #ef4444; transform: translateX(2px); }

                /* ── RESPONSIVE STYLES ── */
                .sa-mobile-toggle {
                    display: none;
                    position: fixed;
                    top: 16px;
                    left: 16px;
                    z-index: 60;
                    background: #ffffff;
                    border: 1px solid #f3f4f6;
                    border-radius: 8px;
                    padding: 8px;
                    cursor: pointer;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
                    color: #111827;
                }
                .sa-sidebar-backdrop {
                    display: none;
                    position: fixed;
                    inset: 0;
                    background: rgba(17, 24, 39, 0.6);
                    backdrop-filter: blur(4px);
                    z-index: 45;
                }

                @media (max-width: 1024px) {
                    .sa-mobile-toggle {
                        display: block;
                    }
                    .sa-sidebar {
                        transform: translateX(-100%);
                        transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    }
                    .sa-sidebar--open {
                        transform: translateX(0);
                        box-shadow: 4px 0 24px rgba(0,0,0,0.1);
                    }
                    .sa-sidebar-backdrop {
                        display: block;
                    }
                    /* Reset inline margin for main content wrappers */
                    div[style*="margin-left: 256px"],
                    div[style*="margin-left:256px"] {
                        margin-left: 0 !important;
                    }
                }
            `}</style>
        </>
    );
}
