import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar';
import NotificationBell from '../components/NotificationBell';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const Svg = ({ d, size = 16 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
    </svg>
);

const ICONS = {
    db:      ['M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4'],
    plus:    'M12 4v16m8-8H4',
    edit:    ['M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z'],
    trash:   ['M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16'],
    check:   'M5 13l4 4L19 7',
    x:       'M6 18L18 6M6 6l12 12',
    chevron: 'M9 5l7 7-7 7',
};

const categories = [
    { id: 'Designation',      label: 'Designations',       color: '#7c3aed' },
    { id: 'Skill',            label: 'Skill Sets',         color: '#2563eb' },
    { id: 'Holiday',          label: 'Holiday Calendar',   color: '#0891b2' },
    { id: 'LeaveType',        label: 'Leave Types',        color: '#059669' },
    { id: 'SalaryComponent',  label: 'Salary Components',  color: '#d97706' },
    { id: 'DocumentType',     label: 'Document Types',     color: '#dc2626' },
    { id: 'KPI',              label: 'KPIs & Performance', color: '#7c3aed' },
    { id: 'Training',         label: 'Training Modules',   color: '#0891b2' },
    { id: 'ExpenseCategory',  label: 'Expense Categories', color: '#d97706' },
    { id: 'AssetCategory',    label: 'Asset Categories',   color: '#059669' },
];

const inputSt = {
    width:'100%', padding:'10px 14px', borderRadius:10, border:'1px solid #e5e7eb',
    background:'#f9fafb', fontSize:13, fontWeight:500, color:'#111827',
    outline:'none', boxSizing:'border-box', fontFamily:'inherit', transition:'border 0.15s, box-shadow 0.15s'
};
const card = { background:'#fff', borderRadius:16, border:'1px solid #e5e7eb', boxShadow:'0 1px 3px rgba(0,0,0,0.05)', overflow:'hidden' };
const categoryMeta = {
    Designation: {
        purpose: "Standardize corporate designations",
        description: "Specify official job roles and hierarchy levels such as Lead Developer, QA Associate, or Chief Operating Officer.",
        steps: ["Click Add Template", "Input a professional designation title", "Tag it as active to publish templates"],
        howItWorks: "Helps companies maintain structured designation groups without typing them manually on every single employee onboarding form."
    },
    Skill: {
        purpose: "Map core technical capabilities",
        description: "Define software, hardware, or soft skills used for skill matrix profiling and automated team planning.",
        steps: ["Click Add Template", "Provide a skill name and description", "Save template"],
        howItWorks: "Enables company employees to tag pre-defined skills on their profiles for performance evaluations."
    },
    Holiday: {
        purpose: "Pre-populate holidays schedule",
        description: "Create templates for standard legal holidays, public observances, and seasonal calendar events.",
        steps: ["Click Add Template", "Input the holiday name (e.g., Independence Day)", "Save to publish templates"],
        howItWorks: "Instantly populates your company working calendar with these custom holiday dates."
    },
    LeaveType: {
        purpose: "Configure leave policies parameters",
        description: "Set default time-off allocations like Casual Leave, Sick Leave, Maternity Leave, or Earned Sabbaticals.",
        steps: ["Create a leave type", "Provide leave accumulation guidelines in the description", "Set active status to publish"],
        howItWorks: "Provides pre-defined policy options when employees configure their leave applications."
    },
    SalaryComponent: {
        purpose: "Structure billing & payroll",
        description: "Set up basic remuneration categories, allowances, deductions, and tax calculation guidelines (HRA, DA, PF, etc.).",
        steps: ["Add a salary component name (e.g., Basic Salary, HRA)", "Describe standard percentage guidelines in description", "Save component template"],
        howItWorks: "Used by your HR teams to design pay slips and structured payroll rules for salaries."
    },
    DocumentType: {
        purpose: "Automate dossier classifications",
        description: "Classify standardized forms like Offer Letters, NDA Agreements, ID Cards, and Experience Certificates.",
        steps: ["Add document category name", "Outline standard formats or required elements in the description", "Publish as reference template"],
        howItWorks: "Standardizes employee dossier classifications and document builder tools."
    },
    KPI: {
        purpose: "Evaluate workforce performance indicators",
        description: "Set up standard performance indicators, metrics, and goals for corporate appraisals.",
        steps: ["Create a standard KPI target (e.g. Code Quality, Sales Targets)", "Describe measurement metrics", "Submit indicator"],
        howItWorks: "Ensures managers have professional templates ready when initiating performance evaluation cycles."
    },
    Training: {
        purpose: "Structure employee onboarding courses",
        description: "Prepare standard educational topics, syllabus templates, and courses for employee training programs.",
        steps: ["Name training courses (e.g. POS Compliance, Security 101)", "Set up duration and guidelines in description", "Add module template"],
        howItWorks: "Managers can select these modules to assign courses to new hires during their probation period."
    },
    ExpenseCategory: {
        purpose: "Monitor expense limits",
        description: "Standardize reimbursable claim groups like Client Dinner, Business Travel, or Hardware Purchases.",
        steps: ["Create expense category", "Define Standard Operating Guidelines in description", "Save categories"],
        howItWorks: "Employees can submit receipts against these standard categories when lodging reimbursement requests."
    },
    AssetCategory: {
        purpose: "Track physical inventory hardware",
        description: "Track equipment classes (Laptops, Mobile Devices, Office Furniture, etc.) allocated to staff.",
        steps: ["Add asset category name", "Outline asset depreciation or return guidelines in description", "Save template"],
        howItWorks: "Allows company IT managers to catalog hardware assets and assign serial numbers easily."
    }
};

export default function AdminMasterDataManagement() {
    const navigate = useNavigate();
    const [activeCategory, setActiveCategory] = useState(categories[0].id);
    const [dataList, setDataList] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selectedId, setSelectedId] = useState(null);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [formData, setFormData] = useState({ name: '', description: '', isActive: true, code: '', capacity: 0, gratuityPercentage: 0, salaryGrade: '', level: 5, annualQuota: 0, holidayDate: '' });

    const activeCat = categories.find(c => c.id === activeCategory);

    useEffect(() => { fetchData(activeCategory); }, [activeCategory]);

    const fetchData = async (category) => {
        setLoading(true);
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch(`/api/master-data?category=${category}`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (res.ok) setDataList(await res.json());
        } catch (err) { console.error("Failed to fetch master data", err); }
        finally { setLoading(false); }
    };

    const openCreateModal = () => { setModalMode('create'); setSelectedId(null); setFormData({ name: '', description: '', isActive: true, code: '', capacity: 0, gratuityPercentage: 0, salaryGrade: '', level: 5, annualQuota: 0, holidayDate: '' }); setIsModalOpen(true); };
    const openEditModal = (item) => { setModalMode('edit'); setSelectedId(item._id); setFormData({ name: item.name, description: item.description, isActive: item.isActive, code: item.code || '', capacity: item.capacity || 0, gratuityPercentage: item.gratuityPercentage || 0, salaryGrade: item.salaryGrade || '', level: item.level || 5, annualQuota: item.annualQuota || 0, holidayDate: item.holidayDate ? new Date(item.holidayDate).toISOString().split('T')[0] : '' }); setIsModalOpen(true); };

    const handleDelete = async (id) => {
        const item = dataList.find(i => i._id === id);
        const isGlobal = !item || !item.companyId;

        if (isGlobal) {
            if (!window.confirm("Remove this global template for your company?")) return;
            try {
                const token = localStorage.getItem('authToken');
                const res = await fetch('/api/master-data', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({
                        category: activeCategory,
                        name: item.name,
                        isActive: false
                    })
                });
                if (res.ok) {
                    toast.success("Global template removed locally.");
                    fetchData(activeCategory);
                } else {
                    const errorData = await res.json();
                    toast.error(errorData.message || "Failed to remove global template");
                }
            } catch (err) {
                toast.error("Error removing global template.");
            }
        } else {
            if (!window.confirm("Delete this template permanently? This cannot be undone.")) return;
            try {
                const token = localStorage.getItem('authToken');
                const res = await fetch(`/api/master-data/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
                if (res.ok) { 
                    toast.success("Record deleted successfully."); 
                    fetchData(activeCategory); 
                } else {
                    const errorData = await res.json();
                    toast.error(errorData.message || "Failed to delete template");
                }
            } catch (err) { 
                toast.error("Error deleting record."); 
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem('authToken');
            const url = modalMode === 'edit' ? `/api/master-data/${selectedId}` : '/api/master-data';
            const method = modalMode === 'edit' ? 'PUT' : 'POST';
            const payload = { ...formData, category: activeCategory };
            const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(payload) });
            if (res.ok) {
                toast.success(`${activeCategory} ${modalMode === 'edit' ? 'Updated' : 'Created'} Successfully!`);
                setIsModalOpen(false);
                fetchData(activeCategory);
            } else {
                const errorData = await res.json();
                toast.error(`Failed: ${errorData.message}`);
            }
        } catch (err) { 
            toast.error("Network Error"); 
        }
    };

    return (
        <>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
                .mdm-root * { font-family:'Inter',sans-serif; box-sizing:border-box; }
                @keyframes mdm-fade { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:none} }
                .mdm-fade { animation: mdm-fade 0.25s ease; }
                .mdm-input:focus { border-color:#6366f1 !important; box-shadow:0 0 0 3px rgba(99,102,241,0.12) !important; }
                .mdm-card:hover { box-shadow:0 6px 20px rgba(0,0,0,0.08) !important; transform:translateY(-2px); }
                .mdm-card { transition:all 0.2s ease; }
                .mdm-cat-btn:hover { background:rgba(0,0,0,0.04) !important; color:#0f172a !important; }
                .mdm-nav::-webkit-scrollbar { display:none !important; }
                .mdm-nav { -ms-overflow-style:none !important; scrollbar-width:none !important; }
            `}</style>

            <div className="mdm-root flex min-h-screen text-black" style={{background:'#f8fafc'}}>
                <AdminSidebar activeModule="master-data" />
                <div style={{flex:1, marginLeft:256, display:'flex', flexDirection:'column', minHeight:'100vh'}} className="md:ml-64">

                    {/* ── TOP HEADER ── */}
                    <div style={{padding:'20px 28px 0',display:'flex',alignItems:'center',gap:12,marginBottom:24}}>
                        <div style={{background:'linear-gradient(135deg,#d97706,#f59e0b)',borderRadius:12,padding:10,display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 4px 14px rgba(217,119,6,0.3)'}}>
                            <Svg d={ICONS.db} size={20} />
                        </div>
                        <div>
                            <h1 style={{margin:0,fontSize:22,fontWeight:800,color:'#111827',letterSpacing:'-0.02em'}}>Master Data</h1>
                            <p style={{margin:'3px 0 0',fontSize:13,color:'#64748b'}}>Customize global templates and configure reference lists</p>
                        </div>
                        <div style={{marginLeft:'auto',display:'flex',alignItems:'center',gap:16}}>
                            <NotificationBell />
                            <button 
                                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} 
                                style={{
                                    background: isSidebarCollapsed ? 'rgba(217,119,6,0.1)' : '#fff',
                                    border: isSidebarCollapsed ? '1px solid #d97706' : '1px solid #e2e8f0',
                                    borderRadius: 10,
                                    padding: '8px 12px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 8,
                                    color: isSidebarCollapsed ? '#d97706' : '#4b5563',
                                    transition: 'all 0.15s',
                                    boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                                }}
                                title={isSidebarCollapsed ? "Show Categories" : "Hide Categories"}
                            >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <rect x="3" y="3" width="18" height="18" rx="4" />
                                    <line x1="7" y1="9" x2="17" y2="9" />
                                    <line x1="7" y1="12" x2="17" y2="12" />
                                    <line x1="7" y1="15" x2="17" y2="15" />
                                </svg>
                                <span style={{fontSize: 11, fontWeight: 700}}>Categories</span>
                            </button>
                        </div>
                    </div>

                    <div style={{flex:1,display:'flex',gap:24,padding:'0 28px 24px',overflow:'hidden'}}>
                        {/* ── CATEGORIES SIDEBAR ── */}
                        {!isSidebarCollapsed && (
                            <div className="mdm-cat-card" style={{
                                width:240, display:'flex', flexDirection:'column', height:'fit-content',
                                background:'#fff', borderRadius:16, border:'1px solid #e5e7eb',
                                boxShadow:'0 1px 3px rgba(0,0,0,0.05)', overflow:'hidden', flexShrink:0
                            }}>
                                <div style={{padding:'14px 16px',borderBottom:'1px solid #f3f4f6'}}>
                                    <p style={{margin:0,fontSize:10,fontWeight:700,color:'#6b7280',textTransform:'uppercase',letterSpacing:'0.1em'}}>Categories</p>
                                </div>
                                <div style={{overflowY:'auto',padding:'8px',maxHeight:'70vh'}}>
                                    {categories.map(cat => {
                                        const isActive = activeCategory === cat.id;
                                        return (
                                            <button key={cat.id} className="mdm-cat-btn" onClick={() => setActiveCategory(cat.id)} style={{
                                                width:'100%', display:'flex', alignItems:'center', gap:10,
                                                padding:'9px 12px', borderRadius:9, border:'none',
                                                background: isActive ? `${cat.color}12` : 'transparent',
                                                color: isActive ? '#0f172a' : '#64748b',
                                                fontSize:12.5, fontWeight: isActive ? 700 : 500,
                                                cursor:'pointer', textAlign:'left', marginBottom:2,
                                                transition:'all 0.15s', position:'relative',
                                                borderLeft: isActive ? `3px solid ${cat.color}` : '3px solid transparent',
                                            }}>
                                                <div style={{width:6,height:6,borderRadius:'50%',background:cat.color,flexShrink:0}} />
                                                {cat.label}
                                                {isActive && <div style={{marginLeft:'auto',display:'flex',alignItems:'center'}}><Svg d={ICONS.chevron} size={12} /></div>}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* ── MAIN CONTENT ── */}
                        <div style={{flex:1,display:'flex',flexDirection:'column',gap:20,overflowY:'auto'}}>

                            {/* Content Header */}
                            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                <div style={{display:'flex',alignItems:'center',gap:10}}>
                                    <div style={{width:10,height:10,borderRadius:'50%',background:activeCat?.color,boxShadow:`0 0 8px ${activeCat?.color}`}} />
                                    <h2 style={{margin:0,fontSize:18,fontWeight:800,color:'#111827',letterSpacing:'-0.02em'}}>{activeCat?.label}</h2>
                                    <span style={{background:'#f1f5f9',color:'#64748b',padding:'3px 9px',borderRadius:20,fontSize:11,fontWeight:600}}>{dataList.length} templates</span>
                                </div>
                                <button onClick={openCreateModal} style={{
                                    display:'flex',alignItems:'center',gap:8,
                                    padding:'9px 18px',borderRadius:10,border:'none',cursor:'pointer',
                                    background:'linear-gradient(135deg,#d97706,#f59e0b)',color:'#fff',
                                    fontSize:12,fontWeight:700,boxShadow:'0 4px 12px rgba(217,119,6,0.3)',
                                    transition:'transform 0.15s,box-shadow 0.15s'
                                }}
                                onMouseEnter={e=>e.currentTarget.style.transform='translateY(-1px)'}
                                onMouseLeave={e=>e.currentTarget.style.transform='none'}>
                                    <Svg d={ICONS.plus} size={14} /> Add Custom Template
                                </button>
                            </div>

                            {/* Cards Grid */}
                            {loading ? (
                                <div style={{textAlign:'center',padding:60,color:'#9ca3af',fontSize:14,fontWeight:600}}>
                                    <div style={{fontSize:32,marginBottom:8}}>⏳</div>
                                    Loading {activeCat?.label}...
                                </div>
                            ) : dataList.length === 0 ? (
                                <div style={{background:'#fff', borderRadius:20, border:'1px dashed #e2e8f0', padding:'40px 32px', display:'flex', flexDirection:'column', alignItems:'center', justifyItems:'center', justifyContent:'center'}}>
                                    <div style={{width:72, height:72, background:`${activeCat?.color}12`, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:16}}>
                                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={activeCat?.color} strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                                    </div>
                                    
                                    <h3 style={{margin:'0 0 6px', fontSize:17, fontWeight:800, color:'#0f172a'}}>{categoryMeta[activeCategory]?.purpose || `Configure ${activeCat?.label}`}</h3>
                                    <p style={{margin:'0 0 24px', fontSize:13, color:'#64748b', textAlign:'center', maxWidth:520, lineHeight:1.5}}>
                                        {categoryMeta[activeCategory]?.description}
                                    </p>

                                    <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:20, width:'100%', maxWidth:780, marginBottom:28, textAlign:'left'}}>
                                        <div style={{background:'#f8fafc', padding:18, borderRadius:12, border:'1px solid #f1f5f9'}}>
                                            <div style={{fontWeight:800, fontSize:11, color:activeCat?.color, textTransform:'uppercase', letterSpacing:'.05em', marginBottom:8}}>⚡ Quick Setup Guide</div>
                                            <ul style={{margin:0, paddingLeft:16, fontSize:12, color:'#475569', display:'flex', flexDirection:'column', gap:6}}>
                                                {(categoryMeta[activeCategory]?.steps || []).map((step, i) => (
                                                    <li key={i}>{step}</li>
                                                ))}
                                            </ul>
                                        </div>
                                        <div style={{background:'#f8fafc', padding:18, borderRadius:12, border:'1px solid #f1f5f9', display:'flex', flexDirection:'column', justifyContent:'space-between'}}>
                                            <div>
                                                <div style={{fontWeight:800, fontSize:11, color:activeCat?.color, textTransform:'uppercase', letterSpacing:'.05em', marginBottom:8}}>🔄 Inheritance Pipeline</div>
                                                <p style={{margin:0, fontSize:12, color:'#475569', lineHeight:1.5}}>
                                                    {categoryMeta[activeCategory]?.howItWorks}
                                                </p>
                                            </div>
                                            <div style={{fontSize:10, fontWeight:700, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'.05em', marginTop:10}}>
                                                Status: Auto-propagate Enabled
                                            </div>
                                        </div>
                                    </div>

                                    <button onClick={openCreateModal} style={{
                                        display:'flex',alignItems:'center',gap:8,
                                        padding:'10px 20px',borderRadius:10,border:'none',cursor:'pointer',
                                        background:'linear-gradient(135deg,#d97706,#f59e0b)',color:'#fff',
                                        fontSize:12.5,fontWeight:700,boxShadow:'0 4px 12px rgba(217,119,6,0.3)',
                                        transition:'transform 0.15s,box-shadow 0.15s'
                                    }}
                                    onMouseEnter={e=>e.currentTarget.style.transform='translateY(-1px)'}
                                    onMouseLeave={e=>e.currentTarget.style.transform='none'}>
                                        <Svg d={ICONS.plus} size={14} /> Create Custom {activeCat?.label} Template
                                    </button>
                                </div>
                            ) : (
                                <div className="mdm-fade" style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))',gap:16}}>
                                    {dataList.map(item => {
                                        const isGlobal = !item.companyId;
                                        return (
                                            <div key={item._id} className="mdm-card" style={{...card,display:'flex',flexDirection:'column'}}>
                                                <div style={{height:3,background:isGlobal ? 'linear-gradient(90deg,#3b82f6,#60a5fa)' : `linear-gradient(90deg,${activeCat?.color},${activeCat?.color}88)`,borderRadius:'16px 16px 0 0'}} />
                                                <div style={{padding:18,flex:1}}>
                                                    <div style={{display:'flex',justifyContent: 'space-between',alignItems:'flex-start',marginBottom:8}}>
                                                        <h3 style={{margin:0,fontSize:14,fontWeight:800,color:'#111827',flex:1,lineHeight:1.3}}>{item.name}</h3>
                                                        <div style={{display:'flex',flexDirection:'column',alignItems:'flex-end',gap:4}}>
                                                            <span style={{
                                                                padding:'2.5px 8px',borderRadius:20,fontSize:8.5,fontWeight:700,flexShrink:0,
                                                                textTransform:'uppercase',letterSpacing:'0.05em',
                                                                background: isGlobal ? '#eff6ff' : '#fffbeb',
                                                                color: isGlobal ? '#2563eb' : '#d97706',
                                                            }}>{isGlobal ? '🌐 Global Default' : '✦ Custom Template'}</span>
                                                            <span style={{
                                                                padding:'2px 8px',borderRadius:20,fontSize:8.5,fontWeight:700,flexShrink:0,
                                                                textTransform:'uppercase',letterSpacing:'0.05em',
                                                                background: item.isActive ? '#dcfce7' : '#fee2e2',
                                                                color: item.isActive ? '#16a34a' : '#dc2626',
                                                            }}>{item.isActive ? 'Active' : 'Inactive'}</span>
                                                        </div>
                                                    </div>
                                                    <p style={{margin:'0 0 10px 0',fontSize:12,color:'#6b7280',lineHeight:1.5,minHeight:32}}>
                                                        {item.description || 'No description provided.'}
                                                    </p>
                                                    {item.category === 'Designation' && (
                                                         <div style={{fontSize:11,color:'#7c3aed',fontWeight:600,display:'flex',flexDirection:'column',gap:2,marginBottom:8}}>
                                                             <div>Level: {item.level || 5} · Grade: {item.salaryGrade || 'N/A'}</div>
                                                             <div>Gratuity: {item.gratuityPercentage || 0}%</div>
                                                         </div>
                                                     )}
                                                    {item.category === 'LeaveType' && (
                                                        <div style={{fontSize:11,color:'#059669',fontWeight:600,marginBottom:8}}>
                                                            Annual Quota: {item.annualQuota || 0} days
                                                        </div>
                                                    )}
                                                    {item.category === 'Holiday' && item.holidayDate && (
                                                        <div style={{fontSize:11,color:'#0891b2',fontWeight:600,marginBottom:8}}>
                                                            Date: {new Date(item.holidayDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                        </div>
                                                    )}
                                                </div>
                                                <div style={{padding:'12px 18px',borderTop:'1px solid #f3f4f6',display:'flex',gap:8}}>
                                                    {isGlobal ? (
                                                         <div style={{display:'flex', width:'100%', gap:8, alignItems:'center', justifyContent:'space-between'}}>
                                                             <p style={{margin:0, fontSize:10.5, color:'#94a3b8', fontWeight:500}}>🌐 Global default template</p>
                                                             <button onClick={() => handleDelete(item._id)} style={{
                                                                 display:'flex',alignItems:'center',justifyContent:'center',gap:6,
                                                                 padding:'6px 12px',borderRadius:8,border:'none',
                                                                 background:'#fef2f2',color:'#ef4444',fontSize:11.5,fontWeight:700,cursor:'pointer',transition:'background 0.15s'
                                                             }}
                                                             onMouseEnter={e=>e.currentTarget.style.background='#fee2e2'}
                                                             onMouseLeave={e=>e.currentTarget.style.background='#fef2f2'}>
                                                                 <Svg d={ICONS.trash} size={11} /> Remove
                                                             </button>
                                                         </div>
                                                     ) : (
                                                         <>
                                                             <button onClick={() => openEditModal(item)} style={{
                                                                 flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:6,
                                                                 padding:'7px',borderRadius:8,border:'none',
                                                                 background:'#fef3c7',color:'#d97706',fontSize:12,fontWeight:700,cursor:'pointer',transition:'background 0.15s'
                                                             }}
                                                             onMouseEnter={e=>e.currentTarget.style.background='#fde68a'}
                                                             onMouseLeave={e=>e.currentTarget.style.background='#fef3c7'}>
                                                                 <Svg d={ICONS.edit} size={12} /> Edit
                                                             </button>
                                                             <button onClick={() => handleDelete(item._id)} style={{
                                                                 flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:6,
                                                                 padding:'7px',borderRadius:8,border:'none',
                                                                 background:'#fef2f2',color:'#ef4444',fontSize:12,fontWeight:700,cursor:'pointer',transition:'background 0.15s'
                                                             }}
                                                             onMouseEnter={e=>e.currentTarget.style.background='#fee2e2'}
                                                             onMouseLeave={e=>e.currentTarget.style.background='#fef2f2'}>
                                                                 <Svg d={ICONS.trash} size={12} /> Delete
                                                             </button>
                                                         </>
                                                     )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* ── MODAL ── */}
                {isModalOpen && (
                    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.55)',zIndex:50,display:'flex',alignItems:'center',justifyContent:'center',padding:20,backdropFilter:'blur(4px)'}}>
                        <div style={{background:'#fff',borderRadius:20,width:'100%',maxWidth:480,boxShadow:'0 25px 60px rgba(0,0,0,0.2)',overflow:'hidden'}}>
                            <div style={{padding:'18px 24px',background:'linear-gradient(135deg,#1f2937,#111827)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                <div>
                                    <h2 style={{margin:0,fontSize:15,fontWeight:800,color:'#f1f5f9'}}>{modalMode === 'edit' ? 'Edit Template' : `New ${activeCat?.label} Template`}</h2>
                                    <p style={{margin:'2px 0 0',fontSize:11,color:'#94a3b8'}}>{activeCat?.label} · Company Master Data</p>
                                </div>
                                <button onClick={() => setIsModalOpen(false)} style={{background:'rgba(255,255,255,0.08)',border:'none',borderRadius:8,padding:7,cursor:'pointer',color:'#94a3b8',display:'flex',alignItems:'center',transition:'all 0.15s'}}
                                    onMouseEnter={e=>{e.currentTarget.style.background='rgba(239,68,68,0.15)';e.currentTarget.style.color='#ef4444';}}
                                    onMouseLeave={e=>{e.currentTarget.style.background='rgba(255,255,255,0.08)';e.currentTarget.style.color='#94a3b8';}}>
                                    <Svg d={ICONS.x} size={15} />
                                </button>
                            </div>
                            <form onSubmit={handleSubmit} style={{padding:24,display:'flex',flexDirection:'column',gap:16}}>
                                <div>
                                    <label style={{display:'block',fontSize:10,fontWeight:700,color:'#6b7280',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:6}}>Template Name *</label>
                                    <input className="mdm-input" type="text" required value={formData.name}
                                        onChange={e => setFormData({...formData, name: e.target.value})}
                                        style={inputSt} placeholder={`e.g., Company Custom ${activeCat?.label}`} />
                                </div>
                                <div>
                                    <label style={{display:'block',fontSize:10,fontWeight:700,color:'#6b7280',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:6}}>Description</label>
                                    <textarea value={formData.description}
                                        onChange={e => setFormData({...formData, description: e.target.value})}
                                        rows="3" style={{...inputSt,resize:'vertical'}} placeholder="Describe the purpose of this template..." />
                                </div>

                                {activeCategory === 'Holiday' && (
                                     <div>
                                         <label style={{display:'block',fontSize:10,fontWeight:700,color:'#6b7280',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:6}}>Holiday Date *</label>
                                         <input className="mdm-input" type="date" required value={formData.holidayDate}
                                             onChange={e => setFormData({...formData, holidayDate: e.target.value})}
                                             style={inputSt} />
                                     </div>
                                 )}

                                {activeCategory === 'LeaveType' && (
                                    <div>
                                        <label style={{display:'block',fontSize:10,fontWeight:700,color:'#6b7280',textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:6}}>Annual Leave Quota</label>
                                        <input className="mdm-input" type="number" min="0" value={formData.annualQuota}
                                            onChange={e => setFormData({...formData, annualQuota: Number(e.target.value)})}
                                            style={inputSt} placeholder="e.g., 15" />
                                    </div>
                                )}
                                 {activeCategory === 'Designation' && (
                                     <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                                         <div>
                                             <label style={{display:'block',fontSize:9,fontWeight:700,color:'#6b7280',textTransform:'uppercase',letterSpacing:'0.05em',marginBottom:6}}>Level</label>
                                             <input className="mdm-input" type="number" min="1" max="10" value={formData.level}
                                                 onChange={e => setFormData({...formData, level: Number(e.target.value)})}
                                                 style={inputSt} />
                                         </div>
                                         <div>
                                             <label style={{display:'block',fontSize:9,fontWeight:700,color:'#6b7280',textTransform:'uppercase',letterSpacing:'0.05em',marginBottom:6}}>Salary Grade</label>
                                             <input className="mdm-input" type="text" value={formData.salaryGrade}
                                                 onChange={e => setFormData({...formData, salaryGrade: e.target.value})}
                                                 style={inputSt} placeholder="e.g., Grade A" />
                                         </div>
                                         <div>
                                             <label style={{display:'block',fontSize:9,fontWeight:700,color:'#6b7280',textTransform:'uppercase',letterSpacing:'0.05em',marginBottom:6}}>Gratuity %</label>
                                             <input className="mdm-input" type="number" min="0" max="100" value={formData.gratuityPercentage}
                                                 onChange={e => setFormData({...formData, gratuityPercentage: Number(e.target.value)})}
                                                 style={inputSt} placeholder="e.g., 5" />
                                         </div>
                                     </div>
                                 )}
                                <div style={{display:'flex',alignItems:'center',gap:12,padding:'12px 14px',background:'#f8fafc',borderRadius:10,border:'1px solid #e5e7eb'}}>
                                    <label style={{position:'relative',display:'inline-flex',alignItems:'center',cursor:'pointer'}}>
                                        <input type="checkbox" checked={formData.isActive} onChange={e => setFormData({...formData, isActive: e.target.checked})} style={{position:'absolute',opacity:0,width:0,height:0}} />
                                        <div style={{width:36,height:20,borderRadius:10,position:'relative',cursor:'pointer',transition:'background 0.2s',background: formData.isActive ? '#d97706' : '#d1d5db'}}>
                                            <div style={{position:'absolute',top:2,width:16,height:16,borderRadius:'50%',background:'#fff',transition:'left 0.2s',boxShadow:'0 1px 3px rgba(0,0,0,0.2)',left: formData.isActive ? 18 : 2}} />
                                        </div>
                                    </label>
                                    <span style={{fontSize:13,fontWeight:600,color:'#374151'}}>
                                        Status: <span style={{color: formData.isActive ? '#059669' : '#dc2626',fontWeight:700}}>{formData.isActive ? 'Active' : 'Inactive'}</span>
                                    </span>
                                </div>
                                <button type="submit" style={{
                                    display:'flex',alignItems:'center',justifyContent:'center',gap:8,
                                    padding:'11px',borderRadius:10,border:'none',marginTop:4,
                                    background:'linear-gradient(135deg,#d97706,#f59e0b)',color:'#fff',
                                    fontSize:13,fontWeight:700,cursor:'pointer',boxShadow:'0 4px 12px rgba(217,119,6,0.3)',transition:'transform 0.15s'
                                }}
                                onMouseEnter={e=>e.currentTarget.style.transform='translateY(-1px)'}
                                onMouseLeave={e=>e.currentTarget.style.transform='none'}>
                                    <Svg d={modalMode === 'edit' ? ICONS.check : ICONS.plus} size={15} />
                                    {modalMode === 'edit' ? 'Save Changes' : 'Create Custom Template'}
                                </button>
                            </form>
                        </div>
                    </div>
                )}
                <ToastContainer position="top-right" autoClose={3000} theme="colored" />
            </div>
        </>
    );
}
