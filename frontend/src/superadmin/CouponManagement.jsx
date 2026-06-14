import { useState, useEffect, Fragment } from 'react';
import api from '../api/axiosConfig';

// ── SVG helper ────────────────────────────────────────────────────────────────
const Svg = ({ d, size = 16, stroke = 'currentColor' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
    </svg>
);

const ICONS = {
    tag:    'M7 7h.01M7 3H5a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2zM21 3h-2a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2zM7 13H5a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2z',
    bolt:   'M13 10V3L4 14h7v7l9-11h-7z',
    plus:   'M12 4v16m8-8H4',
    trash:  ['M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16'],
    copy:   ['M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z'],
    check:  'M5 13l4 4L19 7',
    users:  ['M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z'],
    chevron:'M19 9l-7 7-7-7',
};

// ── helpers ───────────────────────────────────────────────────────────────────
function genCode() {
    const adj = ['LAUNCH','BOOST','FLASH','SUPER','MEGA','TURBO','POWER','ELITE'];
    const num = Math.floor(10+Math.random()*90);
    return `${adj[Math.floor(Math.random()*adj.length)]}${num}`;
}
function fmt(iso) { return iso ? new Date(iso).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}) : 'Never'; }
function isExpired(d) { return d && new Date(d) < new Date(); }

// ─────────────────────────────────────────────────────────────────────────────
export default function CouponManagement() {
    const [coupons, setCoupons]     = useState([]);
    const [loading, setLoading]     = useState(false);
    const [copiedId, setCopiedId]   = useState(null);
    const [expandedId, setExpandedId] = useState(null);
    const [form, setForm]           = useState({
        code:'', discountType:'percentage', discountValue:'', expiryDate:'', maxUses:''
    });

    // Fetch real coupons from backend
    useEffect(() => {
        (async () => {
            setLoading(true);
            try {
                const res = await api.get('/superadmin/coupons');
                if (res.status === 200 && Array.isArray(res.data)) {
                    setCoupons(res.data);
                }
            } catch (err) {
                console.error('Error fetching coupons:', err);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const autoGenerate = () => setForm(f=>({...f, code: genCode()}));

    const copyCode = (code, id) => {
        navigator.clipboard.writeText(code).catch(()=>{});
        setCopiedId(id);
        setTimeout(()=>setCopiedId(null), 2000);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.code.trim() || !form.discountValue) return;
        setLoading(true);
        try {
            const res = await api.post('/superadmin/coupons', form);
            if (res.data && res.data.coupon) {
                setCoupons(prev => [res.data.coupon, ...prev]);
                setForm({ code:'', discountType:'percentage', discountValue:'', expiryDate:'', maxUses:'' });
            }
        } catch (err) {
            console.error('Failed to create coupon:', err);
            alert(err.response?.data?.message || 'Failed to create coupon.');
        } finally {
            setLoading(false);
        }
    };

    const toggleStatus = async (id) => {
        const c = coupons.find(c => c._id === id);
        if (!c) return;
        const newStatus = c.status === 'active' ? 'inactive' : 'active';
        try {
            const res = await api.put(`/superadmin/coupons/${id}/status`, { status: newStatus });
            if (res.status === 200) {
                setCoupons(prev => prev.map(item => item._id === id ? { ...item, status: newStatus } : item));
            }
        } catch (err) {
            console.error('Failed to toggle coupon status:', err);
            alert('Failed to update coupon status.');
        }
    };

    const deleteCoupon = async (id) => {
        if (!window.confirm('Delete this coupon permanently?')) return;
        try {
            const res = await api.delete(`/superadmin/coupons/${id}`);
            if (res.status === 200) {
                setCoupons(prev => prev.filter(c => c._id !== id));
            }
        } catch (err) {
            console.error('Failed to delete coupon:', err);
            alert('Failed to delete coupon.');
        }
    };

    const usagePercent = (c) => {
        const used = Math.max(c.usedCount || 0, c.usedBy?.length || 0);
        return c.maxUses ? Math.min(100, Math.round(used / c.maxUses * 100)) : 0;
    };

    const inputBase = {
        width:'100%',padding:'10px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',
        background:'#f9fafb',fontSize:12.5,fontWeight:500,color:'#111827',outline:'none',
        boxSizing:'border-box',fontFamily:'inherit',transition:'border 0.15s, box-shadow 0.15s',
    };

    return (
        <>
        <style>{`
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
            .cm-root * { font-family:'Inter',sans-serif; box-sizing:border-box; }
            @keyframes cm-fade { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:none} }
            .cm-fade { animation: cm-fade 0.25s ease; }
            .cm-input:focus { border-color:#6366f1 !important; box-shadow:0 0 0 3px rgba(99,102,241,0.12) !important; }
            .cm-row:hover { background:#f9fafb !important; }
            .cm-copy-btn:hover { background:#e0e7ff !important; }
            .cm-del-btn:hover { background:#fee2e2 !important; }
        `}</style>

        <div className="cm-root cm-fade" style={{padding:'0 0 40px'}}>

            {/* ── PAGE TITLE ── */}
            <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:24}}>
                <div style={{background:'linear-gradient(135deg,#6366f1,#4f46e5)',borderRadius:12,padding:10,display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 4px 12px rgba(99,102,241,0.35)'}}>
                    <Svg d={ICONS.tag} size={20} stroke="#fff"/>
                </div>
                <div>
                    <h1 style={{margin:0,fontSize:20,fontWeight:800,color:'#111827',letterSpacing:'-0.02em'}}>Coupon Manager</h1>
                    <p style={{margin:0,fontSize:12,color:'#64748b',marginTop:2}}>Create discount codes and track which companies have used them</p>
                </div>
                <div style={{marginLeft:'auto',display:'flex',gap:12}}>
                    {[
                        { label:'Total', val:coupons.length, color:'#6366f1' },
                        { label:'Active', val:coupons.filter(c=>c.status==='active').length, color:'#16a34a' },
                        { label:'Uses', val:coupons.reduce((a,c)=>a+Math.max(c.usedCount||0,c.usedBy?.length||0),0), color:'#0891b2' },
                    ].map(s=>(
                        <div key={s.label} style={{background:'#fff',border:'1px solid #e5e7eb',borderRadius:12,padding:'10px 18px',textAlign:'center',boxShadow:'0 1px 3px rgba(0,0,0,0.05)'}}>
                            <div style={{fontSize:20,fontWeight:900,color:s.color,letterSpacing:'-0.03em'}}>{s.val}</div>
                            <div style={{fontSize:10,fontWeight:700,color:'#9ca3af',textTransform:'uppercase',letterSpacing:'0.08em'}}>{s.label}</div>
                        </div>
                    ))}
                </div>
            </div>

            {/* ── CREATE FORM ── */}
            <div style={{background:'#fff',borderRadius:20,border:'1px solid #e5e7eb',boxShadow:'0 2px 12px rgba(0,0,0,0.05)',overflow:'hidden',marginBottom:24}}>
                <div style={{padding:'16px 24px',borderBottom:'1px solid #f3f4f6',display:'flex',alignItems:'center',gap:8}}>
                    <div style={{width:6,height:6,borderRadius:'50%',background:'#6366f1'}}/>
                    <h3 style={{margin:0,fontSize:12,fontWeight:700,color:'#374151',textTransform:'uppercase',letterSpacing:'0.08em'}}>Create New Coupon</h3>
                </div>
                <form onSubmit={handleSubmit} style={{padding:'20px 24px'}}>
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr 1fr 1fr',gap:14,marginBottom:18,alignItems:'end'}}>

                        {/* Code + Auto-generate */}
                        <div>
                            <label style={{display:'block',fontSize:10,fontWeight:700,color:'#64748b',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:6}}>Coupon Code *</label>
                            <div style={{display:'flex',gap:6}}>
                                <input className="cm-input" type="text" required value={form.code}
                                    onChange={e=>setForm({...form,code:e.target.value.toUpperCase().replace(/\s/g,'')})}
                                    placeholder="e.g. FLAT1000" style={{...inputBase,flex:1}}/>
                                <button type="button" onClick={autoGenerate} title="Auto-Generate Code" style={{
                                    flexShrink:0,width:38,height:38,borderRadius:9,border:'none',cursor:'pointer',
                                    background:'linear-gradient(135deg,#6366f1,#4f46e5)',color:'#fff',display:'flex',
                                    alignItems:'center',justifyContent:'center',boxShadow:'0 2px 8px rgba(99,102,241,0.35)',
                                    transition:'transform 0.15s',
                                }}
                                onMouseEnter={e=>e.currentTarget.style.transform='scale(1.08)'}
                                onMouseLeave={e=>e.currentTarget.style.transform='scale(1)'}>
                                    <Svg d={ICONS.bolt} size={15} stroke="#fff"/>
                                </button>
                            </div>
                        </div>

                        {/* Discount type */}
                        <div>
                            <label style={{display:'block',fontSize:10,fontWeight:700,color:'#64748b',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:6}}>Discount Type</label>
                            <select className="cm-input" value={form.discountType} onChange={e=>setForm({...form,discountType:e.target.value})} style={inputBase}>
                                <option value="percentage">Percentage (%)</option>
                                <option value="flat">Flat Amount (₹)</option>
                            </select>
                        </div>

                        {/* Discount value */}
                        <div>
                            <label style={{display:'block',fontSize:10,fontWeight:700,color:'#64748b',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:6}}>
                                {form.discountType==='percentage' ? 'Discount (%)' : 'Discount (₹)'} *
                            </label>
                            <input className="cm-input" type="number" required min="1" value={form.discountValue}
                                onChange={e=>setForm({...form,discountValue:e.target.value})}
                                style={inputBase} placeholder={form.discountType==='percentage'?'e.g. 20':'e.g. 2000'}/>
                        </div>

                        {/* Expiry */}
                        <div>
                            <label style={{display:'block',fontSize:10,fontWeight:700,color:'#64748b',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:6}}>Expiry Date</label>
                            <input className="cm-input" type="date" value={form.expiryDate}
                                onChange={e=>setForm({...form,expiryDate:e.target.value})} style={inputBase}/>
                        </div>

                        {/* Max Usage */}
                        <div>
                            <label style={{display:'block',fontSize:10,fontWeight:700,color:'#64748b',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:6}}>Max Usage Limit</label>
                            <input className="cm-input" type="number" min="1" value={form.maxUses}
                                onChange={e=>setForm({...form,maxUses:e.target.value})}
                                style={inputBase} placeholder="Unlimited"/>
                        </div>
                    </div>

                    <div style={{display:'flex',justifyContent:'flex-end',alignItems:'center',gap:10}}>
                        {form.code && (
                            <span style={{fontSize:11,color:'#6b7280',fontWeight:500}}>
                                Preview: <span style={{fontFamily:'monospace',fontWeight:800,color:'#4f46e5',background:'#eef2ff',padding:'2px 8px',borderRadius:5}}>{form.code}</span>
                                {form.discountValue&&<> — <strong>{form.discountType==='percentage'?`${form.discountValue}% OFF`:`₹${form.discountValue} OFF`}</strong></>}
                            </span>
                        )}
                        <button type="submit" style={{
                            display:'flex',alignItems:'center',gap:8,background:'linear-gradient(135deg,#4f46e5,#6366f1)',color:'#fff',
                            border:'none',borderRadius:10,padding:'11px 24px',fontSize:12,fontWeight:700,cursor:'pointer',
                            boxShadow:'0 4px 12px rgba(99,102,241,0.35)',transition:'transform 0.15s, box-shadow 0.15s'
                        }}
                        onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-1px)';e.currentTarget.style.boxShadow='0 6px 18px rgba(99,102,241,0.45)';}}
                        onMouseLeave={e=>{e.currentTarget.style.transform='none';e.currentTarget.style.boxShadow='0 4px 12px rgba(99,102,241,0.35)';}}>
                            <Svg d={ICONS.plus} size={14} stroke="#fff"/> Generate Coupon
                        </button>
                    </div>
                </form>
            </div>

            {/* ── COUPONS TRACKING TABLE ── */}
            <div style={{background:'#fff',borderRadius:20,border:'1px solid #e5e7eb',boxShadow:'0 2px 12px rgba(0,0,0,0.05)',overflow:'hidden'}}>
                <div style={{padding:'16px 24px',borderBottom:'1px solid #f3f4f6',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                    <div style={{display:'flex',alignItems:'center',gap:8}}>
                        <div style={{width:6,height:6,borderRadius:'50%',background:'#22c55e'}}/>
                        <h3 style={{margin:0,fontSize:12,fontWeight:700,color:'#374151',textTransform:'uppercase',letterSpacing:'0.08em'}}>Coupon Usage Tracker</h3>
                    </div>
                    <span style={{fontSize:11,color:'#94a3b8',fontWeight:600}}>{coupons.length} coupons · click a row to see used-by companies</span>
                </div>

                <div style={{overflowX:'auto'}}>
                    <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
                        <thead>
                            <tr style={{background:'#f9fafb',borderBottom:'1px solid #f3f4f6'}}>
                                {['Code','Discount','Usage / Limit','Expiry','Status','Actions'].map(h=>(
                                    <th key={h} style={{padding:'11px 18px',textAlign:'left',fontSize:10,fontWeight:700,color:'#9ca3af',textTransform:'uppercase',letterSpacing:'0.08em',whiteSpace:'nowrap'}}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {coupons.length===0 && (
                                <tr><td colSpan={6} style={{padding:56,textAlign:'center',color:'#9ca3af',fontWeight:500,fontSize:13}}>
                                    <div style={{fontSize:32,marginBottom:10}}>🎟️</div>No coupons created yet.
                                </td></tr>
                            )}
                            {coupons.map(coupon=>{
                                const pct = usagePercent(coupon);
                                const expired = isExpired(coupon.expiryDate);
                                const expanded = expandedId === coupon._id;
                                const used = Math.max(coupon.usedCount || 0, coupon.usedBy?.length || 0);
                                return (
                                    <Fragment key={coupon._id}>
                                    <tr className="cm-row"
                                        style={{borderBottom: expanded ? 'none' : '1px solid #f3f4f6',transition:'background 0.15s',cursor:'pointer'}}
                                        onClick={()=>setExpandedId(expanded ? null : coupon._id)}>

                                        {/* Code */}
                                        <td style={{padding:'14px 18px'}}>
                                            <div style={{display:'flex',alignItems:'center',gap:8}}>
                                                <span style={{fontFamily:'monospace',fontWeight:800,fontSize:13,color:'#4f46e5',background:'#eef2ff',padding:'4px 10px',borderRadius:7,letterSpacing:'0.04em'}}>{coupon.code}</span>
                                                <button className="cm-copy-btn" type="button" onClick={e=>{e.stopPropagation();copyCode(coupon.code,coupon._id);}} style={{width:26,height:26,borderRadius:6,border:'none',cursor:'pointer',background:'#f3f4f6',color:'#6b7280',display:'flex',alignItems:'center',justifyContent:'center',transition:'background 0.15s'}} title="Copy code">
                                                    <Svg d={copiedId===coupon._id ? ICONS.check : ICONS.copy} size={12} stroke={copiedId===coupon._id?'#16a34a':'#6b7280'}/>
                                                </button>
                                            </div>
                                        </td>

                                        {/* Discount */}
                                        <td style={{padding:'14px 18px'}}>
                                            <span style={{fontWeight:800,fontSize:15,color:'#111827'}}>
                                                {coupon.discountType==='percentage' ? `${coupon.discountValue}%` : `₹${Number(coupon.discountValue).toLocaleString()}`}
                                            </span>
                                            <span style={{display:'block',fontSize:10,color:'#9ca3af',fontWeight:500,marginTop:1}}>{coupon.discountType==='percentage'?'Percentage off':'Flat discount'}</span>
                                        </td>

                                        {/* Usage / Limit */}
                                        <td style={{padding:'14px 18px',minWidth:130}}>
                                            <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:5}}>
                                                <Svg d={ICONS.users} size={12} stroke="#94a3b8"/>
                                                <span style={{fontWeight:700,color:'#374151'}}>{used}</span>
                                                {coupon.maxUses && <span style={{color:'#9ca3af',fontWeight:500}}>/ {coupon.maxUses}</span>}
                                                {!coupon.maxUses && <span style={{fontSize:10,color:'#9ca3af',fontStyle:'italic'}}>unlimited</span>}
                                            </div>
                                            {coupon.maxUses && (
                                                <div style={{height:4,borderRadius:99,background:'#f1f5f9',overflow:'hidden'}}>
                                                    <div style={{height:'100%',borderRadius:99,width:`${pct}%`,background: pct>=90?'#ef4444':pct>=60?'#f59e0b':'#22c55e',transition:'width 0.3s'}}/>
                                                </div>
                                            )}
                                        </td>

                                        {/* Expiry */}
                                        <td style={{padding:'14px 18px'}}>
                                            <span style={{fontWeight:600,fontSize:12,color: expired?'#ef4444':'#374151'}}>{fmt(coupon.expiryDate)}</span>
                                            {expired && <span style={{display:'block',fontSize:10,color:'#ef4444',fontWeight:700,marginTop:1}}>EXPIRED</span>}
                                        </td>

                                        {/* Status */}
                                        <td style={{padding:'14px 18px'}}>
                                            <button type="button" onClick={e=>{e.stopPropagation();toggleStatus(coupon._id);}} style={{
                                                padding:'4px 12px',borderRadius:20,fontSize:10,fontWeight:700,textTransform:'uppercase',
                                                letterSpacing:'0.06em',border:'none',cursor:'pointer',transition:'all 0.15s',
                                                background: coupon.status==='active' ? '#dcfce7' : '#f1f5f9',
                                                color: coupon.status==='active' ? '#16a34a' : '#64748b',
                                            }}>
                                                {coupon.status}
                                            </button>
                                        </td>

                                        {/* Actions */}
                                        <td style={{padding:'14px 18px'}}>
                                            <div style={{display:'flex',gap:6,alignItems:'center'}}>
                                                <button type="button" onClick={e=>{e.stopPropagation();setExpandedId(expanded?null:coupon._id);}} style={{
                                                    display:'flex',alignItems:'center',gap:5,padding:'5px 10px',borderRadius:7,fontSize:11,fontWeight:600,
                                                    background:'#eef2ff',color:'#4f46e5',border:'none',cursor:'pointer',transition:'background 0.15s'
                                                }}
                                                onMouseEnter={e=>e.currentTarget.style.background='#e0e7ff'}
                                                onMouseLeave={e=>e.currentTarget.style.background='#eef2ff'}>
                                                    <Svg d={ICONS.users} size={12} stroke="#4f46e5"/>
                                                    {used} {used===1?'company':'companies'}
                                                    <span style={{transition:'transform 0.2s',transform:expanded?'rotate(180deg)':'rotate(0deg)',display:'inline-block'}}><Svg d={ICONS.chevron} size={10} stroke="#4f46e5"/></span>
                                                </button>
                                                <button className="cm-del-btn" type="button" onClick={e=>{e.stopPropagation();deleteCoupon(coupon._id);}} style={{
                                                    display:'flex',alignItems:'center',gap:4,padding:'5px 10px',borderRadius:7,fontSize:11,fontWeight:600,
                                                    background:'#fef2f2',color:'#ef4444',border:'none',cursor:'pointer',transition:'background 0.15s'
                                                }}>
                                                    <Svg d={ICONS.trash} size={12} stroke="#ef4444"/> Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>

                                    {/* ── EXPANDED: Companies who used this coupon ── */}
                                    {expanded && (
                                        <tr key={`${coupon._id}-expanded`}>
                                            <td colSpan={6} style={{padding:'0 18px 16px',background:'#fafbfc',borderBottom:'1px solid #f3f4f6'}}>
                                                <div style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:'14px 18px',marginTop:2}}>
                                                    <div style={{fontSize:10,fontWeight:700,color:'#64748b',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:10}}>
                                                        Companies that redeemed <span style={{fontFamily:'monospace',color:'#4f46e5',background:'#eef2ff',padding:'1px 6px',borderRadius:4}}>{coupon.code}</span>
                                                    </div>
                                                    {(coupon.usedBy?.length||0) === 0 ? (
                                                        <div style={{textAlign:'center',padding:'20px 0',color:'#9ca3af',fontSize:12,fontWeight:500}}>
                                                            No companies have used this coupon yet.
                                                        </div>
                                                    ) : (
                                                        <div style={{display:'flex',flexWrap:'wrap',gap:10}}>
                                                            {coupon.usedBy.map((u,i)=>{
                                                                const companyName = u.companyName || u.adminId?.companyName || 'Unknown Company';
                                                                const adminName = u.adminId?.name || 'Unknown Admin';
                                                                const adminEmail = u.adminId?.email || '';
                                                                const ci = companyName.charCodeAt(0)%4;
                                                                const bgs = ['#eef2ff','#f0fdf4','#fffbeb','#fdf2f8'];
                                                                const cls = ['#4338ca','#15803d','#b45309','#9d174d'];
                                                                return (
                                                                    <div key={i} style={{display:'flex',alignItems:'center',gap:8,background:bgs[ci],borderRadius:10,padding:'8px 12px',border:`1px solid ${bgs[ci]}`}}>
                                                                        <div style={{width:28,height:28,borderRadius:8,background:bgs[ci],border:`1px solid ${cls[ci]}30`,color:cls[ci],display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,fontWeight:800}}>
                                                                            {companyName.substring(0,2).toUpperCase()}
                                                                        </div>
                                                                        <div>
                                                                            <div style={{fontWeight:700,fontSize:12,color:'#111827'}}>{companyName}</div>
                                                                            <div style={{fontSize:10,color:'#4f46e5',fontWeight:600}}>{adminName} {adminEmail && `(${adminEmail})`}</div>
                                                                            <div style={{fontSize:9,color:'#64748b',marginTop:1}}>Used {fmt(u.usedAt)} {u.planName && `on ${u.planName}`}</div>
                                                                        </div>
                                                                        <div style={{marginLeft:4,width:18,height:18,borderRadius:'50%',background:'#dcfce7',display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                                            <Svg d={ICONS.check} size={10} stroke="#16a34a"/>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                    </Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
        </>
    );
}
