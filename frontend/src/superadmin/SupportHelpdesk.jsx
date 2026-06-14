import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import SuperAdminSidebar from './SuperAdminSidebar';
import NotificationBell from '../components/NotificationBell';

// ── SVG helper ──────────────────────────────────────────────────────────────
const Svg = ({ d, size = 16, stroke = 'currentColor', fill = 'none', strokeWidth = 1.8 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
    </svg>
);

const ICONS = {
    send:    'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z',
    search:  'M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z',
    chat:    ['M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z'],
    check:   'M5 13l4 4L19 7',
    clock:   ['M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0'],
    resolve: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0',
    close:   'M6 18L18 6M6 6l12 12',
    plus:    'M12 4v16m8-8H4',
    inbox:   ['M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4'],
    book:    ['M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253'],
    ticket:  ['M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z'],
    user:    ['M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2', 'M12 11a4 4 0 100-8 4 4 0 000 8z'],
    warning: ['M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z'],
    fire:    ['M17.657 18.657A8 8 0 016.343 7.343S7 9 7.5 10c2.5-3.5 1.5-6 1.5-6s.5 2.5 4 4.5c2.5 1.5 3.5 3 3.5 3s-1.5 1.5-1.5 1.5c1.5.5 2 2 2.657 2.657z']
};

// ── seed mock tickets to feel live ──────────────────────────────────────────
const MOCK_TICKETS = [
    {
        _id: 'T-001', companyName: 'Blinkit', adminEmail: 'ops@blinkit.com',
        issueType: 'Billing', priority: 'High', status: 'Open',
        subject: 'Invoice for March 2024 is incorrect',
        description: 'The invoice we received shows ₹24,999 but our plan is Plus (₹5,999). Please rectify this immediately as accounting is blocked.',
        replies: [], createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString()
    },
    {
        _id: 'T-002', companyName: 'Zepto', adminEmail: 'it@zepto.com',
        issueType: 'Attendance', priority: 'Medium', status: 'In Progress',
        subject: 'QR Scanner not working on Android',
        description: 'Our field employees use Android 12 devices. The QR attendance scanner launches but freezes after the camera preview shows. iOS works fine.',
        replies: [{ sender: 'SuperAdmin', message: 'Thanks for reporting. We have identified a camera permission race condition in Android 12. A patch will go out in v2.1.4 within 48 hours.', timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString() }],
        createdAt: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString()
    },
    {
        _id: 'T-003', companyName: 'NexCorp Tech', adminEmail: 'hr@nexcorp.io',
        issueType: 'Payroll', priority: 'Urgent', status: 'Open',
        subject: 'Salary slip PDF generation failing',
        description: 'When we click "Generate Payslip" for any employee for the month of May, the browser shows a blank white screen and a 500 error in console.',
        replies: [], createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString()
    },
    {
        _id: 'T-004', companyName: 'Finedge Capital', adminEmail: 'admin@finedge.com',
        issueType: 'SSO / Login', priority: 'Low', status: 'Resolved',
        subject: 'Google SSO redirect loop',
        description: 'Post the SSO configuration, clicking "Sign in with Google" redirects back to our login page in a loop without completing authentication.',
        replies: [
            { sender: 'SuperAdmin', message: 'The SAML redirect URI was incorrect in your SSO config. I have updated it to https://finedge.com/auth/callback. Please test.', timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString() },
            { sender: 'Client Admin', message: 'Confirmed working! Thank you for the quick fix.', timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString() }
        ],
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    },
];

// ── helpers ──────────────────────────────────────────────────────────────────
const priorityMeta = { Urgent: '#dc2626', High: '#ea580c', Medium: '#d97706', Low: '#16a34a' };
const statusMeta   = { Open: { bg:'#fef2f2', color:'#dc2626' }, 'In Progress': { bg:'#fffbeb', color:'#d97706' }, Resolved: { bg:'#f0fdf4', color:'#16a34a' } };
function timeAgo(iso) {
    const diff = (Date.now() - new Date(iso)) / 60000;
    if (diff < 1) return 'just now';
    if (diff < 60) return `${Math.round(diff)}m ago`;
    if (diff < 1440) return `${Math.round(diff / 60)}h ago`;
    return `${Math.round(diff / 1440)}d ago`;
}
function initials(name) { return (name || '').split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase(); }
function colorForName(name) {
    const palette = [['#eef2ff','#4338ca'],['#f0fdf4','#15803d'],['#fffbeb','#b45309'],['#fdf2f8','#9d174d'],['#eff6ff','#1d4ed8']];
    const i = (name?.charCodeAt(0) || 0) % palette.length;
    return palette[i];
}

// ─────────────────────────────────────────────────────────────────────────────
export default function SupportHelpdesk() {
    const navigate = useNavigate();
    const chatEndRef = useRef(null);

    const [tickets, setTickets]           = useState([]);
    const [faqs, setFaqs]                 = useState([]);
    const [selectedId, setSelectedId]     = useState(null);
    const [replyMsg, setReplyMsg]         = useState('');
    const [search, setSearch]             = useState('');
    const [filterStatus, setFilterStatus] = useState('All');
    const [subTab, setSubTab]             = useState('tickets');
    const [faqForm, setFaqForm]           = useState({ question:'', answer:'', category:'General' });
    const [superadmins, setSuperadmins]   = useState([]);
    const [avgResTime, setAvgResTime]     = useState(0);

    const selectedTicket = tickets.find(t => t._id === selectedId) || null;

    // scroll to bottom of chat when thread changes
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [selectedId, selectedTicket?.replies?.length]);

    // try real API
    useEffect(() => {
        const load = async () => {
            try {
                const token = localStorage.getItem('authToken');
                const res = await fetch('/api/superadmin/tickets', { headers: { 'Authorization': `Bearer ${token}` } });
                if (res.ok) {
                    const d = await res.json();
                    if (Array.isArray(d)) {
                        const mapped = d.map(t => {
                            const roleLabel = t.employeeId?.role === 'admin' ? 'admin' : t.employeeId?.role === 'hr' ? 'hr' : 'employee';
                            return {
                                _id: t._id,
                                companyName: t.employeeId?.company?.companyName || t.employeeId?.companyName || 'General Platform',
                                adminEmail: t.employeeId?.email || 'N/A',
                                issueType: t.category || 'General',
                                priority: t.priority || 'Medium',
                                status: t.status || 'Open',
                                subject: t.subject || 'No Subject',
                                description: t.description || '',
                                replies: t.thread ? t.thread.map(r => {
                                    const rRoleLabel = r.senderModel === 'Admin' ? 'admin' : r.senderModel === 'Hr' ? 'hr' : 'employee';
                                    return {
                                        sender: r.senderModel === 'SuperAdmin' ? 'SuperAdmin' : r.senderId?.name ? `${r.senderId.name} (${rRoleLabel})` : 'Client',
                                        message: r.message,
                                        timestamp: r.timestamp || r.createdAt
                                    };
                                }) : [],
                                createdAt: t.createdAt,
                                assignedTo: t.assignedTo,
                                isEscalated: t.isEscalated,
                                isSlaBreached: t.isSlaBreached
                            };
                        });
                        setTickets(mapped);
                        setAvgResTime(d.avgResolutionTimeHours || 0);
                        if (mapped.length > 0 && !selectedId) setSelectedId(mapped[0]._id);
                    } else if (d.tickets) {
                        const mapped = d.tickets.map(t => {
                            const roleLabel = t.employeeId?.role === 'admin' ? 'admin' : t.employeeId?.role === 'hr' ? 'hr' : 'employee';
                            return {
                                _id: t._id,
                                companyName: t.employeeId?.company?.companyName || t.employeeId?.companyName || 'General Platform',
                                adminEmail: t.employeeId?.email || 'N/A',
                                issueType: t.category || 'General',
                                priority: t.priority || 'Medium',
                                status: t.status || 'Open',
                                subject: t.subject || 'No Subject',
                                description: t.description || '',
                                replies: t.thread ? t.thread.map(r => {
                                    const rRoleLabel = r.senderModel === 'Admin' ? 'admin' : r.senderModel === 'Hr' ? 'hr' : 'employee';
                                    return {
                                        sender: r.senderModel === 'SuperAdmin' ? 'SuperAdmin' : r.senderId?.name ? `${r.senderId.name} (${rRoleLabel})` : 'Client',
                                        message: r.message,
                                        timestamp: r.timestamp || r.createdAt
                                    };
                                }) : [],
                                createdAt: t.createdAt,
                                assignedTo: t.assignedTo,
                                isEscalated: t.isEscalated,
                                isSlaBreached: t.isSlaBreached
                            };
                        });
                        setTickets(mapped);
                        setAvgResTime(d.avgResolutionTimeHours || 0);
                        if (mapped.length > 0 && !selectedId) setSelectedId(mapped[0]._id);
                    }
                }
                const faqRes = await fetch('/api/helpdesk/faqs', { headers: { 'Authorization': `Bearer ${token}` } });
                if (faqRes.ok) setFaqs(await faqRes.json());
                const saRes = await fetch('/api/superadmin/superadmins', { headers: { 'Authorization': `Bearer ${token}` } });
                if (saRes.ok) setSuperadmins(await saRes.json());
            } catch (err) { console.error("Failed loading support helpdesk data:", err); }
        };
        load();
    }, []);

    // ── actions ──────────────────────────────────────────────────────────────
    const sendReply = (e) => {
        e.preventDefault();
        if (!replyMsg.trim() || !selectedTicket) return;
        const newReply = { sender: 'SuperAdmin', message: replyMsg.trim(), timestamp: new Date().toISOString() };
        setTickets(prev => prev.map(t =>
            t._id === selectedId
                ? { ...t, replies: [...(t.replies||[]), newReply], status: t.status === 'Open' ? 'In Progress' : t.status }
                : t
        ));
        const messageToSend = replyMsg.trim();
        setReplyMsg('');
        const token = localStorage.getItem('authToken');
        fetch(`/api/superadmin/tickets/${selectedId}/reply`, {
            method:'POST',
            headers:{'Content-Type':'application/json', 'Authorization': `Bearer ${token}`},
            body: JSON.stringify({ message: messageToSend })
        }).catch(()=>{});
    };

    const resolveTicket = (id) => {
        setTickets(prev => prev.map(t => t._id === id ? {...t, status:'Resolved'} : t));
        const token = localStorage.getItem('authToken');
        fetch(`/api/superadmin/tickets/${id}/status`, {
            method:'PUT',
            headers:{'Content-Type':'application/json', 'Authorization': `Bearer ${token}`},
            body: JSON.stringify({status:'Resolved'})
        }).catch(()=>{});
    };

    const assignTicket = (e) => {
        const adminId = e.target.value;
        const assignedObj = adminId ? superadmins.find(s => s._id === adminId) : null;
        setTickets(prev => prev.map(t => t._id === selectedId ? {...t, assignedTo: assignedObj} : t));
        const token = localStorage.getItem('authToken');
        fetch(`/api/superadmin/tickets/${selectedId}/assign`, {
            method: 'PUT', headers: {'Content-Type':'application/json', 'Authorization': `Bearer ${token}`},
            body: JSON.stringify({ assignedTo: adminId || null })
        }).catch(()=>{});
    };

    const toggleEscalate = () => {
        setTickets(prev => prev.map(t => t._id === selectedId ? {...t, isEscalated: !t.isEscalated} : t));
        const token = localStorage.getItem('authToken');
        fetch(`/api/superadmin/tickets/${selectedId}/escalate`, {
            method: 'PUT', headers: {'Content-Type':'application/json', 'Authorization': `Bearer ${token}`}
        }).catch(()=>{});
    };

    const saveFaq = (e) => {
        e.preventDefault();
        setFaqs(prev => [...prev, { _id: `faq_${Date.now()}`, ...faqForm }]);
        const faqData = { ...faqForm };
        setFaqForm({ question:'', answer:'', category:'General' });
        const token = localStorage.getItem('authToken');
        fetch('/api/helpdesk/faqs', {
            method:'POST',
            headers:{'Content-Type':'application/json', 'Authorization': `Bearer ${token}`},
            body: JSON.stringify(faqData)
        }).catch(()=>{});
    };

    // ── filtered list ─────────────────────────────────────────────────────────
    const visible = tickets.filter(t => {
        const matchSearch = !search || t.companyName.toLowerCase().includes(search.toLowerCase()) || t.subject?.toLowerCase().includes(search.toLowerCase());
        const matchStatus = filterStatus === 'All' || t.status === filterStatus;
        return matchSearch && matchStatus;
    });

    const stats = {
        total: tickets.length,
        open: tickets.filter(t=>t.status==='Open').length,
        inProgress: tickets.filter(t=>t.status==='In Progress').length,
        resolved: tickets.filter(t=>t.status==='Resolved').length,
    };

    return (
        <>
        <style>{`
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
            .hd-root * { font-family:'Inter',sans-serif; box-sizing:border-box; }
            @keyframes hd-fade { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:none} }
            .hd-fade { animation: hd-fade 0.25s ease; }
            .hd-issue:hover { background:#f1f5f9 !important; }
            .hd-issue.active { background:#eef2ff !important; border-left-color:#6366f1 !important; }
            .hd-reply-input:focus { border-color:#6366f1 !important; box-shadow:0 0 0 3px rgba(99,102,241,0.15) !important; }
            .hd-search:focus { border-color:#6366f1 !important; outline:none; }
            .hd-send-btn:hover { background:#4338ca !important; transform:scale(1.05); }
            ::-webkit-scrollbar { width:5px; height:5px; }
            ::-webkit-scrollbar-track { background:transparent; }
            ::-webkit-scrollbar-thumb { background:#e2e8f0; border-radius:99px; }
        `}</style>

        <div className="hd-root" style={{display:'flex',minHeight:'100vh',background:'#f8fafc'}}>
            <SuperAdminSidebar
                activeTab="helpdesk"
                setActiveTab={(tab) => navigate('/superadmin/dashboard', { state: { initialTab: tab } })}
            />

            <div style={{flex:1, marginLeft:256, display:'flex', flexDirection:'column', minHeight:'100vh'}}>

                {/* ── TOP HEADER ── */}
                <div style={{padding:'20px 28px 0',display:'flex',alignItems:'center',gap:12,marginBottom:20}}>
                    <div style={{background:'linear-gradient(135deg,#0891b2,#06b6d4)',borderRadius:12,padding:10,display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 4px 14px rgba(8,145,178,0.35)'}}>
                        <Svg d={ICONS.chat} size={20} stroke="#fff" />
                    </div>
                    <div>
                        <h1 style={{margin:0,fontSize:22,fontWeight:800,color:'#111827',letterSpacing:'-0.02em'}}>Support Helpdesk</h1>
                        <p style={{margin:'3px 0 0',fontSize:13,color:'#64748b'}}>Manage tenant issues and resolve them via live chat</p>
                    </div>

                    {/* Tab nav */}
                    <div style={{marginLeft:'auto',display:'flex',alignItems:'center',gap:16}}>
                        <NotificationBell />
                        <div style={{display:'flex',gap:2,background:'#fff',border:'1px solid #e5e7eb',borderRadius:12,padding:4,boxShadow:'0 1px 3px rgba(0,0,0,0.04)'}}>
                        {[{id:'tickets',icon:ICONS.inbox,label:`Queue (${stats.open} open)`},{id:'faqs',icon:ICONS.book,label:'Knowledge Base'}].map(tab=>(
                            <button key={tab.id} onClick={()=>setSubTab(tab.id)} style={{
                                display:'flex',alignItems:'center',gap:6,padding:'8px 16px',borderRadius:9,border:'none',cursor:'pointer',
                                fontSize:12,fontWeight:600,transition:'all 0.15s',
                                background: subTab===tab.id ? '#0f172a' : 'transparent',
                                color: subTab===tab.id ? '#fff' : '#6b7280',
                                boxShadow: subTab===tab.id ? '0 2px 8px rgba(15,23,42,0.3)' : 'none',
                            }}>
                                <Svg d={tab.icon} size={13} />{tab.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

                {/* ── KPI STRIP ── */}
                <div style={{padding:'0 28px',display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:14,marginBottom:20}}>
                    {[
                        { label:'Total Tickets', val:stats.total, accent:'#6366f1', bg:'linear-gradient(135deg,#4f46e5,#6366f1)', dark:true },
                        { label:'Open', val:stats.open, accent:'#dc2626' },
                        { label:'In Progress', val:stats.inProgress, accent:'#d97706' },
                        { label:'Resolved', val:stats.resolved, accent:'#16a34a' },
                        { label:'Avg Resolution', val:`${avgResTime}h`, accent:'#475569' },
                    ].map((m,i)=>(
                        <div key={m.label} style={{
                            borderRadius:16,border:'1px solid #e5e7eb',padding:'16px 20px',
                            background: i===0 ? m.bg : '#fff',
                            boxShadow: i===0 ? '0 4px 14px rgba(99,102,241,0.3)' : '0 1px 3px rgba(0,0,0,0.05)',
                        }}>
                            <p style={{margin:'0 0 6px',fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.1em',color: i===0 ? 'rgba(255,255,255,0.7)' : '#9ca3af'}}>{m.label}</p>
                            <p style={{margin:0,fontSize:28,fontWeight:900,letterSpacing:'-0.03em',color: i===0 ? '#fff' : m.accent}}>{m.val}</p>
                        </div>
                    ))}
                </div>

                {/* ── TICKETS CHAT VIEW ── */}
                {subTab === 'tickets' && (
                <div className="hd-fade" style={{display:'grid',gridTemplateColumns:'340px 1fr',flex:1,gap:0,margin:'0 28px 28px',background:'#fff',borderRadius:20,border:'1px solid #e5e7eb',boxShadow:'0 4px 24px rgba(0,0,0,0.06)',overflow:'hidden',minHeight:'calc(100vh - 280px)'}}>

                    {/* ─ LEFT: ISSUE LIST ──────────────────────────── */}
                    <div style={{borderRight:'1px solid #f1f5f9',display:'flex',flexDirection:'column',background:'#fafbfc'}}>

                        {/* Search + Filter */}
                        <div style={{padding:'16px 14px 12px',borderBottom:'1px solid #f1f5f9',display:'flex',flexDirection:'column',gap:8}}>
                            <div style={{position:'relative'}}>
                                <span style={{position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:'#94a3b8',pointerEvents:'none'}}>
                                    <Svg d={ICONS.search} size={14} />
                                </span>
                                <input
                                    className="hd-search"
                                    value={search} onChange={e=>setSearch(e.target.value)}
                                    placeholder="Search companies or issues..."
                                    style={{width:'100%',boxSizing:'border-box',padding:'8px 10px 8px 32px',borderRadius:10,border:'1px solid #e5e7eb',background:'#fff',fontSize:12,fontWeight:500,color:'#111827',transition:'border 0.15s'}}
                                />
                            </div>
                            <div style={{display:'flex',gap:4}}>
                                {['All','Open','In Progress','Resolved'].map(s=>(
                                    <button key={s} onClick={()=>setFilterStatus(s)} style={{
                                        padding:'3px 10px',borderRadius:20,border:'none',cursor:'pointer',fontSize:10,fontWeight:700,transition:'all 0.15s',
                                        background: filterStatus===s ? '#111827' : '#f1f5f9',
                                        color: filterStatus===s ? '#fff' : '#64748b',
                                    }}>{s}</button>
                                ))}
                            </div>
                        </div>

                        {/* Issue List */}
                        <div style={{overflowY:'auto',flex:1}}>
                            {visible.length === 0 && (
                                <div style={{padding:40,textAlign:'center',color:'#9ca3af',fontSize:12,fontWeight:500}}>No tickets match your filter.</div>
                            )}
                            {visible.map(t=>{
                                const [avatarBg, avatarColor] = colorForName(t.companyName);
                                const sm = statusMeta[t.status] || statusMeta['Open'];
                                return (
                                    <div key={t._id}
                                        className={`hd-issue${selectedId===t._id?' active':''}`}
                                        onClick={()=>setSelectedId(t._id)}
                                        style={{
                                            padding:'14px 14px',borderBottom:'1px solid #f1f5f9',cursor:'pointer',
                                            borderLeft: selectedId===t._id ? '3px solid #6366f1' : '3px solid transparent',
                                            transition:'all 0.15s',
                                        }}>
                                        <div style={{display:'flex',alignItems:'flex-start',gap:10}}>
                                            <div style={{width:36,height:36,borderRadius:10,background:avatarBg,color:avatarColor,display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:800,flexShrink:0}}>
                                                {initials(t.companyName)}
                                            </div>
                                            <div style={{flex:1,minWidth:0}}>
                                                <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:4}}>
                                                    <span style={{fontWeight:700,fontSize:13,color:'#111827',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{t.companyName}</span>
                                                    <span style={{fontSize:10,color:'#9ca3af',fontWeight:500,whiteSpace:'nowrap',flexShrink:0}}>{timeAgo(t.createdAt)}</span>
                                                </div>
                                                <div style={{fontSize:12,color:'#374151',fontWeight:600,marginTop:2,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{t.subject || t.issueType}</div>
                                                <div style={{fontSize:11,color:'#9ca3af',marginTop:3,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{t.description}</div>
                                                <div style={{display:'flex',gap:5,marginTop:7,flexWrap:'wrap'}}>
                                                    <span style={{fontSize:9,fontWeight:700,padding:'2px 7px',borderRadius:20,background:sm.bg,color:sm.color,textTransform:'uppercase',letterSpacing:'0.05em'}}>{t.status}</span>
                                                    {t.priority && <span style={{fontSize:9,fontWeight:700,padding:'2px 7px',borderRadius:20,background:'#f8fafc',color:priorityMeta[t.priority]||'#64748b',border:`1px solid ${priorityMeta[t.priority]||'#e5e7eb'}`,textTransform:'uppercase',letterSpacing:'0.05em'}}>{t.priority}</span>}
                                                    {t.isEscalated && <span style={{fontSize:9,fontWeight:700,padding:'2px 7px',borderRadius:20,background:'#fef2f2',color:'#ef4444',border:'1px solid #fca5a5',textTransform:'uppercase',letterSpacing:'0.05em',display:'flex',alignItems:'center',gap:2}}><Svg d={ICONS.fire} size={8}/> Escalated</span>}
                                                    {t.isSlaBreached && <span style={{fontSize:9,fontWeight:700,padding:'2px 7px',borderRadius:20,background:'#fefce8',color:'#ca8a04',border:'1px solid #fde047',textTransform:'uppercase',letterSpacing:'0.05em',display:'flex',alignItems:'center',gap:2}}><Svg d={ICONS.warning} size={8}/> SLA Breached</span>}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* ─ RIGHT: CHAT THREAD ───────────────────────── */}
                    {selectedTicket ? (
                        <div style={{display:'flex',flexDirection:'column',height:'100%'}}>

                            {/* Chat Header */}
                            <div style={{padding:'14px 20px',borderBottom:'1px solid #f1f5f9',background:'#fff',display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}>
                                <div style={{display:'flex',alignItems:'center',gap:12}}>
                                    {(()=>{const [bg,cl]=colorForName(selectedTicket.companyName); return(
                                        <div style={{width:40,height:40,borderRadius:12,background:bg,color:cl,display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:800}}>{initials(selectedTicket.companyName)}</div>
                                    );})()}
                                    <div>
                                        <div style={{fontWeight:800,fontSize:14,color:'#111827'}}>{selectedTicket.companyName}</div>
                                        <div style={{fontSize:11,color:'#64748b',marginTop:1}}>{selectedTicket.adminEmail} · <span style={{color: priorityMeta[selectedTicket.priority]||'#64748b',fontWeight:700}}>{selectedTicket.priority}</span> priority</div>
                                    </div>
                                </div>
                                <div style={{display:'flex',gap:8,alignItems:'center'}}>
                                    <div style={{display:'flex',alignItems:'center',gap:4,marginRight:8}}>
                                        <Svg d={ICONS.user} size={14} stroke="#9ca3af"/>
                                        <select value={selectedTicket.assignedTo?._id || ''} onChange={assignTicket} style={{
                                            border:'none',background:'transparent',fontSize:12,fontWeight:600,color:'#4f46e5',cursor:'pointer',outline:'none',appearance:'none'
                                        }}>
                                            <option value="">Unassigned</option>
                                            {superadmins.map(sa => <option key={sa._id} value={sa._id}>{sa.name}</option>)}
                                        </select>
                                    </div>
                                    <button onClick={toggleEscalate} style={{
                                        display:'flex',alignItems:'center',gap:4,padding:'6px 12px',
                                        background: selectedTicket.isEscalated ? '#fee2e2' : '#f1f5f9',
                                        color: selectedTicket.isEscalated ? '#ef4444' : '#64748b',
                                        border: 'none', borderRadius:9, fontSize:12, fontWeight:700, cursor:'pointer', transition:'all 0.15s'
                                    }}>
                                        <Svg d={ICONS.fire} size={13}/> {selectedTicket.isEscalated ? 'Escalated' : 'Escalate'}
                                    </button>
                                    {selectedTicket.status !== 'Resolved' && (
                                        <button onClick={()=>resolveTicket(selectedTicket._id)} style={{
                                            display:'flex',alignItems:'center',gap:6,padding:'7px 14px',
                                            background:'#f0fdf4',color:'#16a34a',border:'1px solid #bbf7d0',
                                            borderRadius:9,fontSize:12,fontWeight:700,cursor:'pointer',transition:'all 0.15s'
                                        }}
                                        onMouseEnter={e=>e.currentTarget.style.background='#dcfce7'}
                                        onMouseLeave={e=>e.currentTarget.style.background='#f0fdf4'}>
                                            <Svg d={ICONS.resolve} size={13}/> Mark Resolved
                                        </button>
                                    )}
                                    {selectedTicket.status === 'Resolved' && (
                                        <span style={{display:'flex',alignItems:'center',gap:5,padding:'6px 12px',background:'#f0fdf4',color:'#16a34a',border:'1px solid #bbf7d0',borderRadius:9,fontSize:12,fontWeight:700}}>
                                            <Svg d={ICONS.check} size={13}/> Resolved
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Thread Body */}
                            <div style={{flex:1,overflowY:'auto',padding:'20px 24px',display:'flex',flexDirection:'column',gap:14,background:'#fafbfc'}}>

                                {/* Original issue bubble */}
                                <div style={{display:'flex',gap:10,alignItems:'flex-start'}}>
                                    {(()=>{const [bg,cl]=colorForName(selectedTicket.companyName); return(
                                        <div style={{width:32,height:32,borderRadius:9,background:bg,color:cl,display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,fontWeight:800,flexShrink:0}}>{initials(selectedTicket.companyName)}</div>
                                    );})()}
                                    <div style={{maxWidth:'75%'}}>
                                        <div style={{display:'flex',alignItems:'baseline',gap:8,marginBottom:4}}>
                                            <span style={{fontSize:12,fontWeight:700,color:'#111827'}}>{selectedTicket.companyName}</span>
                                            <span style={{fontSize:10,color:'#9ca3af'}}>{timeAgo(selectedTicket.createdAt)}</span>
                                        </div>
                                        <div style={{background:'#fff',border:'1px solid #e5e7eb',borderRadius:'4px 16px 16px 16px',padding:'12px 16px',boxShadow:'0 1px 4px rgba(0,0,0,0.05)'}}>
                                            <div style={{fontSize:11,fontWeight:700,color:'#6366f1',marginBottom:5,textTransform:'uppercase',letterSpacing:'0.05em'}}>{selectedTicket.issueType} Issue</div>
                                            <p style={{margin:0,fontSize:13,color:'#374151',lineHeight:1.6}}>{selectedTicket.description}</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Reply bubbles */}
                                {(selectedTicket.replies||[]).map((r,i)=>{
                                    const isAdmin = r.sender === 'SuperAdmin';
                                    return (
                                        <div key={i} style={{display:'flex',gap:10,alignItems:'flex-start',flexDirection: isAdmin ? 'row-reverse' : 'row'}}>
                                            <div style={{
                                                width:32,height:32,borderRadius:9,flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,fontWeight:800,
                                                background: isAdmin ? 'linear-gradient(135deg,#4f46e5,#6366f1)' : '#f1f5f9',
                                                color: isAdmin ? '#fff' : '#64748b',
                                            }}>
                                                {isAdmin ? 'SA' : initials(selectedTicket.companyName)}
                                            </div>
                                            <div style={{maxWidth:'70%'}}>
                                                <div style={{display:'flex',alignItems:'baseline',gap:8,marginBottom:4,justifyContent: isAdmin ? 'flex-end' : 'flex-start'}}>
                                                    <span style={{fontSize:12,fontWeight:700,color:'#111827'}}>{isAdmin ? 'Support HQ' : r.sender}</span>
                                                    <span style={{fontSize:10,color:'#9ca3af'}}>{timeAgo(r.timestamp)}</span>
                                                </div>
                                                <div style={{
                                                    borderRadius: isAdmin ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                                                    padding:'12px 16px',fontSize:13,lineHeight:1.6,color:'#374151',
                                                    background: isAdmin ? 'linear-gradient(135deg,#4f46e5,#6366f1)' : '#fff',
                                                    color: isAdmin ? '#fff' : '#374151',
                                                    border: isAdmin ? 'none' : '1px solid #e5e7eb',
                                                    boxShadow: isAdmin ? '0 4px 14px rgba(99,102,241,0.35)' : '0 1px 4px rgba(0,0,0,0.05)',
                                                }}>
                                                    {r.message}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={chatEndRef} />
                            </div>

                            {/* Reply Compose Bar */}
                            <div style={{padding:'14px 20px',borderTop:'1px solid #f1f5f9',background:'#fff'}}>
                                {selectedTicket.status === 'Resolved' ? (
                                    <div style={{textAlign:'center',fontSize:12,color:'#9ca3af',fontWeight:600,padding:'10px 0'}}>
                                        This ticket is resolved. Reopen it to send a reply.
                                    </div>
                                ) : (
                                    <form onSubmit={sendReply} style={{display:'flex',gap:8,alignItems:'flex-end'}}>
                                        <div style={{flex:1,position:'relative'}}>
                                            <textarea
                                                className="hd-reply-input"
                                                rows={2}
                                                value={replyMsg}
                                                onChange={e=>setReplyMsg(e.target.value)}
                                                onKeyDown={e=>{ if(e.key==='Enter' && !e.shiftKey){e.preventDefault();sendReply(e);}}}
                                                placeholder="Type your reply and press Enter to send…"
                                                style={{
                                                    width:'100%',padding:'11px 14px',borderRadius:12,border:'1.5px solid #e5e7eb',
                                                    background:'#f8fafc',fontSize:13,fontWeight:500,color:'#111827',resize:'none',
                                                    fontFamily:'inherit',boxSizing:'border-box',transition:'border 0.15s',lineHeight:1.5,
                                                }}
                                            />
                                            <div style={{position:'absolute',bottom:8,right:10,fontSize:10,color:'#c7d2fe'}}>⏎ Enter</div>
                                        </div>
                                        <button type="submit" className="hd-send-btn" style={{
                                            width:44,height:44,borderRadius:12,border:'none',cursor:'pointer',
                                            background:'#4f46e5',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',
                                            boxShadow:'0 4px 12px rgba(99,102,241,0.4)',transition:'all 0.15s',flexShrink:0,
                                        }}>
                                            <Svg d={ICONS.send} size={16} />
                                        </button>
                                    </form>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',height:'100%',gap:12,color:'#9ca3af'}}>
                            <div style={{width:64,height:64,borderRadius:20,background:'#f1f5f9',display:'flex',alignItems:'center',justifyContent:'center'}}>
                                <Svg d={ICONS.chat} size={28} stroke="#94a3b8"/>
                            </div>
                            <p style={{margin:0,fontWeight:700,fontSize:14,color:'#374151'}}>Select a Conversation</p>
                            <p style={{margin:0,fontSize:12}}>Choose an issue from the left panel to view the thread</p>
                        </div>
                    )}
                </div>
                )}

                {/* ── FAQ / KNOWLEDGE BASE ── */}
                {subTab === 'faqs' && (
                    <div className="hd-fade" style={{display:'grid',gridTemplateColumns:'360px 1fr',gap:20,margin:'0 28px 28px',alignItems:'start'}}>
                        <div style={{background:'#fff',borderRadius:20,border:'1px solid #e5e7eb',boxShadow:'0 2px 8px rgba(0,0,0,0.05)',overflow:'hidden'}}>
                            <div style={{padding:'14px 20px',borderBottom:'1px solid #f3f4f6',display:'flex',alignItems:'center',gap:8}}>
                                <div style={{width:6,height:6,borderRadius:'50%',background:'#4f46e5'}}/>
                                <h4 style={{margin:0,fontSize:12,fontWeight:700,color:'#374151',textTransform:'uppercase',letterSpacing:'0.08em'}}>Add Knowledge Article</h4>
                            </div>
                            <form onSubmit={saveFaq} style={{padding:20,display:'flex',flexDirection:'column',gap:14}}>
                                {[{label:'Question',key:'question',type:'input',placeholder:'e.g. How to reset password?'},{label:'Answer / Resolution',key:'answer',type:'textarea',placeholder:'Step-by-step resolution...'}].map(f=>(
                                    <div key={f.key}>
                                        <label style={{display:'block',fontSize:10,fontWeight:700,color:'#6b7280',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:6}}>{f.label}</label>
                                        {f.type==='textarea' ? (
                                            <textarea required rows={4} value={faqForm[f.key]} onChange={e=>setFaqForm({...faqForm,[f.key]:e.target.value})} style={{width:'100%',padding:'9px 12px',borderRadius:9,border:'1px solid #e5e7eb',background:'#f9fafb',fontSize:12,fontWeight:500,color:'#111827',outline:'none',boxSizing:'border-box',fontFamily:'inherit',resize:'vertical'}} placeholder={f.placeholder}/>
                                        ):(
                                            <input type="text" required value={faqForm[f.key]} onChange={e=>setFaqForm({...faqForm,[f.key]:e.target.value})} style={{width:'100%',padding:'9px 12px',borderRadius:9,border:'1px solid #e5e7eb',background:'#f9fafb',fontSize:12,fontWeight:500,color:'#111827',outline:'none',boxSizing:'border-box',fontFamily:'inherit'}} placeholder={f.placeholder}/>
                                        )}
                                    </div>
                                ))}
                                <div>
                                    <label style={{display:'block',fontSize:10,fontWeight:700,color:'#6b7280',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:6}}>Category</label>
                                    <select value={faqForm.category} onChange={e=>setFaqForm({...faqForm,category:e.target.value})} style={{width:'100%',padding:'9px 12px',borderRadius:9,border:'1px solid #e5e7eb',background:'#f9fafb',fontSize:12,fontWeight:500,color:'#111827',outline:'none',fontFamily:'inherit'}}>
                                        {['General','Billing','Attendance','Payroll','Troubleshooting','SSO / Login'].map(c=><option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                                <button type="submit" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:8,padding:'11px',borderRadius:10,border:'none',background:'linear-gradient(135deg,#4f46e5,#6366f1)',color:'#fff',fontSize:12,fontWeight:700,cursor:'pointer',boxShadow:'0 4px 12px rgba(99,102,241,0.35)',transition:'transform 0.15s'}}
                                    onMouseEnter={e=>e.currentTarget.style.transform='translateY(-1px)'}
                                    onMouseLeave={e=>e.currentTarget.style.transform='none'}>
                                    <Svg d={ICONS.plus} size={14}/> Publish Article
                                </button>
                            </form>
                        </div>
                        <div style={{background:'#fff',borderRadius:20,border:'1px solid #e5e7eb',boxShadow:'0 2px 8px rgba(0,0,0,0.05)',overflow:'hidden'}}>
                            <div style={{padding:'14px 20px',borderBottom:'1px solid #f3f4f6',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                                <div style={{display:'flex',alignItems:'center',gap:8}}>
                                    <div style={{width:6,height:6,borderRadius:'50%',background:'#22c55e'}}/>
                                    <h4 style={{margin:0,fontSize:12,fontWeight:700,color:'#374151',textTransform:'uppercase',letterSpacing:'0.08em'}}>Knowledge Base</h4>
                                </div>
                                <span style={{fontSize:11,color:'#94a3b8',fontWeight:600}}>{faqs.length} articles</span>
                            </div>
                            <div style={{padding:20,display:'flex',flexDirection:'column',gap:12,maxHeight:'65vh',overflowY:'auto'}}>
                                {faqs.length===0 ? (
                                    <div style={{textAlign:'center',padding:48,color:'#9ca3af',fontSize:13,fontWeight:500,background:'#f9fafb',borderRadius:12,border:'2px dashed #e5e7eb'}}>
                                        <div style={{fontSize:28,marginBottom:8}}>📚</div>No articles yet. Add your first entry.
                                    </div>
                                ) : faqs.map(f=>(
                                    <div key={f._id} style={{background:'#f9fafb',borderRadius:12,border:'1px solid #e5e7eb',padding:'14px 16px',transition:'all 0.15s'}}
                                        onMouseEnter={e=>{e.currentTarget.style.background='#fff';e.currentTarget.style.boxShadow='0 3px 10px rgba(0,0,0,0.06)';}}
                                        onMouseLeave={e=>{e.currentTarget.style.background='#f9fafb';e.currentTarget.style.boxShadow='none';}}>
                                        <div style={{marginBottom:6}}><span style={{background:'#eef2ff',color:'#4338ca',fontSize:9,fontWeight:700,padding:'2px 8px',borderRadius:20,textTransform:'uppercase',letterSpacing:'0.06em'}}>{f.category}</span></div>
                                        <h5 style={{margin:'0 0 6px',fontSize:13,fontWeight:700,color:'#111827'}}>Q: {f.question}</h5>
                                        <p style={{margin:0,fontSize:12,color:'#6b7280',lineHeight:1.5,paddingLeft:12,borderLeft:'2px solid #6366f1'}}>A: {f.answer}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
        </>
    );
}
