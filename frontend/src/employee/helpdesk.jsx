import { useState, useEffect, useRef } from 'react';
import EmployeeSidebar from '../components/EmployeeSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// ─── Helpers ────────────────────────────────────────────────────────────────
const STATUS_CFG = {
  Open:           { bg:'#fff7ed',   color:'#ea580c', dot:'#f97316', label:'Open'        },
  'In Progress':  { bg:'#fffbeb',   color:'#b45309', dot:'#f59e0b', label:'In Progress' },
  Resolved:       { bg:'#0f172a',   color:'#fff',    dot:'#4ade80', label:'Resolved'    },
  Closed:         { bg:'#f8fafc',   color:'#94a3b8', dot:'#cbd5e1', label:'Closed'      },
};
const PRIO_CFG = {
  Low:    { bg:'#f8fafc', color:'#475569', border:'#e2e8f0' },
  Medium: { bg:'#0f172a', color:'#fff',    border:'#0f172a' },
  High:   { bg:'#fff7ed', color:'#ea580c', border:'#fed7aa' },
  Urgent: { bg:'#fef2f2', color:'#dc2626', border:'#fecaca' },
};
const CAT_ICON = { 'IT Support':'💻','HR Query':'🧑‍💼','Admin Request':'📁','Payroll Issue':'💰','Other':'📌' };

function fmt(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
}
function timeAgo(iso) {
  if (!iso) return '';
  const d = (Date.now()-new Date(iso))/60000;
  if (d<1) return 'just now';
  if (d<60) return `${Math.round(d)}m ago`;
  if (d<1440) return `${Math.round(d/60)}h ago`;
  return `${Math.round(d/1440)}d ago`;
}

function StatusBadge({ status }) {
  const c = STATUS_CFG[status] || STATUS_CFG.Open;
  return (
    <span style={{display:'inline-flex',alignItems:'center',gap:5,padding:'3px 11px',borderRadius:20,fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'0.06em',background:c.bg,color:c.color}}>
      <span style={{width:6,height:6,borderRadius:'50%',background:c.dot,flexShrink:0,animation:status==='Open'?'pulse 1.5s infinite':undefined}} />
      {c.label}
    </span>
  );
}
function PriorityBadge({ priority }) {
  const c = PRIO_CFG[priority] || PRIO_CFG.Medium;
  return (
    <span style={{display:'inline-flex',alignItems:'center',padding:'2px 9px',borderRadius:20,fontSize:9,fontWeight:800,textTransform:'uppercase',letterSpacing:'0.06em',background:c.bg,color:c.color,border:`1px solid ${c.border}`}}>
      {priority}
    </span>
  );
}

// ── Who Helped Badge ──────────────────────────────────────────────────────────
function ResolverBadge({ senderModel, senderName }) {
  if (!senderName || senderModel === 'Employee') return null;
  const isAdmin = senderModel === 'Admin';
  return (
    <span style={{display:'inline-flex',alignItems:'center',gap:4,padding:'2px 9px',borderRadius:20,fontSize:9,fontWeight:700,background:isAdmin?'#eff6ff':'#f0fdf4',color:isAdmin?'#1d4ed8':'#15803d',border:`1px solid ${isAdmin?'#bfdbfe':'#bbf7d0'}`,marginLeft:4}}>
      {isAdmin ? '👤 Admin' : '🧑‍💼 HR'} · {senderName}
    </span>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// TAB 1 — MY TICKETS
// ══════════════════════════════════════════════════════════════════════════════
function MyTicketsTab({ refresh }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [replyText, setReplyText] = useState({});
  const [sending, setSending] = useState({});

  const fetchTickets = async () => {
    setLoading(true);
    const token = localStorage.getItem('authToken');
    try {
      const res = await fetch('/api/helpdesk/tickets?mine=true', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) setTickets(await res.json());
    } catch { toast.error('Failed to load tickets.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchTickets(); }, [refresh]);

  const handleReply = async (ticketId) => {
    const msg = (replyText[ticketId]||'').trim();
    if (!msg) return;
    setSending(p=>({...p,[ticketId]:true}));
    const token = localStorage.getItem('authToken');
    try {
      const res = await fetch(`/api/helpdesk/tickets/${ticketId}/reply`, {
        method:'POST',
        headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},
        body:JSON.stringify({message:msg})
      });
      if (!res.ok) throw new Error();
      toast.success('Reply sent!');
      setReplyText(p=>({...p,[ticketId]:''}));
      fetchTickets();
    } catch { toast.error('Failed to send reply.'); }
    finally { setSending(p=>({...p,[ticketId]:false})); }
  };

  if (loading) return (
    <div style={{display:'flex',flexDirection:'column',gap:12}}>
      {[...Array(3)].map((_,i)=>(
        <div key={i} style={{background:'#fff',borderRadius:20,border:'1px solid #f1f5f9',padding:20,animation:'pulse 1.5s infinite'}}>
          <div style={{height:14,width:'40%',background:'#f1f5f9',borderRadius:8,marginBottom:8}}/>
          <div style={{height:10,width:'60%',background:'#f1f5f9',borderRadius:8}}/>
        </div>
      ))}
    </div>
  );

  if (tickets.length === 0) return (
    <div style={{textAlign:'center',padding:'64px 20px',background:'#fafafa',borderRadius:24,border:'2px dashed #e2e8f0'}}>
      <div style={{fontSize:48,marginBottom:12}}>🎫</div>
      <p style={{fontWeight:800,fontSize:13,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'0.08em'}}>No tickets raised yet</p>
      <p style={{fontSize:12,color:'#cbd5e1',marginTop:4}}>Use "Raise New Ticket" to get help from Admin or HR</p>
    </div>
  );

  return (
    <div style={{display:'flex',flexDirection:'column',gap:12}}>
      {tickets.map(ticket => {
        const tid = ticket._id;
        const isExpanded = expandedId === tid;
        const thread = ticket.thread || [];
        const catIcon = CAT_ICON[ticket.category] || '📌';
        // Find who replied (Admin/HR)
        const responder = thread.find(m => m.senderModel === 'Admin' || m.senderModel === 'Hr');
        const assignedLabel = ticket.assignedTo === 'admin' ? '👤 Admin' : ticket.assignedTo === 'hr' ? '🧑‍💼 HR' : '';

        return (
          <div key={tid} style={{
            background:'#fff',borderRadius:20,
            border:`1px solid ${isExpanded?'#0f172a':'#f1f5f9'}`,
            boxShadow:isExpanded?'0 8px 30px rgba(15,23,42,0.1)':'0 1px 3px rgba(0,0,0,0.04)',
            transition:'all 0.2s',overflow:'hidden'
          }}>
            {/* Header */}
            <button type="button" onClick={()=>setExpandedId(isExpanded?null:tid)} style={{width:'100%',background:'none',border:'none',cursor:'pointer',padding:'20px 24px',textAlign:'left'}}>
              <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:12}}>
                <div style={{display:'flex',alignItems:'center',gap:14,minWidth:0}}>
                  <div style={{width:44,height:44,borderRadius:14,background:'#f8fafc',border:'1px solid #f1f5f9',display:'flex',alignItems:'center',justifyContent:'center',fontSize:20,flexShrink:0}}>
                    {catIcon}
                  </div>
                  <div style={{minWidth:0}}>
                    <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4,flexWrap:'wrap'}}>
                      <span style={{fontFamily:'monospace',fontSize:10,color:'#94a3b8',fontWeight:700}}>#{typeof tid==='string'?tid.slice(-6).toUpperCase():tid}</span>
                      <PriorityBadge priority={ticket.priority} />
                      <StatusBadge status={ticket.status} />
                      {assignedLabel && <span style={{fontSize:9,fontWeight:700,background:'#f1f5f9',color:'#64748b',padding:'2px 8px',borderRadius:20,border:'1px solid #e2e8f0'}}>{assignedLabel}</span>}
                    </div>
                    <p style={{margin:'0 0 3px',fontSize:15,fontWeight:900,color:'#0f172a',lineHeight:1.3,letterSpacing:'-0.01em'}}>{ticket.subject}</p>
                    <p style={{margin:0,fontSize:11,color:'#94a3b8',fontWeight:600}}>{ticket.category} · {timeAgo(ticket.createdAt)}</p>
                    {/* Show who responded */}
                    {responder && (
                      <div style={{marginTop:5,display:'flex',alignItems:'center',gap:6}}>
                        <span style={{fontSize:9,color:'#94a3b8',fontWeight:600}}>Helped by:</span>
                        <ResolverBadge senderModel={responder.senderModel} senderName={responder.senderName} />
                      </div>
                    )}
                  </div>
                </div>
                <span style={{color:'#cbd5e1',fontSize:11,flexShrink:0,paddingTop:4}}>{isExpanded?'▲':'▼'}</span>
              </div>
            </button>

            {/* Expanded Body */}
            {isExpanded && (
              <div style={{borderTop:'1px solid #f8fafc',background:'#fafafa',padding:'20px 24px',display:'flex',flexDirection:'column',gap:16}}>
                {/* Description */}
                <div style={{background:'#fff',borderRadius:14,padding:'14px 16px',border:'1px solid #f1f5f9'}}>
                  <p style={{margin:'0 0 6px',fontSize:9,fontWeight:800,color:'#f97316',textTransform:'uppercase',letterSpacing:'0.1em'}}>Your Issue</p>
                  <p style={{margin:0,fontSize:13,color:'#374151',lineHeight:1.7,whiteSpace:'pre-wrap'}}>{ticket.description}</p>
                </div>

                {/* Thread — skip first message (description) */}
                {thread.length > 1 && (
                  <div>
                    <p style={{margin:'0 0 10px',fontSize:9,fontWeight:800,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'0.1em'}}>Conversation</p>
                    <div style={{display:'flex',flexDirection:'column',gap:10,maxHeight:300,overflowY:'auto'}}>
                      {thread.slice(1).map((msg,i) => {
                        const isMe = msg.senderModel === 'Employee';
                        return (
                          <div key={i} style={{display:'flex',gap:8,justifyContent:isMe?'flex-end':'flex-start'}}>
                            {!isMe && (
                              <div style={{width:30,height:30,borderRadius:10,background:msg.senderModel==='Admin'?'#1e293b':'#15803d',display:'flex',alignItems:'center',justifyContent:'center',fontSize:9,fontWeight:800,color:'#fff',flexShrink:0}}>
                                {msg.senderModel==='Admin'?'AD':'HR'}
                              </div>
                            )}
                            <div style={{maxWidth:'78%'}}>
                              {!isMe && msg.senderName && (
                                <p style={{margin:'0 0 3px',fontSize:9,fontWeight:700,color:msg.senderModel==='Admin'?'#1d4ed8':'#15803d'}}>
                                  {msg.senderModel==='Admin'?'👤 Admin':'🧑‍💼 HR'} · <strong>{msg.senderName}</strong>
                                </p>
                              )}
                              <div style={{borderRadius:isMe?'14px 4px 14px 14px':'4px 14px 14px 14px',padding:'10px 14px',background:isMe?'#0f172a':'#fff',color:isMe?'#fff':'#374151',fontSize:13,lineHeight:1.5,border:isMe?'none':'1px solid #f1f5f9',boxShadow:isMe?'0 4px 12px rgba(15,23,42,0.2)':'0 1px 3px rgba(0,0,0,0.04)'}}>
                                <p style={{margin:0}}>{msg.message}</p>
                                <p style={{margin:'4px 0 0',fontSize:9,fontWeight:700,opacity:0.5,textTransform:'uppercase'}}>{timeAgo(msg.timestamp)}</p>
                              </div>
                            </div>
                            {isMe && (
                              <div style={{width:30,height:30,borderRadius:10,background:'linear-gradient(135deg,#f97316,#ea580c)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:9,fontWeight:800,color:'#fff',flexShrink:0}}>ME</div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Follow-up reply */}
                {ticket.status !== 'Closed' && ticket.status !== 'Resolved' && (
                  <div style={{display:'flex',gap:8,borderTop:'1px solid #f1f5f9',paddingTop:14}}>
                    <textarea
                      rows={2}
                      value={replyText[tid]||''}
                      onChange={e=>setReplyText(p=>({...p,[tid]:e.target.value}))}
                      placeholder="Add a follow-up message..."
                      disabled={sending[tid]}
                      style={{flex:1,padding:'10px 14px',borderRadius:12,border:'1.5px solid #e2e8f0',background:'#fff',fontSize:13,fontWeight:500,color:'#0f172a',outline:'none',resize:'none',fontFamily:'inherit',transition:'border 0.15s'}}
                      onFocus={e=>e.target.style.borderColor='#f97316'}
                      onBlur={e=>e.target.style.borderColor='#e2e8f0'}
                    />
                    <button
                      type="button"
                      disabled={sending[tid]||!(replyText[tid]||'').trim()}
                      onClick={()=>handleReply(tid)}
                      style={{alignSelf:'flex-end',padding:'10px 16px',borderRadius:10,border:'none',background:'#0f172a',color:'#fff',fontSize:11,fontWeight:700,cursor:'pointer',whiteSpace:'nowrap',opacity:!(replyText[tid]||'').trim()?0.35:1,transition:'all 0.15s'}}
                    >
                      {sending[tid]?'...':'Send ✉'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// TAB 2 — RAISE NEW TICKET  (with Admin / HR selector)
// ══════════════════════════════════════════════════════════════════════════════
function NewTicketTab({ onSuccess }) {
  const [form, setForm] = useState({
    subject: '', category: 'IT Support', priority: 'Medium', description: '',
    assignedTo: '' // 'admin' or 'hr' — mandatory
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.description.trim()) return toast.warn('Subject and description required.');
    if (!form.assignedTo) return toast.warn('Please select who you want to ask: Admin or HR.');
    setSubmitting(true);
    const token = localStorage.getItem('authToken');
    try {
      const res = await fetch('/api/helpdesk/tickets', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: form.subject.trim(),
          category: form.category,
          priority: form.priority,
          description: form.description.trim(),
          ticketType: 'internal',
          assignedTo: form.assignedTo
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to raise ticket.');
      toast.success(`🎉 Ticket sent to ${form.assignedTo === 'admin' ? 'Admin' : 'HR'} successfully!`);
      setForm({ subject:'', category:'IT Support', priority:'Medium', description:'', assignedTo:'' });
      onSuccess();
    } catch (err) { toast.error(err.message); }
    finally { setSubmitting(false); }
  };

  const inputSt = {
    width:'100%',padding:'11px 14px',borderRadius:12,border:'1.5px solid #e2e8f0',
    background:'#fafafa',fontSize:13,fontWeight:500,color:'#0f172a',outline:'none',
    boxSizing:'border-box',fontFamily:'inherit',transition:'border 0.15s,background 0.15s'
  };

  return (
    <div style={{maxWidth:640,margin:'0 auto'}}>
      <div style={{background:'#fff',borderRadius:24,border:'1px solid #f1f5f9',boxShadow:'0 4px 24px rgba(0,0,0,0.06)',overflow:'hidden'}}>
        {/* Form Header */}
        <div style={{padding:'20px 28px',background:'linear-gradient(135deg,#0f172a,#1e293b)',display:'flex',alignItems:'center',gap:14}}>
          <span style={{fontSize:24,padding:'8px',background:'rgba(255,255,255,0.1)',borderRadius:12}}>🎫</span>
          <div>
            <h2 style={{margin:0,fontSize:16,fontWeight:900,color:'#fff',letterSpacing:'-0.01em'}}>Raise a Support Ticket</h2>
            <p style={{margin:'3px 0 0',fontSize:11,color:'rgba(255,255,255,0.5)',fontWeight:500}}>Choose Admin or HR and describe your issue</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{padding:28,display:'flex',flexDirection:'column',gap:20}}>

          {/* ── WHO TO ASK ── most prominent field ── */}
          <div>
            <label style={{display:'block',fontSize:10,fontWeight:800,color:'#64748b',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:10}}>
              Who do you want help from? *
            </label>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              {[
                { value:'admin', label:'Admin', icon:'👤', desc:'Company policies, admin approvals, system access', color:'#1e293b', accent:'#3b82f6' },
                { value:'hr',    label:'HR',    icon:'🧑‍💼', desc:'Leave, payroll, documents, HR queries',             color:'#15803d', accent:'#22c55e' },
              ].map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={()=>setForm(p=>({...p,assignedTo:opt.value}))}
                  style={{
                    padding:'16px 14px',borderRadius:16,cursor:'pointer',textAlign:'left',
                    border:`2px solid ${form.assignedTo===opt.value?opt.color:'#e2e8f0'}`,
                    background:form.assignedTo===opt.value?`${opt.color}08`:'#fafafa',
                    boxShadow:form.assignedTo===opt.value?`0 4px 16px ${opt.color}20`:'none',
                    transition:'all 0.2s'
                  }}
                >
                  <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}>
                    <span style={{fontSize:22}}>{opt.icon}</span>
                    <span style={{fontSize:14,fontWeight:900,color:form.assignedTo===opt.value?opt.color:'#374151'}}>{opt.label}</span>
                    {form.assignedTo===opt.value && (
                      <span style={{marginLeft:'auto',width:18,height:18,borderRadius:'50%',background:opt.color,display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,color:'#fff',fontWeight:900}}>✓</span>
                    )}
                  </div>
                  <p style={{margin:0,fontSize:10,color:'#94a3b8',lineHeight:1.5,fontWeight:500}}>{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Subject */}
          <div>
            <label style={{display:'block',fontSize:10,fontWeight:800,color:'#64748b',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:7}}>Subject *</label>
            <input
              type="text" required value={form.subject}
              onChange={e=>setForm(p=>({...p,subject:e.target.value}))}
              placeholder="Brief summary of your issue..."
              style={inputSt} disabled={submitting}
              onFocus={e=>{e.target.style.borderColor='#f97316';e.target.style.background='#fff';}}
              onBlur={e=>{e.target.style.borderColor='#e2e8f0';e.target.style.background='#fafafa';}}
            />
          </div>

          {/* Category + Priority */}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
            <div>
              <label style={{display:'block',fontSize:10,fontWeight:800,color:'#64748b',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:7}}>Category</label>
              <select value={form.category} onChange={e=>setForm(p=>({...p,category:e.target.value}))} style={inputSt} disabled={submitting}
                onFocus={e=>{e.target.style.borderColor='#f97316';e.target.style.background='#fff';}}
                onBlur={e=>{e.target.style.borderColor='#e2e8f0';e.target.style.background='#fafafa';}}>
                {['IT Support','HR Query','Admin Request','Payroll Issue','Other'].map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label style={{display:'block',fontSize:10,fontWeight:800,color:'#64748b',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:7}}>Priority</label>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6}}>
                {['Low','Medium','High','Urgent'].map(p=>{
                  const c = PRIO_CFG[p];
                  const sel = form.priority===p;
                  return (
                    <button key={p} type="button" onClick={()=>setForm(f=>({...f,priority:p}))} style={{
                      padding:'8px',borderRadius:10,border:`2px solid ${sel?c.color:'#e2e8f0'}`,
                      background:sel?c.bg:'#fafafa',color:sel?c.color:'#94a3b8',
                      fontSize:10,fontWeight:800,cursor:'pointer',transition:'all 0.15s'
                    }}>{p}</button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label style={{display:'block',fontSize:10,fontWeight:800,color:'#64748b',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:7}}>Describe your issue *</label>
            <textarea required rows={5} value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))}
              placeholder="Provide a detailed description of your problem or request..."
              style={{...inputSt,resize:'vertical'}} disabled={submitting}
              onFocus={e=>{e.target.style.borderColor='#f97316';e.target.style.background='#fff';}}
              onBlur={e=>{e.target.style.borderColor='#e2e8f0';e.target.style.background='#fafafa';}}
            />
            <p style={{textAlign:'right',fontSize:10,color:'#cbd5e1',margin:'4px 0 0',fontWeight:600}}>{form.description.length} characters</p>
          </div>

          {/* Urgency Banner */}
          {(form.priority==='High'||form.priority==='Urgent') && (
            <div style={{padding:'12px 16px',borderRadius:12,background:'#0f172a',border:'none',display:'flex',alignItems:'center',gap:10}}>
              <span style={{fontSize:16}}>⚡</span>
              <p style={{margin:0,fontSize:11,fontWeight:700,color:'rgba(255,255,255,0.9)'}}>
                <strong style={{color:'#f97316'}}>{form.priority} priority</strong> — your ticket will be escalated for faster response.
              </p>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting||!form.subject.trim()||!form.description.trim()||!form.assignedTo}
            style={{
              padding:'13px',borderRadius:12,border:'none',cursor:'pointer',
              background:form.assignedTo?'linear-gradient(135deg,#f97316,#ea580c)':'#f1f5f9',
              color:form.assignedTo?'#fff':'#94a3b8',
              fontSize:12,fontWeight:900,textTransform:'uppercase',letterSpacing:'0.08em',
              boxShadow:form.assignedTo?'0 4px 16px rgba(249,115,22,0.35)':'none',
              transition:'all 0.2s',
              opacity:submitting||!form.subject.trim()||!form.description.trim()||!form.assignedTo?0.6:1
            }}
          >
            {submitting
              ? '⏳ Sending...'
              : form.assignedTo
                ? `🚀 Send to ${form.assignedTo==='admin'?'Admin':'HR'}`
                : '🚀 Dispatch Ticket'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ══════════════════════════════════════════════════════════════════════════════
export default function EmployeeHelpdeskPage() {
  const [activeTab, setActiveTab] = useState('my-tickets');
  const [refresh, setRefresh] = useState(0);

  const handleCreated = () => {
    setActiveTab('my-tickets');
    setRefresh(r => r + 1);
  };

  return (
    <div style={{minHeight:'100vh',display:'flex',background:'#fff',fontFamily:'Inter,sans-serif'}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        * { box-sizing:border-box; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-thumb{background:#e2e8f0;border-radius:99px}
      `}</style>
      <ToastContainer position="top-right" autoClose={4000} theme="light" />
      <EmployeeSidebar activeModule="helpdesk" />

      <main style={{flex:1,marginLeft:256,padding:'28px 36px',overflowY:'auto'}}>

        {/* Header */}
        <div style={{marginBottom:28,paddingBottom:20,borderBottom:'1px solid #f1f5f9',display:'flex',justifyContent:'space-between',alignItems:'flex-end'}}>
          <div>
            <h1 style={{margin:'0 0 4px',fontSize:26,fontWeight:900,color:'#0f172a',letterSpacing:'-0.03em'}}>Support Helpdesk</h1>
            <p style={{margin:0,fontSize:12,color:'#94a3b8',fontWeight:500}}>Get help from your Admin or HR team — privately and directly.</p>
          </div>
          {activeTab === 'my-tickets' && (
            <button onClick={()=>setActiveTab('new-ticket')} style={{
              display:'flex',alignItems:'center',gap:8,padding:'10px 20px',
              borderRadius:12,border:'none',background:'#0f172a',color:'#fff',
              fontSize:11,fontWeight:800,textTransform:'uppercase',letterSpacing:'0.06em',
              cursor:'pointer',boxShadow:'0 4px 12px rgba(15,23,42,0.2)',transition:'all 0.15s'
            }}>
              ✍ New Ticket
            </button>
          )}
        </div>

        {/* Tabs */}
        <div style={{display:'flex',gap:6,marginBottom:24,background:'#f8fafc',padding:5,borderRadius:14,width:'fit-content',border:'1px solid #f1f5f9'}}>
          {[{id:'my-tickets',label:'My Tickets',icon:'🎫'},{id:'new-ticket',label:'Raise New Ticket',icon:'✍️'}].map(tab=>(
            <button key={tab.id} onClick={()=>setActiveTab(tab.id)} style={{
              display:'flex',alignItems:'center',gap:6,padding:'8px 18px',
              borderRadius:10,border:'none',cursor:'pointer',fontSize:11,fontWeight:800,
              textTransform:'uppercase',letterSpacing:'0.06em',transition:'all 0.2s',
              background:activeTab===tab.id?'#fff':'transparent',
              color:activeTab===tab.id?'#0f172a':'#94a3b8',
              boxShadow:activeTab===tab.id?'0 1px 4px rgba(0,0,0,0.08)':'none',
              border:activeTab===tab.id?'1px solid #f1f5f9':'1px solid transparent'
            }}>
              <span>{tab.icon}</span>{tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        {activeTab==='my-tickets' && <MyTicketsTab refresh={refresh} />}
        {activeTab==='new-ticket' && <NewTicketTab onSuccess={handleCreated} />}
      </main>
    </div>
  );
}