import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import SuperAdminSidebar from './SuperAdminSidebar';
import NotificationBell from '../components/NotificationBell';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const Svg = ({ d, size = 16 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
    </svg>
);

const SHIELD_D  = ['M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z'];
const PLUS_D    = 'M12 4v16m8-8H4';
const EDIT_D    = ['M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z'];
const COPY_D    = ['M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z'];
const CLOCK_D   = ['M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z'];
const LOG_D     = ['M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2'];
const CLOSE_D   = 'M6 18L18 6M6 6l12 12';
const TRASH_D   = ['M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16'];


const s = {
    card: { background:'#fff', borderRadius:16, border:'1px solid #e5e7eb', boxShadow:'0 1px 3px rgba(0,0,0,0.05)', overflow:'hidden' },
    sectionHeader: { padding:'14px 20px', borderBottom:'1px solid #f3f4f6', display:'flex', alignItems:'center', justifyContent:'space-between' },
    label: { display:'block', fontSize:10, fontWeight:700, color:'#6b7280', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:6 },
    input: { width:'100%', padding:'10px 14px', borderRadius:10, border:'1px solid #e5e7eb', background:'#f9fafb', fontSize:13, fontWeight:500, color:'#111827', outline:'none', boxSizing:'border-box', transition:'border 0.15s' },
    btn: (variant='primary') => ({
        display:'inline-flex', alignItems:'center', gap:6, padding:'9px 18px',
        borderRadius:10, border:'none', cursor:'pointer', fontSize:12, fontWeight:700,
        transition:'all 0.15s', letterSpacing:'-0.01em',
        ...(variant === 'primary'   ? { background:'linear-gradient(135deg,#4f46e5,#6366f1)', color:'#fff', boxShadow:'0 4px 12px rgba(99,102,241,0.3)' } :
            variant === 'ghost'     ? { background:'#f1f5f9', color:'#475569' } :
            variant === 'indigo'    ? { background:'#eef2ff', color:'#4f46e5' } : {}),
    }),
    badge: (type='info') => ({
        display:'inline-block', padding:'3px 10px', borderRadius:20, fontSize:10, fontWeight:700,
        textTransform:'uppercase', letterSpacing:'0.05em',
        ...(type === 'global'   ? { background:'#eef2ff', color:'#4338ca', border:'1px solid #e0e7ff' } :
            type === 'company'  ? { background:'#f0fdf4', color:'#16a34a', border:'1px solid #dcfce7' } :
            type === 'orange'   ? { background:'#fff7ed', color:'#ea580c', border:'1px solid #fed7aa' } :
            type === 'purple'   ? { background:'#faf5ff', color:'#7c3aed', border:'1px solid #ede9fe' } : {}),
    }),
};

export default function RoleManagement() {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('roles');
    const [roles, setRoles] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selectedRoleId, setSelectedRoleId] = useState(null);
    const [formData, setFormData] = useState({
        roleName: '',
        scope: 'Global',
        companyId: '',
        subRoleCategory: 'None',
        permissions: [],
        timeBasedAccess: { isRestricted: false, startTime: '09:00', endTime: '18:00' }
    });

    const availablePermissions = [
        { id: 'manage_users', label: 'Manage Users & Staff' },
        { id: 'manage_roles', label: 'Manage Roles & Permissions' },
        { id: 'view_payroll', label: 'View Payroll & Salaries' },
        { id: 'approve_leaves', label: 'Approve / Reject Leaves' },
        { id: 'view_audit_logs', label: 'View Security Audit Logs' },
        { id: 'manage_company', label: 'Edit Company Settings' }
    ];

    useEffect(() => {
        fetchRoles();
        fetchCompanies();
        if (activeTab === 'audit') fetchAuditLogs();
    }, [activeTab]);

    const fetchRoles = async () => {
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch('/api/rbac/roles', { headers: { 'Authorization': `Bearer ${token}` } });
            if (res.ok) setRoles(await res.json());
        } catch (err) { console.error("Failed to fetch roles", err); }
    };

    const fetchCompanies = async () => {
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch('/api/superadmin/companies', { headers: { 'Authorization': `Bearer ${token}` } });
            if (res.ok) setCompanies(await res.json());
        } catch (err) { console.error("Failed to fetch companies", err); }
    };

    const fetchAuditLogs = async () => {
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch('/api/rbac/audit-logs', { headers: { 'Authorization': `Bearer ${token}` } });
            if (res.ok) setAuditLogs(await res.json());
        } catch (err) { console.error("Failed to fetch logs", err); }
    };

    const handlePermissionToggle = (permId) => {
        setFormData(prev => ({
            ...prev,
            permissions: prev.permissions.includes(permId)
                ? prev.permissions.filter(p => p !== permId)
                : [...prev.permissions, permId]
        }));
    };

    const openCreateModal = () => {
        setModalMode('create');
        setSelectedRoleId(null);
        setFormData({ roleName: '', scope: 'Global', companyId: '', subRoleCategory: 'None', permissions: [], timeBasedAccess: { isRestricted: false, startTime: '09:00', endTime: '18:00' } });
        setIsModalOpen(true);
    };

    const openEditModal = (role) => {
        setModalMode('edit');
        setSelectedRoleId(role._id);
        setFormData({ roleName: role.roleName, scope: role.scope, companyId: role.companyId || '', subRoleCategory: role.subRoleCategory || 'None', permissions: role.permissions, timeBasedAccess: role.timeBasedAccess || { isRestricted: false, startTime: '09:00', endTime: '18:00' } });
        setIsModalOpen(true);
    };

    const openCloneModal = (role) => {
        setModalMode('clone');
        setSelectedRoleId(role._id);
        setFormData({ roleName: `${role.roleName} (Copy)`, scope: 'Company', companyId: '', subRoleCategory: role.subRoleCategory || 'None', permissions: role.permissions, timeBasedAccess: role.timeBasedAccess || { isRestricted: false, startTime: '09:00', endTime: '18:00' } });
        setIsModalOpen(true);
    };

    const handleSubmitRole = async (e) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem('authToken');
            let url = '/api/rbac/roles';
            let method = 'POST';
            let bodyData = { ...formData };
            if (modalMode === 'edit') { url = `/api/rbac/roles/${selectedRoleId}`; method = 'PUT'; }
            else if (modalMode === 'clone') { url = `/api/rbac/roles/${selectedRoleId}/clone`; method = 'POST'; bodyData = { newRoleName: formData.roleName, targetCompanyId: formData.companyId || null }; }
            const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(bodyData) });
            const data = await res.json();
            if (res.ok) {
                toast.success(`Role ${modalMode === 'edit' ? 'Updated' : modalMode === 'clone' ? 'Cloned' : 'Created'} Successfully!`);
                setIsModalOpen(false);
                fetchRoles();
            } else {
                toast.error(`Failed: ${data.message || data.error || 'Server error'}`);
            }
        } catch (err) { toast.error("Network Error"); }
    };

    const handleDeleteRole = async (roleId) => {
        if (!window.confirm("Are you sure you want to delete this role?")) return;
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch(`/api/rbac/roles/${roleId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) {
                toast.success("Role Deleted Successfully!");
                fetchRoles();
            } else {
                toast.error(`Failed: ${data.message || data.error || 'Server error'}`);
            }
        } catch (err) { toast.error("Network Error"); }
    };


    return (
        <>
            <ToastContainer />
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
                .rm-root * { font-family:'Inter',sans-serif; box-sizing:border-box; }
                .rm-input:focus { border-color:#6366f1 !important; box-shadow:0 0 0 3px rgba(99,102,241,0.12); }
                @keyframes rm-fade { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:none} }
                .rm-fade { animation: rm-fade 0.25s ease; }
                .rm-role-card:hover { box-shadow:0 6px 20px rgba(0,0,0,0.08); transform:translateY(-2px); }
                .rm-role-card { transition:all 0.2s ease; }
            `}</style>

            <div className="rm-root flex min-h-screen" style={{background:'#f8fafc'}}>
                <SuperAdminSidebar
                    activeTab="roles"
                    setActiveTab={(tab) => navigate('/superadmin/dashboard', { state: { initialTab: tab } })}
                />
                <div style={{flex:1, marginLeft:256, overflowX:'hidden'}}>
                    <div style={{padding:'28px 32px', minHeight:'100vh'}}>

                        {/* ── PAGE HEADER ── */}
                        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:28}}>
                            <div style={{display:'flex',alignItems:'center',gap:12}}>
                                <div style={{background:'linear-gradient(135deg,#4f46e5,#6366f1)',borderRadius:12,padding:10,display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 4px 14px rgba(99,102,241,0.4)'}}>
                                    <Svg d={SHIELD_D} size={20} />
                                </div>
                                <div>
                                    <h1 style={{margin:0,fontSize:22,fontWeight:800,color:'#111827',letterSpacing:'-0.02em'}}>Access Control</h1>
                                    <p style={{margin:'3px 0 0',fontSize:13,color:'#64748b'}}>Manage global roles, permissions, and security audits</p>
                                </div>
                            </div>
                            <div style={{display:'flex',alignItems:'center',gap:16}}>
                                <NotificationBell />
                                <button onClick={openCreateModal} style={s.btn('primary')}>
                                    <Svg d={PLUS_D} size={14} /> Create New Role
                                </button>
                            </div>
                        </div>

                        {/* ── TAB NAV ── */}
                        <div style={{display:'flex',gap:2,background:'#fff',border:'1px solid #e5e7eb',borderRadius:12,padding:4,width:'fit-content',marginBottom:24,boxShadow:'0 1px 3px rgba(0,0,0,0.04)'}}>
                            {[{id:'roles',icon:SHIELD_D,label:'Role Matrix'},{id:'audit',icon:LOG_D,label:'Audit Logs'}].map(tab => (
                                <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
                                    display:'flex',alignItems:'center',gap:7,
                                    padding:'8px 16px',borderRadius:9,border:'none',cursor:'pointer',
                                    fontSize:12,fontWeight:600,transition:'all 0.15s',
                                    background: activeTab === tab.id ? '#4f46e5' : 'transparent',
                                    color: activeTab === tab.id ? '#fff' : '#6b7280',
                                    boxShadow: activeTab === tab.id ? '0 2px 8px rgba(79,70,229,0.3)' : 'none',
                                }}>
                                    <Svg d={tab.icon} size={13} />
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        {/* ── ROLES GRID ── */}
                        {activeTab === 'roles' && (
                            <div className="rm-fade" style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:20}}>
                                {roles.length === 0 && (
                                    <div style={{gridColumn:'1/-1', background:'#fff', borderRadius:20, border:'1px dashed #e2e8f0', padding:40, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center'}}>
                                        <div style={{width:80, height:80, background:'#eef2ff', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:20, boxShadow:'0 10px 25px rgba(99,102,241,0.15)'}}>
                                            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#4f46e5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                                        </div>
                                        <h3 style={{margin:'0 0 8px', fontSize:18, fontWeight:800, color:'#0f172a'}}>Configure System Access Controls</h3>
                                        <p style={{margin:'0 0 28px', fontSize:13, color:'#64748b', textAlign:'center', maxWidth:480, lineHeight:1.5}}>Define global capabilities or template permissions across different organizations. Here is how it functions:</p>
                                        
                                        <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(220px, 1fr))', gap:20, width:'100%', maxWidth:760, marginBottom:28}}>
                                            <div style={{background:'#f8fafc', padding:16, borderRadius:12, border:'1px solid #f1f5f9'}}>
                                                <div style={{fontWeight:800, fontSize:12, color:'#4f46e5', textTransform:'uppercase', marginBottom:6, display:'flex', alignItems:'center', gap:6}}>
                                                    <span>1.</span> Scope Selection
                                                </div>
                                                <div style={{fontSize:12, color:'#475569', lineHeight:1.5}}>Create either a <strong>Global</strong> template or scope the role to a specific client <strong>Company</strong>.</div>
                                            </div>
                                            <div style={{background:'#f8fafc', padding:16, borderRadius:12, border:'1px solid #f1f5f9'}}>
                                                <div style={{fontWeight:800, fontSize:12, color:'#4f46e5', textTransform:'uppercase', marginBottom:6, display:'flex', alignItems:'center', gap:6}}>
                                                    <span>2.</span> Set Privileges
                                                </div>
                                                <div style={{fontSize:12, color:'#475569', lineHeight:1.5}}>Assign granular actions like user management, payroll visibility, or full system root control.</div>
                                            </div>
                                            <div style={{background:'#f8fafc', padding:16, borderRadius:12, border:'1px solid #f1f5f9'}}>
                                                <div style={{fontWeight:800, fontSize:12, color:'#4f46e5', textTransform:'uppercase', marginBottom:6, display:'flex', alignItems:'center', gap:6}}>
                                                    <span>3.</span> Time Constraints
                                                </div>
                                                <div style={{fontSize:12, color:'#475569', lineHeight:1.5}}>Set active hours (e.g. 09:00 - 18:00) to auto-lock features outside work schedules.</div>
                                            </div>
                                        </div>
                                        
                                        <button onClick={openCreateModal} style={s.btn('primary')}>
                                            <Svg d={PLUS_D} size={14} /> Create New Role
                                        </button>
                                    </div>
                                )}
                                {roles.map(role => (
                                    <div key={role._id} className="rm-role-card" style={{...s.card,position:'relative',display:'flex',flexDirection:'column',justifyContent:'space-between'}}>
                                        {role.scope === 'Global' && <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:'linear-gradient(90deg,#4f46e5,#818cf8)',borderRadius:'16px 16px 0 0'}} />}
                                        <div style={{padding:20}}>
                                            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12}}>
                                                <div>
                                                    <h3 style={{margin:0,fontSize:15,fontWeight:800,color:'#111827'}}>{role.roleName}</h3>
                                                    <div style={{display:'flex',alignItems:'center',gap:6,marginTop:5,flexWrap:'wrap'}}>
                                                        <span style={s.badge(role.scope === 'Global' ? 'global' : 'company')}>{role.scope} Scope</span>
                                                        {role.timeBasedAccess?.isRestricted && (
                                                            <span style={{...s.badge('orange'),display:'inline-flex',alignItems:'center',gap:3}}>
                                                                <Svg d={CLOCK_D} size={9} /> {role.timeBasedAccess.startTime}–{role.timeBasedAccess.endTime}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            {role.subRoleCategory && role.subRoleCategory !== 'None' && (
                                                <div style={{marginBottom:10}}>
                                                    <span style={s.badge('purple')}>{role.subRoleCategory === 'Super Admin Owner' ? '👑 God Mode' : role.subRoleCategory}</span>
                                                </div>
                                            )}
                                            <div style={{display:'flex',flexWrap:'wrap',gap:5}}>
                                                {role.subRoleCategory !== 'Super Admin Owner' && role.permissions.map(perm => (
                                                    <span key={perm} style={{padding:'3px 8px',borderRadius:6,background:'#f1f5f9',color:'#475569',fontSize:11,fontWeight:600}}>
                                                        {perm.replace(/_/g, ' ')}
                                                    </span>
                                                ))}
                                                {role.subRoleCategory === 'Super Admin Owner' && (
                                                    <span style={{padding:'3px 8px',borderRadius:6,background:'#faf5ff',color:'#7c3aed',fontSize:11,fontWeight:600}}>All Permissions</span>
                                                )}
                                            </div>
                                        </div>
                                        <div style={{padding:'12px 20px',borderTop:'1px solid #f3f4f6',display:'flex',gap:8}}>
                                            <button onClick={() => openEditModal(role)} style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:6,padding:'8px',borderRadius:9,border:'none',background:'#eef2ff',color:'#4f46e5',fontSize:12,fontWeight:700,cursor:'pointer',transition:'background 0.15s'}}
                                                onMouseEnter={e=>e.currentTarget.style.background='#e0e7ff'}
                                                onMouseLeave={e=>e.currentTarget.style.background='#eef2ff'}>
                                                <Svg d={EDIT_D} size={13} /> Edit
                                            </button>
                                            <button onClick={() => openCloneModal(role)} style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:6,padding:'8px',borderRadius:9,border:'none',background:'#f1f5f9',color:'#64748b',fontSize:12,fontWeight:700,cursor:'pointer',transition:'background 0.15s'}}
                                                onMouseEnter={e=>e.currentTarget.style.background='#e2e8f0'}
                                                onMouseLeave={e=>e.currentTarget.style.background='#f1f5f9'}>
                                                <Svg d={COPY_D} size={13} /> Clone
                                            </button>
                                            <button onClick={() => handleDeleteRole(role._id)} style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:6,padding:'8px',borderRadius:9,border:'none',background:'#fee2e2',color:'#ef4444',fontSize:12,fontWeight:700,cursor:'pointer',transition:'background 0.15s'}}
                                                onMouseEnter={e=>e.currentTarget.style.background='#fecaca'}
                                                onMouseLeave={e=>e.currentTarget.style.background='#fee2e2'}>
                                                <Svg d={TRASH_D} size={13} /> Delete
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* ── AUDIT LOGS ── */}
                        {activeTab === 'audit' && (
                            <div className="rm-fade" style={s.card}>
                                <div style={s.sectionHeader}>
                                    <div style={{display:'flex',alignItems:'center',gap:8}}>
                                        <div style={{width:6,height:6,borderRadius:'50%',background:'#f59e0b'}} />
                                        <h3 style={{margin:0,fontSize:12,fontWeight:700,color:'#374151',textTransform:'uppercase',letterSpacing:'0.08em'}}>Security Audit Trail</h3>
                                    </div>
                                </div>
                                <div style={{overflowX:'auto'}}>
                                    <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
                                        <thead>
                                            <tr style={{background:'#f9fafb',borderBottom:'1px solid #f3f4f6'}}>
                                                {['Date & Time','Action By','Action Type','Details'].map(h => (
                                                    <th key={h} style={{padding:'10px 16px',textAlign:'left',fontSize:10,fontWeight:700,color:'#9ca3af',textTransform:'uppercase',letterSpacing:'0.08em'}}>{h}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {auditLogs.length === 0 ? (
                                                <tr>
                                                    <td colSpan="4" style={{padding:40}}>
                                                        <div style={{display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:20}}>
                                                            <div style={{width:64, height:64, background:'#fff9f2', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:16}}>
                                                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                                                            </div>
                                                            <h4 style={{margin:'0 0 4px', fontSize:14, fontWeight:800, color:'#1e293b'}}>No Audit Telemetry Collected</h4>
                                                            <p style={{margin:0, fontSize:12, color:'#64748b', textAlign:'center', maxWidth:420, lineHeight:1.5}}>
                                                                Every security operation, access grant, and modification is automatically logged in this trail. Ensure you create a role or update settings to populate log history.
                                                            </p>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ) : auditLogs.map(log => (
                                                <tr key={log._id} style={{borderBottom:'1px solid #f9fafb',transition:'background 0.15s'}}
                                                    onMouseEnter={e=>e.currentTarget.style.background='#f9fafb'}
                                                    onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                                                    <td style={{padding:'12px 16px',fontFamily:'monospace',fontSize:11,color:'#6b7280'}}>{new Date(log.createdAt).toLocaleString()}</td>
                                                    <td style={{padding:'12px 16px',fontWeight:700,color:'#111827'}}>{log.actionBy?.name || 'Admin'}</td>
                                                    <td style={{padding:'12px 16px'}}>
                                                        <span style={{background:'#eef2ff',color:'#4f46e5',padding:'3px 8px',borderRadius:6,fontSize:10,fontWeight:700}}>{log.actionType}</span>
                                                    </td>
                                                    <td style={{padding:'12px 16px',color:'#6b7280',fontSize:12}}>{log.details}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* ── MODAL ── */}
                        {isModalOpen && (
                            <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.55)',zIndex:50,display:'flex',alignItems:'center',justifyContent:'center',padding:20,backdropFilter:'blur(4px)'}} className="rm-fade">
                                <div style={{background:'#fff',borderRadius:20,width:'100%',maxWidth:580,maxHeight:'90vh',overflowY:'auto',boxShadow:'0 25px 60px rgba(0,0,0,0.2)'}}>
                                    {/* Modal Header */}
                                    <div style={{padding:'20px 24px',borderBottom:'1px solid #f3f4f6',display:'flex',justifyContent:'space-between',alignItems:'center',background:'linear-gradient(135deg,#0f172a,#1e293b)',borderRadius:'20px 20px 0 0'}}>
                                        <div>
                                            <h2 style={{margin:0,fontSize:16,fontWeight:800,color:'#f1f5f9'}}>
                                                {modalMode === 'edit' ? 'Edit Role' : modalMode === 'clone' ? 'Clone Role' : 'Create New Role'}
                                            </h2>
                                            <p style={{margin:'3px 0 0',fontSize:11,color:'#64748b'}}>Configure permissions and access scope</p>
                                        </div>
                                        <button onClick={() => setIsModalOpen(false)} style={{background:'rgba(255,255,255,0.08)',border:'none',borderRadius:8,padding:8,cursor:'pointer',color:'#94a3b8',display:'flex',alignItems:'center',transition:'all 0.15s'}}
                                            onMouseEnter={e=>{e.currentTarget.style.background='rgba(239,68,68,0.15)';e.currentTarget.style.color='#ef4444';}}
                                            onMouseLeave={e=>{e.currentTarget.style.background='rgba(255,255,255,0.08)';e.currentTarget.style.color='#94a3b8';}}>
                                            <Svg d={CLOSE_D} size={16} />
                                        </button>
                                    </div>
                                    <form onSubmit={handleSubmitRole} style={{padding:24,display:'flex',flexDirection:'column',gap:20}}>
                                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
                                            <div>
                                                <label style={s.label}>Role Name</label>
                                                <input className="rm-input" type="text" required value={formData.roleName}
                                                    onChange={e => setFormData({...formData, roleName: e.target.value})}
                                                    style={s.input} placeholder="e.g., Senior HR" />
                                            </div>
                                            <div>
                                                <label style={s.label}>Scope</label>
                                                <select className="rm-input" value={formData.scope}
                                                    onChange={e => setFormData({...formData, scope: e.target.value})}
                                                    style={s.input}>
                                                    <option value="Global">Global (All Companies)</option>
                                                    <option value="Company">Specific Company</option>
                                                </select>
                                            </div>
                                        </div>

                                        {formData.scope === 'Company' && (
                                            <div>
                                                <label style={s.label}>Target Company</label>
                                                <select className="rm-input" required value={formData.companyId}
                                                    onChange={e => setFormData({...formData, companyId: e.target.value})}
                                                    style={s.input}>
                                                    <option value="">-- Select Company --</option>
                                                    {companies.map(c => (
                                                        <option key={c._id} value={c._id}>{c.companyName}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        )}

                                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
                                            <div>
                                                <label style={s.label}>Super Admin Sub-Role</label>
                                                <select className="rm-input" value={formData.subRoleCategory}
                                                    onChange={e => setFormData({...formData, subRoleCategory: e.target.value})}
                                                    style={s.input}>
                                                    <option value="None">None (Standard Role)</option>
                                                    <option value="Super Admin Owner">👑 Super Admin Owner</option>
                                                    <option value="Billing Manager">Billing Manager</option>
                                                    <option value="Support Staff">Support Staff</option>
                                                    <option value="Content Manager">Content Manager</option>
                                                    <option value="Analytics Viewer">Analytics Viewer</option>
                                                </select>
                                            </div>
                                            <div style={{background:'#f8fafc',borderRadius:12,padding:14,border:'1px solid #e5e7eb'}}>
                                                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                                                    <label style={{...s.label,margin:0}}>Restrict Login Time</label>
                                                    <label style={{position:'relative',display:'inline-flex',alignItems:'center',cursor:'pointer'}}>
                                                        <input type="checkbox" checked={formData.timeBasedAccess.isRestricted}
                                                            onChange={e => setFormData({...formData, timeBasedAccess: {...formData.timeBasedAccess, isRestricted: e.target.checked}})}
                                                            style={{position:'absolute',opacity:0,width:0,height:0}} />
                                                        <div style={{
                                                            width:36,height:20,borderRadius:10,position:'relative',cursor:'pointer',transition:'background 0.2s',
                                                            background: formData.timeBasedAccess.isRestricted ? '#4f46e5' : '#d1d5db',
                                                        }}>
                                                            <div style={{
                                                                position:'absolute',top:2,width:16,height:16,borderRadius:'50%',background:'#fff',
                                                                transition:'left 0.2s',boxShadow:'0 1px 3px rgba(0,0,0,0.2)',
                                                                left: formData.timeBasedAccess.isRestricted ? 18 : 2,
                                                            }} />
                                                        </div>
                                                    </label>
                                                </div>
                                                {formData.timeBasedAccess.isRestricted && (
                                                    <div style={{display:'flex',gap:8,alignItems:'center'}}>
                                                        <input type="time" value={formData.timeBasedAccess.startTime}
                                                            onChange={e => setFormData({...formData, timeBasedAccess: {...formData.timeBasedAccess, startTime: e.target.value}})}
                                                            style={{...s.input,padding:'6px 10px',fontSize:12}} />
                                                        <span style={{color:'#9ca3af',fontSize:11,flexShrink:0}}>to</span>
                                                        <input type="time" value={formData.timeBasedAccess.endTime}
                                                            onChange={e => setFormData({...formData, timeBasedAccess: {...formData.timeBasedAccess, endTime: e.target.value}})}
                                                            style={{...s.input,padding:'6px 10px',fontSize:12}} />
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div>
                                            <div style={{display:'flex',justifyContent:'space-between',marginBottom:10}}>
                                                <label style={s.label}>Assign Permissions</label>
                                                {modalMode === 'clone' && <span style={{fontSize:11,color:'#f59e0b',fontWeight:600}}>Cloned from source</span>}
                                            </div>
                                            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,background:'#f9fafb',borderRadius:12,padding:12,border:'1px solid #e5e7eb'}}>
                                                {availablePermissions.map(perm => {
                                                    const checked = formData.subRoleCategory === 'Super Admin Owner' ? true : formData.permissions.includes(perm.id);
                                                    return (
                                                        <label key={perm.id} style={{
                                                            display:'flex',alignItems:'center',gap:10,
                                                            padding:'8px 10px',borderRadius:8,cursor: 'pointer',
                                                            transition:'background 0.15s',
                                                            background: checked ? '#eef2ff' : 'transparent',
                                                            opacity: 1,
                                                        }}
                                                        onMouseEnter={e=>{e.currentTarget.style.background=checked?'#eef2ff':'#fff';}}
                                                        onMouseLeave={e=>{e.currentTarget.style.background=checked?'#eef2ff':'transparent';}}>
                                                            <input type="checkbox"
                                                                disabled={formData.subRoleCategory === 'Super Admin Owner'}
                                                                checked={checked}
                                                                onChange={() => handlePermissionToggle(perm.id)}
                                                                style={{width:15,height:15,accentColor:'#4f46e5',cursor:'pointer'}} />
                                                            <span style={{fontSize:12,fontWeight:600,color:'#374151'}}>{perm.label}</span>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <button type="submit" style={{...s.btn('primary'),justifyContent:'center',padding:'12px',fontSize:13,letterSpacing:'-0.01em'}}>
                                            {modalMode === 'edit' ? 'Save Changes' : modalMode === 'clone' ? 'Clone Role' : 'Create Role & Permissions'}
                                        </button>
                                    </form>
                                </div>
                            </div>
                        )}

                    </div>
                </div>
            </div>
        </>
    );
}
