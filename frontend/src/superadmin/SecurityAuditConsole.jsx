import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import SuperAdminSidebar from './SuperAdminSidebar';
import NotificationBell from '../components/NotificationBell';

const Svg = ({ d, size = 16 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
    </svg>
);

const ICONS = {
    shield:   ['M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z'],
    log:      ['M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2'],
    sessions: ['M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z'],
    firewall: 'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1',
    warning:  ['M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z'],
    ban:      ['M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636'],
    plus:     'M12 4v16m8-8H4',
    x:        'M6 18L18 6M6 6l12 12',
    trash:    ['M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16'],
    monitor:  ['M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z'],
    zap:      'M13 10V3L4 14h7v7l9-11h-7z',
};

const card = { background:'#fff', borderRadius:16, border:'1px solid #e5e7eb', boxShadow:'0 1px 3px rgba(0,0,0,0.05)', overflow:'hidden' };
const inputSt = { width:'100%', padding:'10px 14px', borderRadius:10, border:'1px solid #e5e7eb', background:'#f9fafb', fontSize:13, fontWeight:500, color:'#111827', outline:'none', boxSizing:'border-box', fontFamily:'inherit', transition:'border 0.15s, box-shadow 0.15s' };

const severityBadge = (sev) => {
    if (sev === 'Critical') return { background:'#fef2f2', color:'#dc2626', border:'1px solid #fecaca' };
    if (sev === 'Warning')  return { background:'#fffbeb', color:'#d97706', border:'1px solid #fde68a' };
    return                         { background:'#eff6ff', color:'#2563eb', border:'1px solid #bfdbfe' };
};

export default function SecurityAuditConsole() {
    const navigate = useNavigate();
    const [activeSubTab, setActiveSubTab] = useState('logs');
    const [logs, setLogs] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [ipRules, setIpRules] = useState([]);
    const [loading, setLoading] = useState(false);
    const [filterCategory, setFilterCategory] = useState('');
    const [filterRole, setFilterRole] = useState('');
    const [filterCompany, setFilterCompany] = useState('');
    const [companies, setCompanies] = useState([]);
    const [devices, setDevices] = useState([]);
    const [ipForm, setIpForm] = useState({ ipAddress: '', ruleType: 'Blacklist', reason: '' });
    const [selectedLog, setSelectedLog] = useState(null);

    // Effect 1: Fire the correct fetch when the sub-tab changes.
    // fetchLiveSessions/fetchIpRules do NOT depend on filters, so they
    // must NOT be re-triggered by filterCategory / filterRole changes.
    useEffect(() => {
        if (activeSubTab === 'logs') fetchAuditLogs();
        if (activeSubTab === 'sessions') fetchLiveSessions();
        if (activeSubTab === 'firewall') fetchIpRules();
        if (activeSubTab === 'devices') fetchDevices();
    }, [activeSubTab]); // eslint-disable-line react-hooks/exhaustive-deps

    // Effect 2: Re-fetch audit logs ONLY when a filter changes AND we are on
    // the logs tab. Skips the fetch entirely on other sub-tabs.
    useEffect(() => {
        if (activeSubTab === 'logs') fetchAuditLogs();
    }, [filterCategory, filterRole, filterCompany]); // eslint-disable-line react-hooks/exhaustive-deps

    // Effect 3: Load companies once for the dropdown filter
    useEffect(() => {
        const loadCompanies = async () => {
            try {
                const token = localStorage.getItem('authToken');
                const res = await fetch('/api/superadmin/companies', { headers: { 'Authorization': `Bearer ${token}` } });
                if (res.ok) setCompanies(await res.json());
            } catch (err) { console.error("Companies fetch failed", err); }
        };
        loadCompanies();
    }, []);


    const fetchAuditLogs = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('authToken');
            let url = `/api/security/logs?`;
            if (filterCategory) url += `category=${filterCategory}&`;
            if (filterRole) url += `userRole=${filterRole}&`;
            if (filterCompany) url += `companyName=${encodeURIComponent(filterCompany)}&`;
            const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
            if (res.ok) setLogs(await res.json());
        } catch (err) { console.error("Logs sync failed", err); }
        setLoading(false);
    };

    const fetchLiveSessions = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch('/api/security/sessions', { headers: { 'Authorization': `Bearer ${token}` } });
            if (res.ok) setSessions(await res.json());
        } catch (err) { console.error("Sessions fetch failed", err); }
        setLoading(false);
    };

    const fetchIpRules = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch('/api/security/ip-rules', { headers: { 'Authorization': `Bearer ${token}` } });
            if (res.ok) setIpRules(await res.json());
        } catch (err) { console.error("Firewall fetch failed", err); }
        setLoading(false);
    };

    const fetchDevices = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch('/api/security/devices', { headers: { 'Authorization': `Bearer ${token}` } });
            if (res.ok) setDevices(await res.json());
        } catch (err) { console.error("Devices fetch failed", err); }
        setLoading(false);
    };

    const updateDeviceStatus = async (id, status) => {
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch(`/api/security/devices/${id}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ status })
            });
            if (res.ok) fetchDevices();
        } catch (err) { alert("Failed to update device status"); }
    };

    const handleForceLogout = async (id) => {
        if (!window.confirm("WARNING: Forcefully terminate this active session immediately?")) return;
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch(`/api/security/sessions/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
            if (res.ok) { alert("Session terminated."); fetchLiveSessions(); }
        } catch (err) { alert("Session dropping failed"); }
    };

    const handleAddIpRule = async (e) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch('/api/security/ip-rules', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(ipForm) });
            if (res.ok) { alert("Firewall rule committed!"); setIpForm({ ipAddress: '', ruleType: 'Blacklist', reason: '' }); fetchIpRules(); }
        } catch (err) { alert("Firewall rule push failed"); }
    };

    const handleRemoveIpRule = async (id) => {
        if (!window.confirm("Remove this IP rule from the firewall?")) return;
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch(`/api/security/ip-rules/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
            if (res.ok) fetchIpRules();
        } catch (err) { alert("Flushing failed"); }
    };

    const handleTriggerSecurityEvent = async (category, details, severity, extra = {}) => {
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch('/api/security/trigger-mock-event', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ category, details, severity, ...extra })
            });
            if (res.ok) fetchAuditLogs();
        } catch (err) { console.error(err); }
    };

    const tabs = [
        { id: 'logs', icon: ICONS.log, label: 'Audit Trail' },
        { id: 'sessions', icon: ICONS.sessions, label: 'Live Sessions' },
        { id: 'firewall', icon: ICONS.firewall, label: 'Firewall Rules' },
        { id: 'devices', icon: ICONS.monitor, label: 'Trusted Devices' },
    ];

    const selectSt = { ...inputSt };

    return (
        <>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
                .sec-root * { font-family:'Inter',sans-serif; box-sizing:border-box; }
                @keyframes sec-fade { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:none} }
                .sec-fade { animation: sec-fade 0.25s ease; }
                .sec-input:focus { border-color:#6366f1 !important; box-shadow:0 0 0 3px rgba(99,102,241,0.12) !important; }
            `}</style>

            <div className="sec-root flex min-h-screen" style={{background:'#f8fafc'}}>
            {/* 
                Pass a real setActiveTab so non-module sidebar links work.
                navigate() carries the target tab in Router state; the dashboard
                reads location.state.initialTab to restore it on mount.
            */}
                <SuperAdminSidebar
                    activeTab="security"
                    setActiveTab={(tab) => navigate('/superadmin/dashboard', { state: { initialTab: tab } })}
                />
                <div style={{flex:1, marginLeft:256, overflowX:'hidden'}}>
                    <div style={{padding:'28px 32px', minHeight:'100vh', display:'flex', flexDirection:'column', gap:24}}>

                        {/* ── HERO HEADER ── */}
                        <div style={{background:'linear-gradient(135deg,#0f172a 0%,#1e293b 100%)',borderRadius:20,padding:'28px 32px',color:'#fff',display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:20}}>
                            <div>
                                <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:10}}>
                                    <span style={{background:'#ef4444',color:'#fff',fontSize:9,fontWeight:800,padding:'3px 8px',borderRadius:20,textTransform:'uppercase',letterSpacing:'0.1em',animation:'sec-pulse 2s infinite'}}>
                                        SecOps Live
                                    </span>
                                </div>
                                <style>{`@keyframes sec-pulse{0%,100%{opacity:1}50%{opacity:0.6}}.sec-pulse-dot{animation:sec-pulse 2s infinite}`}</style>
                                <h1 style={{margin:0,fontSize:24,fontWeight:800,letterSpacing:'-0.02em'}}>Security & Compliance</h1>
                                <p style={{margin:'6px 0 0',fontSize:13,color:'#475569'}}>Real-time audit logging, threat containment, and network firewall management</p>
                            </div>
                            <div style={{display:'flex',alignItems:'center',gap:16}}>
                                <NotificationBell />
                                <div style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:14,padding:14}}>
                                    <p style={{margin:'0 0 8px',fontSize:10,fontWeight:700,color:'#6366f1',textTransform:'uppercase',letterSpacing:'0.1em'}}>Compliance Event Loggers</p>
                                    <div style={{display:'flex',flexWrap:'wrap',gap:7}}>
                                        <button onClick={() => handleTriggerSecurityEvent('LOGIN_FAILED', 'Failed login attempt from 192.168.1.99', 'Warning', { originFile: 'backend/routes/auth.js', originLine: '347', apiRoute: 'POST /api/auth/login', mitigationSteps: 'Check email credentials. Apply temporary firewall block rule if repeated attempts are detected.' })}
                                            style={{background:'rgba(245,158,11,0.15)',border:'1px solid rgba(245,158,11,0.3)',color:'#fbbf24',borderRadius:8,padding:'6px 12px',fontSize:11,fontWeight:700,cursor:'pointer',transition:'all 0.15s'}}
                                            onMouseEnter={e=>e.currentTarget.style.background='rgba(245,158,11,0.3)'}
                                            onMouseLeave={e=>e.currentTarget.style.background='rgba(245,158,11,0.15)'}>
                                            Login Failure
                                        </button>
                                        <button onClick={() => handleTriggerSecurityEvent('SUSPICIOUS_ALERT', 'XSS payload blocked', 'Critical', { originFile: 'backend/middleware/rbac.js', originLine: '38', apiRoute: 'REST Api Endpoint Guard Interceptor', mitigationSteps: '1. Inspect payload logs.\n2. Ban the offending client IP via firewall whitelist/blacklist control.' })}
                                            style={{background:'rgba(239,68,68,0.15)',border:'1px solid rgba(239,68,68,0.3)',color:'#f87171',borderRadius:8,padding:'6px 12px',fontSize:11,fontWeight:700,cursor:'pointer',transition:'all 0.15s'}}
                                            onMouseEnter={e=>e.currentTarget.style.background='rgba(239,68,68,0.3)'}
                                            onMouseLeave={e=>e.currentTarget.style.background='rgba(239,68,68,0.15)'}>
                                            Breach Threat
                                        </button>
                                        <button onClick={() => handleTriggerSecurityEvent('DATA_EXPORT', 'Payroll data exported', 'Info', { originFile: 'backend/controllers/dataManagementController.js', originLine: '84', apiRoute: 'GET /api/data-management/export-ledger', mitigationSteps: 'Auditing action gateway. Verify that the file request matches tenant ledger permissions.' })}
                                            style={{background:'rgba(99,102,241,0.15)',border:'1px solid rgba(99,102,241,0.3)',color:'#a5b4fc',borderRadius:8,padding:'6px 12px',fontSize:11,fontWeight:700,cursor:'pointer',transition:'all 0.15s'}}
                                            onMouseEnter={e=>e.currentTarget.style.background='rgba(99,102,241,0.3)'}
                                            onMouseLeave={e=>e.currentTarget.style.background='rgba(99,102,241,0.15)'}>
                                            Data Export
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ── TAB NAV ── */}
                        <div style={{display:'flex',gap:2,background:'#fff',border:'1px solid #e5e7eb',borderRadius:12,padding:4,width:'fit-content',boxShadow:'0 1px 3px rgba(0,0,0,0.04)'}}>
                            {tabs.map(tab => (
                                <button key={tab.id} onClick={() => setActiveSubTab(tab.id)} style={{
                                    display:'flex',alignItems:'center',gap:7,
                                    padding:'8px 16px',borderRadius:9,border:'none',cursor:'pointer',
                                    fontSize:12,fontWeight:600,transition:'all 0.15s',
                                    background: activeSubTab === tab.id ? '#0f172a' : 'transparent',
                                    color: activeSubTab === tab.id ? '#fff' : '#6b7280',
                                    boxShadow: activeSubTab === tab.id ? '0 2px 8px rgba(15,23,42,0.3)' : 'none',
                                }}>
                                    <Svg d={tab.icon} size={13} />
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        {/* ── AUDIT LOGS ── */}
                        {activeSubTab === 'logs' && (
                            <div className="sec-fade" style={card}>
                                <div style={{padding:'16px 24px',borderBottom:'1px solid #f3f4f6',display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:12}}>
                                    <div style={{display:'flex',alignItems:'center',gap:8}}>
                                        <div style={{width:6,height:6,borderRadius:'50%',background:'#3b82f6'}} />
                                        <h3 style={{margin:0,fontSize:12,fontWeight:700,color:'#374151',textTransform:'uppercase',letterSpacing:'0.08em'}}>Unified Audit Trail</h3>
                                    </div>
                                    <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
                                        <select className="sec-input" value={filterCategory} onChange={e => setFilterCategory(e.target.value)} style={{...selectSt,width:180,padding:'7px 12px',fontSize:12}}>
                                            <option value="">All Categories</option>
                                            <option value="ADMIN_ACTION">Admin Configuration</option>
                                            <option value="LOGIN_SUCCESS">Successful Access</option>
                                            <option value="LOGIN_FAILED">Login Failures</option>
                                            <option value="SUSPICIOUS_ALERT">Threat Metrics</option>
                                            <option value="DATA_EXPORT">Data Exports</option>
                                        </select>
                                        <select className="sec-input" value={filterRole} onChange={e => setFilterRole(e.target.value)} style={{...selectSt,width:130,padding:'7px 12px',fontSize:12}}>
                                            <option value="">All Roles</option>
                                            <option value="SuperAdmin">SuperAdmin</option>
                                            <option value="Admin">Company Admin</option>
                                            <option value="HR">HR Manager</option>
                                            <option value="Employee">Employee</option>
                                        </select>
                                        <select className="sec-input" value={filterCompany} onChange={e => setFilterCompany(e.target.value)} style={{...selectSt,width:160,padding:'7px 12px',fontSize:12}}>
                                            <option value="">All Companies</option>
                                            <option value="SuperAdmin Control">SuperAdmin Control</option>
                                            {companies.map(c => (
                                                <option key={c._id} value={c.companyName}>{c.companyName}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <div style={{overflowX:'auto',maxHeight:'55vh'}}>
                                    <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
                                        <thead style={{position:'sticky',top:0}}>
                                            <tr style={{background:'#f9fafb',borderBottom:'1px solid #f3f4f6'}}>
                                                {['Timestamp','Identity','Category','Details','Severity'].map(h => (
                                                    <th key={h} style={{padding:'10px 16px',textAlign:'left',fontSize:10,fontWeight:700,color:'#9ca3af',textTransform:'uppercase',letterSpacing:'0.08em'}}>{h}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {loading ? (
                                                <tr><td colSpan="5" style={{padding:48,textAlign:'center',color:'#9ca3af',fontWeight:600}}>Loading logs...</td></tr>
                                            ) : logs.length === 0 ? (
                                                <tr><td colSpan="5" style={{padding:48,textAlign:'center',color:'#9ca3af',fontSize:13}}>No audit logs found. Trigger simulation events above.</td></tr>
                                            ) : logs.map(log => (
                                                <tr key={log._id} onClick={() => setSelectedLog(log)} style={{borderBottom:'1px solid #f9fafb',transition:'background 0.15s', cursor:'pointer'}}
                                                    onMouseEnter={e=>e.currentTarget.style.background='#f9fafb'}
                                                    onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                                                    <td style={{padding:'12px 16px',fontFamily:'monospace',fontSize:11,color:'#6b7280',whiteSpace:'nowrap'}}>{new Date(log.createdAt).toLocaleString()}</td>
                                                    <td style={{padding:'12px 16px'}}>
                                                        <div style={{fontWeight:700,color:'#111827',fontSize:12}}>{log.userEmail}</div>
                                                        <div style={{fontSize:10,color:'#9ca3af',marginTop:2}}>{log.companyName} · <span style={{fontWeight:600}}>{log.userRole}</span></div>
                                                    </td>
                                                    <td style={{padding:'12px 16px'}}>
                                                        <span style={{background:'#f1f5f9',color:'#475569',padding:'3px 8px',borderRadius:6,fontSize:10,fontWeight:700}}>{log.category}</span>
                                                    </td>
                                                    <td style={{padding:'12px 16px',color:'#6b7280',fontSize:12,maxWidth:280}}>{log.details}</td>
                                                    <td style={{padding:'12px 16px'}}>
                                                        <span style={{...severityBadge(log.severity),padding:'3px 10px',borderRadius:20,fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.05em'}}>{log.severity}</span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* ── LIVE SESSIONS ── */}
                        {activeSubTab === 'sessions' && (
                            <div className="sec-fade">
                                <div style={{...card,marginBottom:0}}>
                                    <div style={{padding:'16px 24px',borderBottom:'1px solid #f3f4f6',display:'flex',alignItems:'center',gap:8}}>
                                        <div style={{width:8,height:8,borderRadius:'50%',background:'#22c55e',animation:'sec-pulse 2s infinite'}} />
                                        <h3 style={{margin:0,fontSize:12,fontWeight:700,color:'#374151',textTransform:'uppercase',letterSpacing:'0.08em'}}>Active Sessions</h3>
                                        <span style={{marginLeft:'auto',fontSize:11,color:'#94a3b8',fontWeight:600}}>{sessions.length} online</span>
                                    </div>
                                    <div style={{padding:20,display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))',gap:16}}>
                                        {sessions.length === 0 ? (
                                            <div style={{gridColumn:'1/-1',textAlign:'center',padding:48,color:'#9ca3af',fontSize:13,fontWeight:500,background:'#f9fafb',borderRadius:12,border:'2px dashed #e5e7eb'}}>
                                                <div style={{fontSize:32,marginBottom:8}}>👥</div>
                                                No active sessions detected outside your current session.
                                            </div>
                                        ) : sessions.map(s => (
                                            <div key={s._id} style={{background:'#f9fafb',borderRadius:14,border:'1px solid #e5e7eb',padding:16,display:'flex',flexDirection:'column',gap:12,transition:'all 0.2s'}}
                                                onMouseEnter={e=>{e.currentTarget.style.background='#fff';e.currentTarget.style.boxShadow='0 4px 12px rgba(0,0,0,0.06)';}}
                                                onMouseLeave={e=>{e.currentTarget.style.background='#f9fafb';e.currentTarget.style.boxShadow='none';}}>
                                                <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
                                                    <div>
                                                        <div style={{fontWeight:800,color:'#111827',fontSize:13}}>{s.userName}</div>
                                                        <div style={{fontSize:11,color:'#6b7280',marginTop:2}}>{s.userEmail}</div>
                                                    </div>
                                                    <span style={{background:'#dcfce7',color:'#16a34a',fontSize:9,fontWeight:800,padding:'3px 7px',borderRadius:20,textTransform:'uppercase',letterSpacing:'0.05em'}}>Live</span>
                                                </div>
                                                <div style={{fontSize:11,color:'#64748b',display:'flex',flexDirection:'column',gap:4}}>
                                                    <div>🏢 {s.companyName} · <span style={{fontWeight:600}}>{s.userRole}</span></div>
                                                    <div style={{fontFamily:'monospace',fontSize:10}}>🔒 {s.ipAddress} · {s.deviceInfo}</div>
                                                </div>
                                                <button onClick={() => handleForceLogout(s._id)} style={{
                                                    width:'100%',padding:'8px',borderRadius:9,border:'none',
                                                    background:'#fef2f2',color:'#ef4444',fontSize:12,fontWeight:700,cursor:'pointer',transition:'background 0.15s',
                                                    display:'flex',alignItems:'center',justifyContent:'center',gap:6
                                                }}
                                                onMouseEnter={e=>e.currentTarget.style.background='#fee2e2'}
                                                onMouseLeave={e=>e.currentTarget.style.background='#fef2f2'}>
                                                    <Svg d={ICONS.ban} size={13} /> Force Terminate
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ── FIREWALL ── */}
                        {activeSubTab === 'firewall' && (
                            <div className="sec-fade" style={{display:'grid',gridTemplateColumns:'320px 1fr',gap:20,alignItems:'start'}}>
                                {/* Form */}
                                <div style={card}>
                                    <div style={{padding:'14px 20px',borderBottom:'1px solid #f3f4f6',display:'flex',alignItems:'center',gap:8}}>
                                        <div style={{width:6,height:6,borderRadius:'50%',background:'#ef4444'}} />
                                        <h4 style={{margin:0,fontSize:12,fontWeight:700,color:'#374151',textTransform:'uppercase',letterSpacing:'0.08em'}}>Commit Firewall Rule</h4>
                                    </div>
                                    <form onSubmit={handleAddIpRule} style={{padding:20,display:'flex',flexDirection:'column',gap:14}}>
                                        <div>
                                            <label style={{display:'block',fontSize:10,fontWeight:700,color:'#6b7280',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:6}}>Target IP Address</label>
                                            <input className="sec-input" type="text" required value={ipForm.ipAddress}
                                                onChange={e => setIpForm({...ipForm, ipAddress: e.target.value})}
                                                style={inputSt} placeholder="e.g., 185.220.101.4" />
                                        </div>
                                        <div>
                                            <label style={{display:'block',fontSize:10,fontWeight:700,color:'#6b7280',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:6}}>Rule Type</label>
                                            <select className="sec-input" value={ipForm.ruleType}
                                                onChange={e => setIpForm({...ipForm, ruleType: e.target.value})}
                                                style={selectSt}>
                                                <option value="Blacklist">Blacklist — Drop Packets</option>
                                                <option value="Whitelist">Whitelist — Allow Access</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label style={{display:'block',fontSize:10,fontWeight:700,color:'#6b7280',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:6}}>Reason / Context</label>
                                            <textarea rows="3" value={ipForm.reason}
                                                onChange={e => setIpForm({...ipForm, reason: e.target.value})}
                                                style={{...inputSt,resize:'vertical'}} placeholder="Justification details..." />
                                        </div>
                                        <button type="submit" style={{
                                            display:'flex',alignItems:'center',justifyContent:'center',gap:8,
                                            padding:'11px',borderRadius:10,border:'none',
                                            background:'linear-gradient(135deg,#0f172a,#1e293b)',color:'#fff',
                                            fontSize:12,fontWeight:700,cursor:'pointer',
                                            boxShadow:'0 4px 12px rgba(15,23,42,0.4)',transition:'transform 0.15s'
                                        }}
                                        onMouseEnter={e=>e.currentTarget.style.transform='translateY(-1px)'}
                                        onMouseLeave={e=>e.currentTarget.style.transform='none'}>
                                            <Svg d={ICONS.plus} size={14} /> Apply Constraint
                                        </button>
                                    </form>
                                </div>

                                {/* Rules List */}
                                <div style={card}>
                                    <div style={{padding:'14px 20px',borderBottom:'1px solid #f3f4f6',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                        <div style={{display:'flex',alignItems:'center',gap:8}}>
                                            <div style={{width:6,height:6,borderRadius:'50%',background:'#8b5cf6'}} />
                                            <h4 style={{margin:0,fontSize:12,fontWeight:700,color:'#374151',textTransform:'uppercase',letterSpacing:'0.08em'}}>Active IP Rules</h4>
                                        </div>
                                        <span style={{fontSize:11,color:'#94a3b8',fontWeight:600}}>{ipRules.length} rules</span>
                                    </div>
                                    <div style={{padding:20,display:'flex',flexDirection:'column',gap:10,maxHeight:'60vh',overflowY:'auto'}}>
                                        {ipRules.length === 0 ? (
                                            <div style={{textAlign:'center',padding:40,color:'#9ca3af',fontSize:13,fontWeight:500,background:'#f9fafb',borderRadius:12,border:'2px dashed #e5e7eb'}}>No IP rules committed yet.</div>
                                        ) : ipRules.map(rule => (
                                            <div key={rule._id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'12px 16px',borderRadius:12,background:'#f9fafb',border:'1px solid #e5e7eb',transition:'all 0.15s'}}
                                                onMouseEnter={e=>{e.currentTarget.style.background='#fff';e.currentTarget.style.boxShadow='0 2px 8px rgba(0,0,0,0.06)';}}
                                                onMouseLeave={e=>{e.currentTarget.style.background='#f9fafb';e.currentTarget.style.boxShadow='none';}}>
                                                <div>
                                                    <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
                                                        <span style={{fontFamily:'monospace',fontWeight:800,fontSize:13,color:'#111827'}}>{rule.ipAddress}</span>
                                                        <span style={{
                                                            padding:'2px 8px',borderRadius:20,fontSize:9,fontWeight:700,textTransform:'uppercase',
                                                            background: rule.ruleType === 'Whitelist' ? '#dcfce7' : '#fef2f2',
                                                            color: rule.ruleType === 'Whitelist' ? '#16a34a' : '#dc2626',
                                                            border: rule.ruleType === 'Whitelist' ? '1px solid #bbf7d0' : '1px solid #fecaca',
                                                        }}>{rule.ruleType}</span>
                                                    </div>
                                                    {rule.reason && <div style={{fontSize:11,color:'#6b7280'}}>{rule.reason}</div>}
                                                </div>
                                                <button onClick={() => handleRemoveIpRule(rule._id)} style={{background:'transparent',border:'none',cursor:'pointer',color:'#9ca3af',padding:6,borderRadius:8,display:'flex',alignItems:'center',transition:'all 0.15s'}}
                                                    onMouseEnter={e=>{e.currentTarget.style.background='#fef2f2';e.currentTarget.style.color='#ef4444';}}
                                                    onMouseLeave={e=>{e.currentTarget.style.background='transparent';e.currentTarget.style.color='#9ca3af';}}>
                                                    <Svg d={ICONS.trash} size={15} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ── DEVICES ── */}
                        {activeSubTab === 'devices' && (
                            <div className="sec-fade">
                                <div style={{...card,marginBottom:0}}>
                                    <div style={{padding:'16px 24px',borderBottom:'1px solid #f3f4f6',display:'flex',alignItems:'center',gap:8}}>
                                        <div style={{width:8,height:8,borderRadius:'50%',background:'#3b82f6'}} />
                                        <h3 style={{margin:0,fontSize:12,fontWeight:700,color:'#374151',textTransform:'uppercase',letterSpacing:'0.08em'}}>Trusted Devices Registry</h3>
                                        <span style={{marginLeft:'auto',fontSize:11,color:'#94a3b8',fontWeight:600}}>{devices.length} devices tracked</span>
                                    </div>
                                    <div style={{overflowX:'auto',maxHeight:'55vh'}}>
                                        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
                                            <thead style={{position:'sticky',top:0}}>
                                                <tr style={{background:'#f9fafb',borderBottom:'1px solid #f3f4f6'}}>
                                                    {['Device Signature','Identity','Network IP','Last Seen','Status','Actions'].map(h => (
                                                        <th key={h} style={{padding:'10px 16px',textAlign:'left',fontSize:10,fontWeight:700,color:'#9ca3af',textTransform:'uppercase',letterSpacing:'0.08em'}}>{h}</th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {loading ? (
                                                    <tr><td colSpan="6" style={{padding:48,textAlign:'center',color:'#9ca3af',fontWeight:600}}>Loading devices...</td></tr>
                                                ) : devices.length === 0 ? (
                                                    <tr><td colSpan="6" style={{padding:48,textAlign:'center',color:'#9ca3af',fontSize:13}}>No devices tracked yet. Trigger telemetry events to register devices.</td></tr>
                                                ) : devices.map(dev => (
                                                    <tr key={dev._id} style={{borderBottom:'1px solid #f9fafb',transition:'background 0.15s'}}
                                                        onMouseEnter={e=>e.currentTarget.style.background='#f9fafb'}
                                                        onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                                                        <td style={{padding:'12px 16px',color:'#374151',fontSize:12,fontWeight:600}}>{dev.deviceInfo}</td>
                                                        <td style={{padding:'12px 16px',color:'#6b7280',fontSize:12}}>{dev.userEmail}</td>
                                                        <td style={{padding:'12px 16px',fontFamily:'monospace',color:'#6b7280',fontSize:11}}>{dev.ipAddress}</td>
                                                        <td style={{padding:'12px 16px',fontFamily:'monospace',fontSize:11,color:'#6b7280',whiteSpace:'nowrap'}}>{new Date(dev.lastSeen).toLocaleString()}</td>
                                                        <td style={{padding:'12px 16px'}}>
                                                            <span style={{
                                                                padding:'3px 10px',borderRadius:20,fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.05em',
                                                                background: dev.status === 'Trusted' ? '#dcfce7' : dev.status === 'Blocked' ? '#fef2f2' : '#f3f4f6',
                                                                color: dev.status === 'Trusted' ? '#16a34a' : dev.status === 'Blocked' ? '#dc2626' : '#6b7280',
                                                                border: dev.status === 'Trusted' ? '1px solid #bbf7d0' : dev.status === 'Blocked' ? '1px solid #fecaca' : '1px solid #e5e7eb'
                                                            }}>{dev.status}</span>
                                                        </td>
                                                        <td style={{padding:'12px 16px'}}>
                                                            <div style={{display:'flex',gap:8}}>
                                                                {dev.status !== 'Trusted' && (
                                                                    <button onClick={() => updateDeviceStatus(dev._id, 'Trusted')} style={{background:'#eff6ff',color:'#2563eb',border:'1px solid #bfdbfe',borderRadius:8,padding:'4px 10px',fontSize:11,fontWeight:600,cursor:'pointer'}}>Trust</button>
                                                                )}
                                                                {dev.status !== 'Blocked' && (
                                                                    <button onClick={() => updateDeviceStatus(dev._id, 'Blocked')} style={{background:'#fef2f2',color:'#dc2626',border:'1px solid #fecaca',borderRadius:8,padding:'4px 10px',fontSize:11,fontWeight:600,cursor:'pointer'}}>Block</button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        )}

                    </div>
                </div>
            </div>

            {selectedLog && (
                <div style={{position:'fixed',inset:0,background:'rgba(15,23,42,0.6)',zIndex:100,display:'flex',alignItems:'center',justifyContent:'center',padding:20,backdropFilter:'blur(4px)'}}>
                    <div style={{background:'#fff',borderRadius:20,width:'100%',maxWidth:520,boxShadow:'0 25px 50px -12px rgba(0,0,0,0.25)',overflow:'hidden',animation:'sec-fade 0.2s ease'}}>
                        
                        {/* Header */}
                        <div style={{padding:'20px 24px',background:'linear-gradient(135deg,#0f172a 0%,#1e293b 100%)',display:'flex',justifyContent:'space-between',alignItems:'center',color:'#fff'}}>
                            <div>
                                <h3 style={{margin:0,fontSize:15,fontWeight:800,letterSpacing:'-0.01em'}}>Compliance Telemetry Incident Report</h3>
                                <p style={{margin:'4px 0 0',fontSize:11,color:'#94a3b8'}}>Event ID: {selectedLog._id}</p>
                            </div>
                            <button onClick={() => setSelectedLog(null)} style={{background:'rgba(255,255,255,0.08)',border:'none',borderRadius:8,padding:7,cursor:'pointer',color:'#94a3b8',display:'flex',alignItems:'center',transition:'all 0.15s'}}
                                onMouseEnter={e=>{e.currentTarget.style.background='rgba(239,68,68,0.2)';e.currentTarget.style.color='#f87171';}}
                                onMouseLeave={e=>{e.currentTarget.style.background='rgba(255,255,255,0.08)';e.currentTarget.style.color='#94a3b8';}}>
                                <Svg d={ICONS.x} size={15} />
                            </button>
                        </div>

                        {/* Content */}
                        <div style={{padding:24,display:'flex',flexDirection:'column',gap:16,maxHeight:'70vh',overflowY:'auto',fontSize:13}}>
                            
                            {/* Alert Severity Banner */}
                            <div style={{
                                padding:'12px 16px', borderRadius:10, display:'flex', alignItems:'center', gap:12,
                                background: selectedLog.severity === 'Critical' ? '#fef2f2' : selectedLog.severity === 'Warning' ? '#fffbeb' : '#f0fdf4',
                                border: selectedLog.severity === 'Critical' ? '1px solid #fee2e2' : selectedLog.severity === 'Warning' ? '1px solid #fef3c7' : '1px solid #dcfce7',
                                color: selectedLog.severity === 'Critical' ? '#991b1b' : selectedLog.severity === 'Warning' ? '#92400e' : '#166534'
                            }}>
                                <div style={{fontSize:24}}>
                                    {selectedLog.severity === 'Critical' ? '🚨' : selectedLog.severity === 'Warning' ? '⚠️' : '✅'}
                                </div>
                                <div>
                                    <div style={{fontWeight:800,fontSize:12,textTransform:'uppercase',letterSpacing:'.05em'}}>Severity Level: {selectedLog.severity}</div>
                                    <div style={{fontSize:11,opacity:0.9,marginTop:2}}>{selectedLog.category} compliance classification check.</div>
                                </div>
                            </div>

                            {/* Details Grid */}
                            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,background:'#f8fafc',padding:16,borderRadius:12,border:'1px solid #f1f5f9'}}>
                                <div>
                                    <div style={{fontSize:10,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'.05em'}}>Timestamp</div>
                                    <div style={{fontWeight:600,color:'#1e293b',marginTop:2}}>{new Date(selectedLog.createdAt).toLocaleString()}</div>
                                </div>
                                <div>
                                    <div style={{fontSize:10,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'.05em'}}>Actor Identity</div>
                                    <div style={{fontWeight:600,color:'#1e293b',marginTop:2}}>{selectedLog.userEmail} ({selectedLog.userRole})</div>
                                </div>
                                <div>
                                    <div style={{fontSize:10,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'.05em'}}>Network IP</div>
                                    <div style={{fontWeight:600,color:'#1e293b',fontFamily:'monospace',marginTop:2}}>{selectedLog.ipAddress || '127.0.0.1'}</div>
                                </div>
                                <div>
                                    <div style={{fontSize:10,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'.05em'}}>Device Signature</div>
                                    <div style={{fontWeight:600,color:'#1e293b',marginTop:2}}>{selectedLog.deviceInfo || 'Chrome / Browser Client'}</div>
                                </div>
                            </div>

                            {/* Where it is & Route Explanation */}
                            <div>
                                <div style={{fontSize:10,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'.05em',marginBottom:6}}>📍 Origin Tier & Database Route</div>
                                <div style={{background:'#f1f5f9',padding:12,borderRadius:8,fontSize:11,fontFamily:'monospace',color:'#475569',border:'1px solid #e2e8f0',lineHeight:1.4}}>
                                    {selectedLog.originFile ? (
                                        <>
                                            <b>Target Code Tier:</b> {selectedLog.originFile}{selectedLog.originLine ? `:L${selectedLog.originLine}` : ''}<br/>
                                            <b>Action Gateway:</b> {selectedLog.apiRoute || 'REST API Endpoint Guard'}<br/>
                                            <b>Collection Scope:</b> mongoose.model('SecurityLog')
                                        </>
                                    ) : (
                                        <>
                                            {selectedLog.category === 'LOGIN_FAILED' && (
                                                <>
                                                    <b>Target Code Tier:</b> backend/routes/auth.js:L313<br/>
                                                    <b>Action Gateway:</b> POST /api/auth/login<br/>
                                                    <b>Collection Scope:</b> mongoose.model('SecurityLog')
                                                </>
                                            )}
                                            {selectedLog.category === 'LOGIN_SUCCESS' && (
                                                <>
                                                    <b>Target Code Tier:</b> backend/routes/auth.js:L302<br/>
                                                    <b>Action Gateway:</b> POST /api/auth/login<br/>
                                                    <b>Collection Scope:</b> mongoose.model('SecurityLog')
                                                </>
                                            )}
                                            {selectedLog.category === 'SUSPICIOUS_ALERT' && (
                                                <>
                                                    <b>Target Code Tier:</b> backend/middleware/rbac.js:L38<br/>
                                                    <b>Action Gateway:</b> REST Api Endpoint Guard Interceptor<br/>
                                                    <b>Collection Scope:</b> mongoose.model('SecurityLog')
                                                </>
                                            )}
                                            {selectedLog.category === 'DATA_EXPORT' && (
                                                <>
                                                    <b>Target Code Tier:</b> backend/controllers/dataManagementController.js:L84<br/>
                                                    <b>Action Gateway:</b> GET /api/data-management/export-ledger<br/>
                                                    <b>Collection Scope:</b> mongoose.model('SecurityLog')
                                                </>
                                            )}
                                            {!['LOGIN_FAILED', 'LOGIN_SUCCESS', 'SUSPICIOUS_ALERT', 'DATA_EXPORT'].includes(selectedLog.category) && (
                                                <>
                                                    <b>Target Code Tier:</b> backend/routes/securityRoutes.js:L150<br/>
                                                    <b>Action Gateway:</b> POST /api/security/trigger-mock-event<br/>
                                                    <b>Collection Scope:</b> mongoose.model('SecurityLog')
                                                </>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Details description */}
                            <div>
                                <div style={{fontSize:10,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'.05em',marginBottom:4}}>Incident Log Details</div>
                                <p style={{margin:0,background:'#fafafa',padding:12,borderRadius:8,border:'1px solid #eee',lineHeight:1.4,color:'#374151',fontWeight:500}}>{selectedLog.details}</p>
                            </div>

                            {/* Actionable mitigation steps */}
                            <div style={{background:'#eff6ff',border:'1px solid #bfdbfe',borderRadius:10,padding:14,color:'#1e3a8a'}}>
                                <div style={{fontWeight:700,fontSize:12,marginBottom:4}}>🛡️ Production Mitigation Recommendation:</div>
                                <div style={{fontSize:11,lineHeight:1.4,whiteSpace:'pre-line'}}>
                                    {selectedLog.mitigationSteps ? selectedLog.mitigationSteps : (
                                        selectedLog.severity === 'Critical' || selectedLog.severity === 'Warning' ? (
                                            <>
                                                1. Cross-reference IP <b>{selectedLog.ipAddress || '127.0.0.1'}</b> with known threats.<br/>
                                                2. Go to the <b>Firewall Rules</b> tab and commit a Blacklist rule to immediately drop all incoming packets from this address.<br/>
                                                3. Verify if user <b>{selectedLog.userEmail}</b> requires password resetting.
                                            </>
                                        ) : (
                                            "General informational telemetry. System metrics are running within nominal constraints; no action required."
                                        )
                                    )}
                                </div>
                            </div>

                        </div>

                        {/* Footer */}
                        <div style={{padding:'14px 20px',background:'#f9fafb',borderTop:'1px solid #e2e8f0',display:'flex',justifyContent:'flex-end'}}>
                            <button onClick={() => setSelectedLog(null)} style={{
                                padding:'8px 16px',borderRadius:8,border:'none',
                                background:'#0f172a',color:'#fff',fontSize:12,fontWeight:700,cursor:'pointer'
                            }}>
                                Dismiss Incident
                            </button>
                        </div>

                    </div>
                </div>
            )}
        </>
    );
}
