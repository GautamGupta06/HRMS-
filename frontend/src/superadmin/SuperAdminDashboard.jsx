import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
/* eslint-disable no-unused-vars, no-undef, react-hooks/exhaustive-deps, no-irregular-whitespace, react-hooks/immutability, react-hooks/purity, react-hooks/set-state-in-effect */
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, Legend, ResponsiveContainer,
    AreaChart, Area, PieChart, Pie, Cell 
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import SuperAdminSidebar from './SuperAdminSidebar';
import CouponManagement from './CouponManagement';
import { fetchBillingStatsAPI } from '../api/axiosConfig';
import NotificationBell from '../components/NotificationBell';
import { usePersistentTab } from '../hooks/usePersistentTab';

// GLOBAL FETCH INTERCEPTOR FOR THIS MODULE
// Automatically injects the Authorization Bearer token into all API requests
const originalFetch = window.fetch;
window.fetch = async (...args) => {
    let [resource, config] = args;
    if (typeof resource === 'string' && resource.startsWith('/api/')) {
        config = config || {};
        config.headers = config.headers || {};
        // If headers is a Headers object, we need to handle it differently, 
        // but typically in this file it's a plain object.
        const token = localStorage.getItem('authToken');
        
        let hasAuth = false;
        if (config.headers instanceof Headers) {
            hasAuth = config.headers.has('Authorization');
            if (token && !hasAuth) config.headers.append('Authorization', `Bearer ${token}`);
        } else {
            hasAuth = !!config.headers['Authorization'];
            if (token && !hasAuth) config.headers['Authorization'] = `Bearer ${token}`;
        }
        try {
            const response = await originalFetch(resource, config);
            if (response.status === 401) {
                if (window.location.pathname !== '/') {
                    localStorage.removeItem('authToken');
                    localStorage.removeItem('userRole');
                    window.location.replace('/');
                }
            }
            return response;
        } catch (error) {
            throw error;
        }
    }
    return originalFetch(...args);
};

function CustomDonutChart({ data, colors }) {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    if (total === 0) return <div style={{display:'flex',justifyContent:'center',alignItems:'center',height:'100%',color:'#64748b',fontSize:12}}>No data available</div>;

    const r = 50;
    const cx = 80;
    const cy = 80;
    const strokeWidth = 16;
    const C = 2 * Math.PI * r;

    let accumulatedValue = 0;

    return (
        <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:24,height:'100%',padding:'10px 0'}}>
            <svg width="160" height="160" style={{transform:'rotate(-90deg)', overflow:'visible'}}>
                {/* Background track */}
                <circle cx={cx} cy={cy} r={r} fill="transparent" stroke="#f1f5f9" strokeWidth={strokeWidth} />
                
                {data.reduce((acc, item, index) => {
                    const percentage = item.value / total;
                    const strokeLength = percentage * C;
                    const gapLength = C - strokeLength;
                    // SVG stroke-dashoffset moves pattern to the left. 
                    // To start at the right angle, we offset by negative accumulated length
                    const strokeOffset = -((acc.accumulatedValue / total) * C);
                    acc.accumulatedValue += item.value;
                    const color = colors[index % colors.length];

                    acc.elements.push(
                        <circle
                            key={item.name}
                            cx={cx}
                            cy={cy}
                            r={r}
                            fill="transparent"
                            stroke={color}
                            strokeWidth={strokeWidth}
                            strokeDasharray={`${strokeLength} ${gapLength}`}
                            strokeDashoffset={strokeOffset}
                            style={{ transition: 'stroke-dashoffset 0.5s ease', cursor: 'pointer' }}
                        >
                            <title>{`${item.name}: ${item.value} (${(percentage * 100).toFixed(1)}%)`}</title>
                        </circle>
                    );
                    return acc;
                }, { accumulatedValue: 0, elements: [] }).elements}
                {/* Display total in center */}
                <text x={cx} y={cy + 4} textAnchor="middle" transform={`rotate(90 ${cx} ${cy})`} fontSize="14" fontWeight="800" fill="#1e293b">
                    {total}
                </text>
            </svg>
            <div style={{display:'flex',flexDirection:'column',gap:8,maxHeight:'180px',overflowY:'auto',fontSize:11,width:'180px'}}>
                {data.map((item, index) => {
                    const color = colors[index % colors.length];
                    const percentage = ((item.value / total) * 100).toFixed(1);
                    return (
                        <div key={item.name} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}>
                            <div style={{display:'flex',alignItems:'center',gap:6,minWidth:0}}>
                                <span style={{width:8,height:8,borderRadius:'50%',background:color,display:'inline-block',flexShrink:0}}/>
                                <span style={{fontWeight:600,color:'#374151',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{item.name}</span>
                            </div>
                            <span style={{color:'#64748b',fontWeight:700,flexShrink:0}}>{item.value} ({percentage}%)</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function CustomBarChart({ data, dataKey, fill, formatVal = (v) => v, xDataKey = "name" }) {
    const maxVal = Math.max(...data.map(item => item[dataKey] || 0), 1);
    const height = 210;
    const width = 380;
    const paddingLeft = 45;
    const paddingRight = 10;
    const paddingTop = 20;
    const paddingBottom = 60;

    const chartHeight = height - paddingTop - paddingBottom;
    const chartWidth = width - paddingLeft - paddingRight;

    return (
        <div style={{position:'relative',width:'100%',height:'100%',display:'flex',flexDirection:'column',justifyContent:'center',alignItems:'center'}}>
            <svg viewBox={`0 0 ${width} ${height}`} style={{width:'100%',height:'100%',overflow:'visible'}}>
                {/* Gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((p, idx) => {
                    const y = paddingTop + chartHeight * (1 - p);
                    return (
                        <g key={idx}>
                            <line x1={paddingLeft} y1={y} x2={width - paddingRight} y2={y} stroke="#f1f5f9" strokeWidth="1" />
                            <text x={paddingLeft - 8} y={y + 3} textAnchor="end" fontSize="9" fill="#94a3b8" fontWeight="700">
                                {formatVal(Math.round(p * maxVal))}
                            </text>
                        </g>
                    );
                })}

                {/* Y-Axis Line */}
                <line x1={paddingLeft} y1={paddingTop} x2={paddingLeft} y2={height - paddingBottom} stroke="#e2e8f0" strokeWidth="1" />

                {/* Bars */}
                {data.map((item, idx) => {
                    const val = item[dataKey] || 0;
                    const barHeight = (val / maxVal) * chartHeight;
                    const x = paddingLeft + (idx * (chartWidth / data.length)) + (chartWidth / data.length) * 0.15;
                    const y = paddingTop + chartHeight - barHeight;
                    const barWidth = (chartWidth / data.length) * 0.7;

                    return (
                        <g key={idx} style={{cursor:'pointer'}}>
                            <rect
                                x={x}
                                y={y}
                                width={barWidth}
                                height={barHeight}
                                fill={fill}
                                rx="3"
                                ry="3"
                                style={{ transition: 'all 0.3s ease' }}
                            >
                                <title>{`${item[xDataKey]}: ${formatVal(val)}`}</title>
                            </rect>
                            <text
                                x={x + barWidth / 2}
                                y={height - paddingBottom + 12}
                                textAnchor="end"
                                fontSize="9"
                                fill="#64748b"
                                fontWeight="700"
                                transform={`rotate(-40 ${x + barWidth / 2} ${height - paddingBottom + 12})`}
                            >
                                {item[xDataKey]}
                            </text>
                        </g>
                    );
                })}
                <line x1={paddingLeft} y1={height - paddingBottom} x2={width - paddingRight} y2={height - paddingBottom} stroke="#e2e8f0" strokeWidth="1" />
            </svg>
        </div>
    );
}

// ─── Geographic Map Component ─────────────────────────────────────────────
const CITY_COORDS = {
    'Delhi': [28.7, 77.1], 'New Delhi': [28.6, 77.2], 'Mumbai': [19.1, 72.9], 'Bengaluru': [12.9, 77.6],
    'Bangalore': [12.9, 77.6], 'Chennai': [13.1, 80.3], 'Hyderabad': [17.4, 78.5], 'Kolkata': [22.6, 88.4],
    'Pune': [18.5, 73.9], 'Ahmedabad': [23.0, 72.6], 'Jaipur': [26.9, 75.8], 'Surat': [21.2, 72.8],
    'Lucknow': [26.8, 80.9], 'Chandigarh': [30.7, 76.8], 'Indore': [22.7, 75.9], 'Bhopal': [23.3, 77.4],
    'Nagpur': [21.1, 79.1], 'Coimbatore': [11.0, 76.9], 'Kochi': [9.9, 76.3], 'Visakhapatnam': [17.7, 83.3],
    'Patna': [25.6, 85.1], 'Bhubaneswar': [20.3, 85.8], 'Guwahati': [26.2, 91.8], 'Dehradun': [30.3, 78.0]
};
function GeographicMapView({ companies }) {
    const [selectedCompanyId, setSelectedCompanyId] = useState('ALL');
    const [tooltip, setTooltip] = useState(null);

    // Only companies with a verified lat/lng
    const verifiedCompanies = (companies || []).filter(c => 
        c.branchLat != null && c.branchLng != null
    );

    const activeCompanies = selectedCompanyId === 'ALL' 
        ? verifiedCompanies 
        : verifiedCompanies.filter(c => c._id === selectedCompanyId);

    // Calculate bounding box dynamically
    let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
    
    if (activeCompanies.length > 0) {
        activeCompanies.forEach(c => {
            if (c.branchLat < minLat) minLat = c.branchLat;
            if (c.branchLat > maxLat) maxLat = c.branchLat;
            if (c.branchLng < minLng) minLng = c.branchLng;
            if (c.branchLng > maxLng) maxLng = c.branchLng;
        });

        // Add padding
        let latDiff = maxLat - minLat;
        let lngDiff = maxLng - minLng;
        
        // Prevent zero-division/infinite zoom if only 1 point or very tight cluster
        if (latDiff < 0.1) { latDiff = 0.1; minLat -= 0.05; maxLat += 0.05; }
        if (lngDiff < 0.1) { lngDiff = 0.1; minLng -= 0.05; maxLng += 0.05; }

        minLat -= latDiff * 0.2;
        maxLat += latDiff * 0.2;
        minLng -= lngDiff * 0.2;
        maxLng += lngDiff * 0.2;
    } else {
        // Default map bounds (e.g. India)
        minLat = 8; maxLat = 38; minLng = 68; maxLng = 98;
    }

    const latLngToSvg = (lat, lng) => {
        const x = ((lng - minLng) / (maxLng - minLng)) * 340 + 10;
        const y = ((maxLat - lat) / (maxLat - minLat)) * 280 + 10;
        return [x, y];
    };

    return (
        <div style={{display:'flex',gap:20,flexDirection:'column'}}>
            <div style={{display:'flex', justifyContent:'flex-end'}}>
                <select 
                    className="sd-input sd-sm" 
                    value={selectedCompanyId} 
                    onChange={e => setSelectedCompanyId(e.target.value)}
                    style={{width: '200px', backgroundColor: '#fff', padding: '6px', borderRadius: '6px', border: '1px solid var(--sd-border)'}}
                >
                    <option value="ALL">All Companies</option>
                    {verifiedCompanies.map(c => (
                        <option key={c._id} value={c._id}>{c.companyName}</option>
                    ))}
                </select>
            </div>

            <div style={{position:'relative',width:'100%',maxWidth:400,margin:'0 auto'}}>
                <svg viewBox="0 0 360 300" style={{width:'100%',height:'auto',background:'linear-gradient(135deg,#f0f9ff 0%,#e0f2fe 100%)',borderRadius:12,border:'1px solid #bae6fd'}}>
                    {[0.25,0.5,0.75].map((p,i) => (
                        <line key={`h-${i}`} x1={10} y1={10+p*280} x2={350} y2={10+p*280} stroke="#e0f2fe" strokeWidth="0.5" strokeDasharray="4 4"/>
                    ))}
                    {[0.25,0.5,0.75].map((p,i) => (
                        <line key={`v-${i}`} x1={10+p*340} y1={10} x2={10+p*340} y2={290} stroke="#e0f2fe" strokeWidth="0.5" strokeDasharray="4 4"/>
                    ))}
                    {/* Pins */}
                    {activeCompanies.map((c) => {
                        const [x, y] = latLngToSvg(c.branchLat, c.branchLng);
                        const r = selectedCompanyId === c._id ? 8 : 4;
                        const opacity = selectedCompanyId === 'ALL' ? 0.6 : 0.9;
                        return (
                            <g key={c._id} style={{cursor:'pointer', transition: 'all 0.4s', transformOrigin: `${x}px ${y}px`}}
                                onMouseEnter={() => setTooltip({company: c.companyName, location: c.branchLocation, x, y})}
                                onMouseLeave={() => setTooltip(null)}
                                onClick={() => setSelectedCompanyId(selectedCompanyId === c._id ? 'ALL' : c._id)}>
                                <circle cx={x} cy={y} r={r*1.8} fill="#3b82f6" opacity={0.15} style={{animation:'ping 1.5s ease-out infinite'}}/>
                                <circle cx={x} cy={y} r={r} fill="#3b82f6" opacity={opacity}/>
                                <circle cx={x} cy={y} r={r*0.4} fill="#fff" opacity={0.9}/>
                            </g>
                        );
                    })}
                    {/* Tooltip */}
                    {tooltip && (
                        <g>
                            <rect x={Math.max(10, Math.min(tooltip.x-50, 250))} y={tooltip.y-34} width={100} height={28} rx={5} fill="#1e293b" opacity={0.92}/>
                            <text x={Math.max(60, Math.min(tooltip.x, 300))} y={tooltip.y-22} textAnchor="middle" fontSize="9" fill="#fff" fontWeight="700">
                                {tooltip.company.length > 15 ? tooltip.company.substring(0,15) + '...' : tooltip.company}
                            </text>
                            <text x={Math.max(60, Math.min(tooltip.x, 300))} y={tooltip.y-12} textAnchor="middle" fontSize="8" fill="#94a3b8">
                                {tooltip.location ? (tooltip.location.length > 20 ? tooltip.location.substring(0, 20) + '...' : tooltip.location) : 'No Address'}
                            </text>
                        </g>
                    )}
                    {/* Legend */}
                    <text x={15} y={295} fontSize="8" fill="#64748b">📍 Verified Map Locations</text>
                </svg>
                {activeCompanies.length === 0 && (
                    <div style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',color:'#94a3b8',fontSize:12}}>No verified company locations</div>
                )}
            </div>

            {/* Detail Panel */}
            {selectedCompanyId !== 'ALL' && activeCompanies.length === 1 && (
                <div style={{background:'#f8fafc',borderRadius:12,padding:16,border:'1px solid var(--sd-border)'}}>
                    <div style={{fontSize:14,fontWeight:800,marginBottom:12,color:'var(--sd-heading)'}}>{activeCompanies[0].companyName}</div>
                    <div style={{background:'#fff',padding:12,borderRadius:8,border:'1px solid var(--sd-border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                        <div>
                            <div style={{fontSize:11,color:'var(--sd-muted)',marginTop:2}}>{activeCompanies[0].branchLocation || 'Address not provided'}</div>
                        </div>
                        <a href={`https://www.google.com/maps/search/?api=1&query=${activeCompanies[0].branchLat},${activeCompanies[0].branchLng}`} target="_blank" rel="noreferrer" className="sd-btn sd-primary sd-sm" style={{textDecoration:'none',height:'auto',padding:'6px 10px'}}>
                            Map
                        </a>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function SuperAdminDashboard() {
    const navigate = useNavigate();
    const location  = useLocation();
    
    // 🎛️  Tabs & Views
    const [activeTab, setActiveTab] = usePersistentTab(
        'superAdminDashboardTab',
        location.state?.initialTab || 'analytics',
        ['analytics', 'companies', 'billing-revenue', 'users', 'team', 'broadcast', 'settings', 'integrations', 'sso', 'hr-oversight', 'reports', 'data-management', 'support', 'coupons']
    );
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [viewMode, setViewMode] = useState('list'); 
    const [billingSubTab, setBillingSubTab] = useState('billing');

    // Core States
    const [companies, setCompanies] = useState([]);
    const [billingStats, setBillingStats] = useState({
        totalMRR: 0, totalRevenue: 0, totalARR: 0,
        planCounts: {}, churned: 0, totalActive: 0,
        ledger: [], trend: [],
    });
    const [users, setUsers] = useState([]);

    const [tickets, setTickets] = useState([]);
    const [settings, setSettings] = useState(null);
    const [teamMembers, setTeamMembers] = useState([]);
const [loadingTeam, setLoadingTeam] = useState(false);

const [teamForm, setTeamForm] = useState({
    name: '',
    email: '',
    password: '',
    subRole: 'Owner',
    twoFactorEnabled: false
});

const [isTeamLogsModalOpen, setIsTeamLogsModalOpen] = useState(false);
const [teamLogs, setTeamLogs] = useState({ name: '', loginHistory: [], activityLogs: [] });
const [loadingTeamLogs, setLoadingTeamLogs] = useState(false);

const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
    
    // Loading States
    const [loadingCompanies, setLoadingCompanies] = useState(true);
    const [loadingBilling, setLoadingBilling] = useState(false);
    const [loadingUsers, setLoadingUsers] = useState(false);

    const [loadingTickets, setLoadingTickets] = useState(false);
    const [loadingSettings, setLoadingSettings] = useState(false);
    const [savingSettings, setSavingSettings] = useState(false);
    const [isEditTeamMode, setIsEditTeamMode] = useState(false); 
    const [selectedTeamMemberId, setSelectedTeamMemberId] = useState(null); 
    const [isDeleteTeamModalOpen, setIsDeleteTeamModalOpen] = useState(false); 
    const [ssoAnalytics, setSsoAnalytics] = useState(null);
    const [ssoLogs, setSsoLogs] = useState([]);
    const [loadingSso, setLoadingSso] = useState(false); 
    const [teamMemberToDelete, setTeamMemberToDelete] = useState(null);
    const [reportData, setReportData] = useState([]);
    const [selectedReportType, setSelectedReportType] = useState('growth');
    const [scheduledReports, setScheduledReports] = useState([]);
    const [newSchedule, setNewSchedule] = useState({ reportType: 'growth', frequency: 'monthly', recipients: '', format: 'excel' });
    const [isReportLoading, setIsReportLoading] = useState(false);
    // Analytics
    const [analyticsData, setAnalyticsData] = useState(null);
    const [loadingAnalytics, setLoadingAnalytics] = useState(false);
    const [analyticsSubTab, setAnalyticsSubTab] = useState('companies');
    // Category 2 States
    const [slackUrl, setSlackUrl] = useState('');
    const [teamsUrl, setTeamsUrl] = useState('');
    const [waToken, setWaToken] = useState('');
    const [waPhoneId, setWaPhoneId] = useState('');

    // 📁  Modal States
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [selectedCompanyId, setSelectedCompanyId] = useState(null);
    const [logoFile, setLogoFile] = useState(null); 
    const [selectedCompanyDetails, setSelectedCompanyDetails] = useState(null);
    const [selectedStatusFilter, setSelectedStatusFilter] = useState('All');
    const [confirmModal, setConfirmModal] = useState({ isOpen: false, company: null, action: '' });

    // 👥 Global User Directory States
    const [userSearchQuery, setUserSearchQuery] = useState('');
    const [userRoleFilter, setUserRoleFilter] = useState('All');
    const [userStatusFilter, setUserStatusFilter] = useState('All');
    const [userCompanyFilter, setUserCompanyFilter] = useState('All');
    const [userDateFilter, setUserDateFilter] = useState('All');
    const [selectedIpCompanyId, setSelectedIpCompanyId] = useState('');
    const [ipWhitelistText, setIpWhitelistText] = useState('');
    const [savingIpWhitelist, setSavingIpWhitelist] = useState(false);
    const [selectedUserIds, setSelectedUserIds] = useState([]);
    const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);
    const [selectedUserLogs, setSelectedUserLogs] = useState(null);
    const [isMergeModalOpen, setIsMergeModalOpen] = useState(false);
    const [mergePrimaryId, setMergePrimaryId] = useState('');
    const [mergeDuplicateId, setMergeDuplicateId] = useState('');
    const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState(false);
    const [resetPasswordUserId, setResetPasswordUserId] = useState(null);
    const [resetPasswordValue, setResetPasswordValue] = useState('');
    const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);

    // ── DATA MANAGEMENT STATE ──
    const [storageMetrics, setStorageMetrics] = useState([]);
    const [sourcePlatform, setSourcePlatform] = useState('standard');
    const [selectedFile, setSelectedFile] = useState(null);
    const [isImporting, setIsImporting] = useState(false);
    const [importStatus, setImportStatus] = useState({ success: null, message: '' });
    const [retentionDays, setRetentionDays] = useState(30);
    const [policyMessage, setPolicyMessage] = useState('');
    const [purgeLoading, setPurgeLoading] = useState(false);
    const [exportFormat, setExportFormat] = useState('excel');
    const [dbHealth, setDbHealth] = useState(null);
    const [backups, setBackups] = useState([]);
    const [isBackupLoading, setIsBackupLoading] = useState(false);

    // Fetch Database Health & Backups are handled in the consolidated effect.
    const handleCreateBackup = async () => {
        setIsBackupLoading(true);
        try {
            const res = await fetch('/api/data-management/backup', { method: 'POST' });
            const data = await res.json();
            if (data.success) {
                setBackups(data.backups);
                toast("Backup Created!");
            }
        } catch (e) { console.error(e); }
        finally { setIsBackupLoading(false); }
    };

    const handleRestoreBackup = async (id) => {
        if(!window.confirm(`WARNING: Restore DB to snapshot ${id}?`)) return;
        try {
            const res = await fetch('/api/data-management/restore', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ backupId: id })
            });
            const data = await res.json();
            toast(data.message || "Restored successfully");
        } catch (e) { console.error(e); }
    };

    const [hrOversightData, setHrOversightData] = useState([]);
    const [hrSummary, setHrSummary] = useState({ totalPlatformPayroll: 0, totalPlatformCandidates: 0, flaggedCompaniesCount: 0, attendanceRate: 0, leavePending: 0, performanceMetrics: 0, trainingCompletion: 0 });
    const [isHrLoading, setIsHrLoading] = useState(false);
    const [chartTrendsData, setChartTrendsData] = useState([]);


    const [formData, setFormData] = useState({
        companyName: '', adminEmail: '', password: '', name: '', phone: '', alternatePhone: '',
        companyType: 'Startup', industryType: 'IT', companySize: '1-10', website: '', companyStartDate: '', establishedYear: '',
        gstNumber: '', panNumber: '', tanNumber: '', regNumber: '',
        address: '', branchAddresses: '', city: '', state: '', country: 'India', pinCode: '',
        linkedIn: '', facebook: '', twitter: '',
        subscriptionPlan: 'Free Trial',
        financialYear: 'Apr-Mar', workingDays: 'Mon-Fri', workingHours: '9 AM - 6 PM', timeZone: 'IST', currency: 'INR', dateFormat: 'DD/MM/YYYY', language: 'English',
        smtpHost: '', smtpPort: '587', smtpUser: '', smtpPass: ''
    });

    // ==========================================
    // 💳 SUBSCRIPTION PLANS CORE STATE & HANDLERS
    // ==========================================
    const [plans, setPlans] = useState([]);
    const [broadcasts, setBroadcasts] = useState([]);
    const [loadingBroadcasts, setLoadingBroadcasts] = useState(false);
    const [sendingBroadcast, setSendingBroadcast] = useState(false);
    const [broadcastForm, setBroadcastForm] = useState({
        title: '',
        message: '',
        priority: 'Standard',
        targetAudience: 'All',
        channels: { email: true, sms: false, inApp: true },
        scheduledAt: ''
    });
    const [loadingPlans, setLoadingPlans] = useState(false);
    const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
    const [isEditPlanMode, setIsEditPlanMode] = useState(false);
    const [selectedPlanId, setSelectedPlanId] = useState(null);
    const [planForm, setPlanForm] = useState({
        name: '',
        priceMonthly: 0,
        priceYearly: 0,
        maxEmployees: 50,
        maxHrUsers: 3,
        maxDepartments: 10,
        storageLimitGB: 10,
        modules: {
            globalChat: false,
            announcement: false,
            asset: false,
            recruitment: false,
            compliance: false,
            training: false,
            projects: false,
            documents: false,
            expense: false,
            performance: false
        },
        isPopular: false,
        isRecommended: false,
        yearlyDiscountPercent: 20,
        status: 'Active'
    });

    const fetchPlans = async () => {
        setLoadingPlans(true);
        try {
            const res = await fetch('/api/superadmin/plans', { headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` } });
            const data = await res.json();
            if (res.ok && data.success) {
                setPlans(data.plans);
            }
        } catch (err) {
            console.error("Error fetching plans:", err);
        } finally {
            setLoadingPlans(false);
        }
    };

    const handlePlanSubmit = async (e) => {
        e.preventDefault();
        const url = isEditPlanMode ? `/api/superadmin/plans/${selectedPlanId}` : '/api/superadmin/plans';
        const method = isEditPlanMode ? 'PUT' : 'POST';

        try {
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(planForm)
            });
            const data = await res.json();
            if (res.ok && data.success) {
                toast(isEditPlanMode ? "Plan updated successfully!" : "Plan created successfully!");
                setIsPlanModalOpen(false);
                setPlanForm({
                    name: '', priceMonthly: 0, priceYearly: 0, maxEmployees: 50, maxHrUsers: 3, maxDepartments: 10, storageLimitGB: 10,
                    modules: { attendance: true, leave: true, payroll: false, performance: false, recruitment: false, training: false, asset: false, expense: false, documents: false, chat: false },
                    isPopular: false, isRecommended: false, yearlyDiscountPercent: 20, status: 'Active'
                });
                fetchPlans();
            } else {
                toast(data.message || "Operation failed");
            }
        } catch (err) {
            toast("Error processing plan data");
        }
    };

    const handlePlanDelete = async (id) => {
        if (!window.confirm("Are you sure you want to permanently delete this plan?")) return;
        try {
            const res = await fetch(`/api/superadmin/plans/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (res.ok && data.success) {
                toast("Plan deleted successfully!");
                fetchPlans();
            } else {
                toast(data.message || "Failed to delete plan");
            }
        } catch (err) {
            toast("Error deleting plan");
        }
    };

    const openEditPlanModal = (plan) => {
        setIsEditPlanMode(true);
        setSelectedPlanId(plan._id);
        setPlanForm({
            name: plan.name,
            priceMonthly: plan.priceMonthly,
            priceYearly: plan.priceYearly,
            maxEmployees: plan.maxEmployees,
            maxHrUsers: plan.maxHrUsers,
            maxDepartments: plan.maxDepartments,
            storageLimitGB: plan.storageLimitGB,
            modules: {
                globalChat: plan.modules?.globalChat ?? false,
                announcement: plan.modules?.announcement ?? false,
                asset: plan.modules?.asset ?? false,
                recruitment: plan.modules?.recruitment ?? false,
                compliance: plan.modules?.compliance ?? false,
                training: plan.modules?.training ?? false,
                projects: plan.modules?.projects ?? false,
                documents: plan.modules?.documents ?? false,
                expense: plan.modules?.expense ?? false,
                performance: plan.modules?.performance ?? false
            },
            isPopular: plan.isPopular ?? false,
            isRecommended: plan.isRecommended ?? false,
            yearlyDiscountPercent: plan.yearlyDiscountPercent ?? 20,
            status: plan.status ?? 'Active'
        });
        setIsPlanModalOpen(true);
    };

    useEffect(() => {
        if (location.hash === '#approvals') {
            setActiveTab('companies');
            setSelectedStatusFilter('Pending Approval');
        }
    }, [location.hash, setActiveTab, setSelectedStatusFilter]);

    // ─── SINGLE CONSOLIDATED TAB-CHANGE EFFECT ──────────────────────────────
    // All data fetching triggered by activeTab lives here in ONE effect.
    useEffect(() => {
        // Redirect/map old individual billing tabs to the new consolidated tab
        if (activeTab === 'billing' || activeTab === 'plans' || activeTab === 'coupons') {
            setBillingSubTab(activeTab);
            setActiveTab('billing-revenue');
            return;
        }

        const promises = [];

        // Core tabs
        if (activeTab === 'companies' || activeTab === 'analytics') {
            promises.push(fetchCompanies());
            promises.push(fetchBillingStats());
            if (activeTab === 'analytics') {
                promises.push(fetchUsers());
                promises.push(fetchPlans());
                promises.push(fetchAnalyticsData());
            }
        } else if (activeTab === 'billing-revenue') {
            promises.push(fetchBillingStats());
            promises.push(fetchCompanies());
            promises.push(fetchPlans());
        } else if (activeTab === 'users') {
            promises.push(fetchUsers());
        } else if (activeTab === 'support') {
            promises.push(fetchTickets());
        } else if (activeTab === 'settings') {
            promises.push(fetchSettings());
        } else if (activeTab === 'team') {
            promises.push(fetchTeamMembers());
        } else if (activeTab === 'sso') {
            promises.push(fetchSsoData());
            promises.push(fetchSettings());
        } else if (activeTab === 'broadcast') {
            promises.push(fetchBroadcasts());
        } else if (activeTab === 'integrations') {
            promises.push(fetchIntegrationSettings());
        } else if (activeTab === 'data-management') {
            // Storage usage
            const p1 = fetch('/api/data-management/storage-usage')
                .then(res => res.json())
                .then(resData => { if (resData.success) setStorageMetrics(resData.data); })
                .catch(err => console.error('Storage load error:', err));
            // Retention policy
            const p2 = fetch('/api/data-management/retention-policy')
                .then(res => res.json())
                .then(data => { if (data.success) setRetentionDays(data.retentionDays); })
                .catch(err => console.error('Retention fetch fault:', err));
            // DB Health
            const p3 = fetch('/api/data-management/db-health')
                .then(r=>r.json()).then(d=>{if(d.success)setDbHealth(d.health)}).catch(e=>console.error(e));
            // Backups
            const p4 = fetch('/api/data-management/backups')
                .then(r=>r.json()).then(d=>{if(d.success)setBackups(d.backups)}).catch(e=>console.error(e));
            promises.push(p1, p2, p3, p4);
        } else if (activeTab === 'hr-oversight') {
            setIsHrLoading(true);
            // Global HR summary
            const p1 = fetch('/api/hr-oversight/global-summary')
                .then(res => res.json())
                .then(resData => {
                    if (resData && resData.data) {
                        setHrOversightData(resData.data);
                        setHrSummary(resData.summary);
                    } else if (Array.isArray(resData)) {
                        setHrOversightData(resData);
                    }
                })
                .catch(err => console.error('HR Oversight payload map error:', err))
                .finally(() => setIsHrLoading(false));
            // Monthly chart trends
            const p2 = fetch('/api/hr-oversight/monthly-trends')
                .then(res => res.json())
                .then(resData => { if (resData.success) setChartTrendsData(resData.trends); })
                .catch(err => console.error('Charts data loading error:', err));
            promises.push(p1, p2);
        } else if (activeTab === 'reports') {
            const p1 = fetch('/api/reports/scheduled-jobs')
                .then(res => res.json())
                .then(data => { if (data.success) setScheduledReports(data.data); })
                .catch(err => console.error(err));
            promises.push(p1);
        }

        Promise.allSettled(promises).then(() => {
            setIsInitialLoading(false);
        });
    }, [activeTab]);



    // ==========================================
    // 📡 API FETCHERS
    // ==========================================
    const fetchCompanies = async () => {
        setLoadingCompanies(true);
        try {
            let backendCompanies = [];
            try { 
                const res = await fetch('/api/superadmin/companies', { headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` } }); 
                if (res.ok) {
                    backendCompanies = await res.json();
                }
            } catch (e) {
                console.error("Backend fetch failed:", e);
            }
            const localCompanies = JSON.parse(localStorage.getItem('registered_companies') || '[]');
            const localMap = new Map();
            localCompanies.forEach(c => localMap.set(c.email || c.adminEmail || c._id, c));
            backendCompanies.forEach(c => localMap.set(c.adminEmail || c.email || c._id, c));
            setCompanies(Array.from(localMap.values()));
        } finally { setLoadingCompanies(false); }
    };

     const handleStatusChange = async (id, newStatus) => {
        if (newStatus === 'Blacklisted' && !window.confirm("WARNING: Blacklist this company?")) return;
        
        if (id.startsWith('comp_')) {
            const localCompanies = JSON.parse(localStorage.getItem('registered_companies') || '[]');
            const updatedCompanies = localCompanies.map(c => c._id === id ? { ...c, status: newStatus } : c);
            localStorage.setItem('registered_companies', JSON.stringify(updatedCompanies));
            fetchCompanies();
            fetchBillingStats();
            return;
        }

        try { 
            const res = await fetch(`/api/superadmin/companies/${id}/status`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: newStatus }) });
            const data = await res.json();
            if (res.ok) { 
                toast(data.message || `Company status updated to ${newStatus} successfully!`);
                fetchCompanies(); 
                fetchBillingStats(); 
            } else {
                toast(data.message || "Status update failed!");
            }
        } catch (error) { toast("Status update failed!"); }
    };

    const handleConfirmAction = async () => {
        const { company, action } = confirmModal;
        if (!company) return;
        setConfirmModal({ isOpen: false, company: null, action: '' });
        
        if (company._id.startsWith('comp_')) {
            const localCompanies = JSON.parse(localStorage.getItem('registered_companies') || '[]');
            const updatedCompanies = localCompanies.map(c => c._id === company._id ? { ...c, status: action } : c);
            localStorage.setItem('registered_companies', JSON.stringify(updatedCompanies));
            fetchCompanies();
            fetchBillingStats();
            return;
        }

        try {
            const res = await fetch(`/api/superadmin/companies/${company._id}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: action })
            });
            const data = await res.json();
            if (res.ok) {
                toast(data.message || `Status updated to ${action} successfully!`);
                fetchCompanies();
                fetchBillingStats();
            } else {
                toast(data.message || "Status update failed!");
            }
        } catch (error) {
            toast("Status update failed!");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("CRITICAL: This will permanently delete the company instance. Proceed?")) return;
        
        if (id.startsWith('comp_')) {
            const localCompanies = JSON.parse(localStorage.getItem('registered_companies') || '[]');
            const updatedCompanies = localCompanies.filter(c => c._id !== id);
            localStorage.setItem('registered_companies', JSON.stringify(updatedCompanies));
            fetchCompanies();
            fetchBillingStats();
            return;
        }

        try { const res = await fetch(`/api/superadmin/companies/${id}`, { method: 'DELETE' });
            if (res.ok) { fetchCompanies(); fetchBillingStats(); } } catch (error) { toast("Delete failed!"); }
    };

    // 👥 User Actions
    const handleUserResetPassword = async (userId, newPassword) => {
        try {
            const res = await fetch(`/api/superadmin/users/${userId}/reset-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ newPassword })
            });
            const data = await res.json();
            toast(data.message || "Password updated!");
            setIsResetPasswordModalOpen(false);
            setResetPasswordValue('');
            fetchUsers();
        } catch (error) {
            toast("Failed to reset password.");
        }
    };

    const handleUserStatusChange = async (userId, status) => {
        try {
            const res = await fetch(`/api/superadmin/users/${userId}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status })
            });
            const data = await res.json();
            toast(data.message || "User status updated.");
            fetchUsers();
        } catch (error) {
            toast("Failed to update status.");
        }
    };

    const handleUserDelete = async (userId) => {
        if (!window.confirm("Are you sure you want to permanently delete this user account?")) return;
        try {
            const res = await fetch(`/api/superadmin/users/${userId}`, { method: 'DELETE' });
            const data = await res.json();
            toast(data.message || "User deleted.");
            fetchUsers();
        } catch (error) {
            toast("Failed to delete user.");
        }
    };

    const handleUserMerge = async () => {
        if (!mergePrimaryId || !mergeDuplicateId) {
            toast("Please specify both primary and duplicate user accounts.");
            return;
        }
        if (mergePrimaryId === mergeDuplicateId) {
            toast("Primary and duplicate user accounts cannot be the same.");
            return;
        }
        try {
            const res = await fetch('/api/superadmin/users/merge', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('authToken')}` },
                body: JSON.stringify({ primaryUserId: mergePrimaryId, duplicateUserId: mergeDuplicateId })
            });
            const data = await res.json();
            toast(data.message || "Accounts merged.");
            setIsMergeModalOpen(false);
            setMergePrimaryId('');
            setMergeDuplicateId('');
            fetchUsers();
        } catch (error) {
            toast("Failed to merge accounts.");
        }
    };

    const handleUserBulkDeactivate = async () => {
        if (selectedUserIds.length === 0) return;
        if (!window.confirm(`Deactivate all ${selectedUserIds.length} selected users?`)) return;
        try {
            const res = await fetch('/api/superadmin/users/bulk-deactivate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('authToken')}` },
                body: JSON.stringify({ userIds: selectedUserIds })
            });
            const data = await res.json();
            toast(data.message || "Users deactivated.");
            setSelectedUserIds([]);
            fetchUsers();
        } catch (error) {
            toast("Bulk deactivation failed.");
        }
    };

    const fetchUserLogs = async (userId) => {
        try {
            const res = await fetch(`/api/superadmin/users/${userId}/logs`);
            const data = await res.json();
            if (res.ok) {
                setSelectedUserLogs(data);
                setIsLogsModalOpen(true);
            } else {
                toast(data.message || "Failed to load logs.");
            }
        } catch (error) {
            toast("Failed to load logs.");
        }
    };

    const handleUserImpersonate = async (userId) => {
        try {
            const res = await fetch(`/api/superadmin/users/${userId}/impersonate`, { method: 'POST' });
            const data = await res.json();
            if (res.ok) {
                const currentToken = localStorage.getItem('authToken');
                if (currentToken) localStorage.setItem('superAdminAuthToken', currentToken);
                localStorage.setItem('authToken', data.token);
                localStorage.setItem('userRole', data.role);
                toast(`✅ Impersonation Successful!\nLogged in as ${data.name} (${data.role.toUpperCase()}).`);
                window.location.href = data.role === 'admin' ? '/admin/dashboard' : '/employee/dashboard';
            } else {
                toast(data.message || "Impersonation failed.");
            }
        } catch (error) {
            toast("Failed to impersonate user.");
        }
    };
    const fetchBillingStats = async () => {
        setLoadingBilling(true);
        try {
            const { data } = await fetchBillingStatsAPI();
            setBillingStats({
                totalMRR:    data.totalMRR    ?? data.totalRevenue ?? 0,
                totalRevenue:data.totalRevenue ?? 0,
                totalARR:    data.totalARR    ?? 0,
                planCounts:  data.planCounts  ?? {},
                churned:     data.churned     ?? 0,
                totalActive: data.totalActive ?? 0,
                ledger:      Array.isArray(data.ledger) ? data.ledger : [],
                trend:       Array.isArray(data.trend)  ? data.trend  : [],
            });
        } catch (error) {
            console.error('fetchBillingStats error:', error?.response?.data || error.message);
        } finally {
            setLoadingBilling(false);
        }
    };
    const fetchAnalyticsData = async () => {
        setLoadingAnalytics(true);
        try {
            const res = await fetch('/api/superadmin/dashboard-analytics', { headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` } });
            if (res.ok) {
                const data = await res.json();
                setAnalyticsData(data);
            }
        } catch (error) {
            console.error('fetchAnalyticsData error:', error);
        } finally {
            setLoadingAnalytics(false);
        }
    };
    const fetchUsers = async () => {
        setLoadingUsers(true);
        try { const res = await fetch('/api/superadmin/users', { headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` } }); if (res.ok) setUsers(await res.json()); } 
        catch (error) { console.error("Error fetching users:", error); } finally { setLoadingUsers(false); }
    };

    const fetchTickets = async () => {
        setLoadingTickets(true);
        try { const res = await fetch('/api/superadmin/tickets', { headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` } }); if (res.ok) setTickets(await res.json()); } 
        catch (error) { console.error("Error fetching tickets:", error); } finally { setLoadingTickets(false); }
    };
    const fetchSettings = async () => {
        setLoadingSettings(true);
        try { const res = await fetch('/api/superadmin/settings', { headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` } }); if (res.ok) setSettings(await res.json()); } 
        catch (error) { console.error("Error fetching settings:", error); } finally { setLoadingSettings(false); }
    };
    
    const handleSaveSettings = async () => {
        setSavingSettings(true);
        try {
            const res = await fetch('/api/superadmin/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('authToken')}` },
                body: JSON.stringify(settings)
            });
            const data = await res.json();
            if (res.ok) {
                toast("Settings saved successfully!");
                setIsSecurityModalOpen(false);
            } else {
                toast(data.message || "Failed to save settings.");
            }
        } catch (error) {
            toast("Error saving settings.");
        } finally {
            setSavingSettings(false);
        }
    };
    const fetchBroadcasts = async () => {
        setLoadingBroadcasts(true);
        try {
            const res = await fetch('/api/superadmin/announcements', { headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` } });
            if (res.ok) setBroadcasts(await res.json());
        } catch (error) {
            console.error("Error fetching broadcasts:", error);
        } finally {
            setLoadingBroadcasts(false);
        }
    };

    const handleSendBroadcast = async (e) => {
        e.preventDefault();
        setSendingBroadcast(true);
        try {
            const res = await fetch('/api/superadmin/announcements', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('authToken')}` },
                body: JSON.stringify(broadcastForm)
            });
            const data = await res.json();
            if (res.ok) {
                toast(data.message || "Broadcast dispatched successfully!");
                setBroadcastForm({
                    title: '',
                    message: '',
                    priority: 'Standard',
                    targetAudience: 'All',
                    channels: { email: true, sms: false, inApp: true },
                    scheduledAt: ''
                });
                fetchBroadcasts();
            } else {
                toast(data.message || "Failed to dispatch broadcast");
            }
        } catch (error) {
            toast("Connection error during broadcast dispatch.");
        } finally {
            setSendingBroadcast(false);
        }
    };
    const fetchSsoData = async () => {
        setLoadingSso(true);
        try {
            const resAnalytics = await fetch('/api/superadmin/sso-analytics', { headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` } });
            if (resAnalytics.ok) {
                setSsoAnalytics(await resAnalytics.json());
            }
            const resLogs = await fetch('/api/superadmin/sso-logs', { headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` } });
            if (resLogs.ok) {
                setSsoLogs(await resLogs.json());
            }
        } catch (error) {
            console.error("Error fetching SSO data:", error);
        } finally {
            setLoadingSso(false);
        }
    };
    // ==========================================
    // âš¡ ACTION HANDLERS
    // ==========================================
    const fetchTeamMembers = async () => {

    setLoadingTeam(true);

    try {

        const res = await fetch('/api/super-admin/team/all');

        const data = await res.json();

        if (res.ok) {
            setTeamMembers(data.data);
        }

    } catch (error) {

        console.error("Error fetching team members:", error);

    } finally {

        setLoadingTeam(false);
    }
};

// 📄Å  Report Data Fetch Karne Ke Liye
const fetchReportMetrics = async (type) => {
    setIsReportLoading(true);
    setSelectedReportType(type);
    try {
        const res = await fetch(`/api/reports/platform-metrics?type=${type}`);
        
        // अगर API 404 या 500 error देती है, तो पहले ही रोक देदें
        if (!res.ok) {
            toast(`Backend Error: Route not found or server error (${res.status})`);
            setIsReportLoading(false);
            return;
        }

        const result = await res.json();
        
        // चेक करेंदें ¤•¤Â¿ success true है और data खाली (empty) नहीं है
        if (result.success && result.data && result.data.length > 0) {
            setReportData(result.data);
        } else {
            toast(result.message || "No data available for this report.");
            setReportData([]); // Data खाली करें देदें
        }
    } catch (error) {
        console.error("Fetch error:", error);
        toast("Error connecting to server. Is the backend running?");
    } finally {
        setIsReportLoading(false);
    }
};

const handleScheduleReport = async (e) => {
    e.preventDefault();
    try {
        const res = await fetch('/api/reports/schedule', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newSchedule)
        });
        const data = await res.json();
        if (data.success) {
            toast('Report schedule activated successfully!');
            fetch('/api/reports/scheduled-jobs').then(r=>r.json()).then(d=>{if(d.success) setScheduledReports(d.data);});
            setNewSchedule({ reportType: 'growth', frequency: 'monthly', recipients: '', format: 'excel' });
        } else {
            toast(data.message || 'Failed to schedule');
        }
    } catch (err) {
        console.error(err);
        toast('Error scheduling report');
    }
};

// 📄Â¥ Native CSV Downloader Engine (Time-Saving & Lightweight)
const downloadCSVReport = () => {
    if (!reportData || reportData.length === 0) {
        toast("No data available to export!");
        return;
    }

    
    const headers = Object.keys(reportData[0]).join(",");
    
    const rows = reportData.map(row => 
        Object.values(row).map(value => `"${value}"`).join(",")
    );

    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Platform_${selectedReportType}_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

// 📄Â¥ 1. PDF Report Downloader Engine (Using existing jsPDF + autoTable)
    const downloadPDFReport = () => {
        if (!reportData || reportData.length === 0) {
            toast("No data available to export PDF!");
            return;
        }

        const doc = new jsPDF();
        doc.setFontSize(18); 
        doc.setTextColor(30, 27, 75); // Dark Indigo
        doc.text(`Platform Metrics Report - ${selectedReportType.toUpperCase()}`, 14, 20);
        
        doc.setFontSize(10); 
        doc.setTextColor(100); 
        doc.text(`Generated On: ${new Date().toLocaleString()}`, 14, 28);

        // Extracting Dynamic Headers and Rows
        const headers = [Object.keys(reportData[0])];
        const rows = reportData.map(row => Object.values(row));

        autoTable(doc, {
            startY: 35,
            head: headers,
            body: rows,
            theme: 'grid',
            headStyles: { fillColor: [79, 70, 229] }, // Indigo Head
            styles: { fontSize: 10, cellPadding: 3 }
        });

        doc.save(`Platform_${selectedReportType}_Report_${new Date().toISOString().split('T')[0]}.pdf`);
    };

    // 📄Â¥ 2. Excel Report Downloader Engine (Native XML/XLS Data Injector)
    const downloadExcelReport = () => {
        if (!reportData || reportData.length === 0) {
            toast("No data available to export Excel!");
            return;
        }

        const headers = Object.keys(reportData[0]);
        
        // Creating XML components for clean Excel parsing
        let excelTemplate = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">`;
        excelTemplate += `<head><meta charset="UTF-8"></head><body>`;
        excelTemplate += `<table border="1px"><tr style="background-color: #4f46e5; color: white; font-weight: bold;">`;
        
        // Append Headers
        headers.forEach(header => {
            excelTemplate += `<th>${header}</th>`;
        });
        excelTemplate += `</tr>`;

        // Append Rows
        reportData.forEach(row => {
            excelTemplate += `<tr>`;
            Object.values(row).forEach(val => {
                excelTemplate += `<td>${val}</td>`;
            });
            excelTemplate += `</tr>`;
        });

        excelTemplate += `</table></body></html>`;

        const dataType = 'application/vnd.ms-excel';
        const blob = new Blob([excelTemplate], { type: dataType });
        const dataUrl = URL.createObjectURL(blob);
        
        const link = document.createElement("a");
        link.setAttribute("href", dataUrl);
        link.setAttribute("download", `Platform_${selectedReportType}_Report_${new Date().toISOString().split('T')[0]}.xls`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // 📁”Å’ API & Integration States
    const [integrationConfig, setIntegrationConfig] = useState(null);
    const [isIntegrationLoading, setIsIntegrationLoading] = useState(false);
    const [webhookInput, setWebhookInput] = useState('');
    const [showApiKey, setShowApiKey] = useState(false);
    
    // NOTE: Kyunki ye Super Admin panel hai, aap yahan testing ke liye ek default ID bhej sakte ho 
    // ya fir companies list me se select ki hui company ki ID dynamic pass kar sakte ho.
    const selectedCompanyIdForDev = "SYSTEM_SUPERADMIN_GLOBAL_NODE"; 

    const fetchIntegrationSettings = async () => {
        setIsIntegrationLoading(true);
        try {
            const res = await fetch(`/api/integrations/config?companyId=${selectedCompanyIdForDev}`);
            // Non-2xx (e.g. 500) — don't alert, just log. An toast() here blocks the
            // entire browser UI thread until dismissed, which looks like a total freeze.
            if (!res.ok) {
                console.error(`[Integrations] API returned ${res.status} — skipping load.`);
                return;
            }
            const result = await res.json();
            if (result.success) {
                setIntegrationConfig(result.data);
                setWebhookInput(result.data.webhookUrl || '');
            }
        } catch (error) {
            // Network / parse error — log only, never alert.
            console.error('[Integrations] fetchIntegrationSettings failed:', error);
        } finally {
            // Always clear the loading flag so no spinner/overlay is ever stuck.
            setIsIntegrationLoading(false);
        }
    };

    const handleRegenerateKey = async () => {
        if (!window.confirm("⚠️ WARNING: Regenerating this API key will break live integrations instantly. Continue?")) return;
        try {
            const res = await fetch('/api/integrations/regenerate-key', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ companyId: selectedCompanyIdForDev })
            });
            const result = await res.json();
            if (result.success) {
                setIntegrationConfig(result.data);
                toast("✅ API Credentials rotated safely.");
            }
        } catch (e) { toast("API rotation error"); }
    };

    const handleSaveWebhook = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/integrations/update-webhook', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ companyId: selectedCompanyIdForDev, webhookUrl: webhookInput })
            });
            const result = await res.json();
            if (result.success) {
                setIntegrationConfig(result.data);
                toast("🌐 Webhook routing endpoint deployed successfully.");
            }
        } catch (e) { toast("Webhook save failure"); }
    };

    // 📄Â£ Category 2: Save Slack, Teams & WhatsApp Notification Nodes
    const handleSaveChannels = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/integrations/update-channels', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    companyId: selectedCompanyIdForDev, 
                    slackWebhookUrl: slackUrl, 
                    teamsWebhookUrl: teamsUrl, 
                    whatsappApiToken: waToken, 
                    whatsappPhoneNumberId: waPhoneId 
                })
            });
            const result = await res.json();
            if (result.success) {
                setIntegrationConfig(result.data);
                toast("📄Â£ Notification dispatch matrix deployed safely.");
            }
        } catch (e) { toast("Channel update failed"); }
    };

    const handleBulkImport = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
        toast("Please select an Excel or CSV file first!");
        return;
    }

    setIsImporting(true);
    setImportStatus({ success: null, message: "" });

    // Multipart form data append karein backend requirement ke mutabik
    const formData = new FormData();
    formData.append('datasheet', selectedFile);
    formData.append('sourcePlatform', sourcePlatform);

    try {
        const response = await fetch('/api/data-management/bulk-import', {
            method: 'POST',
            body: formData, // Headers automatic set ho jayenge boundary ke sath
        });

        const data = await response.json();

        if (data.success) {
            setImportStatus({ success: true, message: data.message });
            setSelectedFile(null); // File clear kar dein
            
            // Refresh storage indicators if you want
            if (typeof fetchStorageMetrics === 'function') fetchStorageMetrics();
        } else {
            setImportStatus({ success: false, message: data.message || "Import failed." });
        }
    } catch (error) {
        console.error("Import client side fault:", error);
        setImportStatus({ success: false, message: "Server connection timed out or network error." });
    } finally {
        setIsImporting(false);
    }
};

const handleUpdatePolicy = async (e) => {
    e.preventDefault();
    try {
        const response = await fetch('/api/data-management/retention-policy/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ retentionDays })
        });
        const data = await response.json();
        if(data.success) {
            setPolicyMessage(`✅ Policy Saved: Maximum log bounds set to ${retentionDays} days.`);
            setTimeout(() => setPolicyMessage(""), 4000);
        }
    } catch (err) { toast("Failed to deploy policy bounds matrix."); }
};

const handleImmediatePurge = async () => {
    if(!confirm("⚠️ WARNING: This will permanently scrub and wipe hard-deleted data from database blocks. Continue?")) return;
    setPurgeLoading(true);
    try {
        const response = await fetch('/api/data-management/purge-now', { method: 'POST' });
        const data = await response.json();
        if(data.success) toast(data.message);
    } catch (err) { toast("Purge script interrupted."); }
    finally { setPurgeLoading(false); }
};

    // ==========================================
    // ⚡ ACTION HANDLERS
    // ==========================================
    const handleAddTeamMember = async (e) => {
    e.preventDefault();
    
    const url = isEditTeamMode 
        ? `/api/super-admin/team/update/${selectedTeamMemberId}` 
        : '/api/super-admin/team/add';
    const method = isEditTeamMode ? 'PUT' : 'POST';

    try {
        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(teamForm)
        });

        const data = await res.json();

        if (res.ok) {
            toast(isEditTeamMode ? "✅ Team Member Updated" : "✅ Team Member Added");
            setIsTeamModalOpen(false);
            setIsEditTeamMode(false);
            setSelectedTeamMemberId(null);
            setTeamForm({ name: '', email: '', password: '', subRole: 'Owner', twoFactorEnabled: false });
            fetchTeamMembers();
        } else {
            toast(data.message || "Operation failed");
        }
    } catch (error) {
        toast("Server Error");
    }
};

const openEditTeamModal = (member) => {
    setIsEditTeamMode(true);
    setSelectedTeamMemberId(member._id);
    setTeamForm({
        name: member.name || '',
        email: member.email || '',
        password: '',
        subRole: member.subRole || 'Owner',
        twoFactorEnabled: member.twoFactorEnabled || false
    });
    setIsTeamModalOpen(true);
};

const openTeamLogsModal = async (memberId) => {
    setIsTeamLogsModalOpen(true);
    setLoadingTeamLogs(true);
    try {
        const res = await fetch(`/api/super-admin/team/logs/${memberId}`);
        const data = await res.json();
        if (data.success) {
            setTeamLogs(data.data);
        } else {
            toast(data.message || "Failed to fetch logs");
        }
    } catch (e) {
        console.error(e);
        toast("Error fetching logs");
    } finally {
        setLoadingTeamLogs(false);
    }
};

const triggerDeleteTeamConfirm = (member) => {
    setTeamMemberToDelete(member);
    setIsDeleteTeamModalOpen(true);
};

const handleDeleteTeamMember = async () => {
    if (!teamMemberToDelete) return;
    try {
        const res = await fetch(`/api/super-admin/team/delete/${teamMemberToDelete._id}`, {
            method: 'DELETE'
        });
        if (res.ok) {
            toast("📁 Remove Team Member Complete");
            setIsDeleteTeamModalOpen(false);
            setTeamMemberToDelete(null);
            fetchTeamMembers();
        } else {
            const data = await res.json();
            toast(data.message || "Delete failed");
        }
    } catch (error) {
        toast("Server Error");
    }
};
    
    
const handleFormSubmit = async (e) => {
    e.preventDefault();
    const data = new FormData();
    Object.keys(formData).forEach(key => { data.append(key, formData[key]); });
    if (logoFile) data.append('logo', logoFile);

    const url = isEditMode ? `/api/superadmin/companies/${selectedCompanyId}` : '/api/superadmin/companies';
    const method = isEditMode ? 'PUT' : 'POST';

    try {
        const res = await fetch(url, { method, body: data });
        const responseData = await res.json();
        if (res.ok) {
            setIsModalOpen(false); setIsEditMode(false); setSelectedCompanyId(null); setLogoFile(null);
            setFormData({
                companyName: '', adminEmail: '', password: '', name: '', phone: '', alternatePhone: '',
                companyType: 'Startup', industryType: 'IT', companySize: '1-10', website: '', companyStartDate: '', establishedYear: '',
                gstNumber: '', panNumber: '', tanNumber: '', regNumber: '',
                address: '', branchAddresses: '', city: '', state: '', country: 'India', pinCode: '',
                linkedIn: '', facebook: '', twitter: '',
                subscriptionPlan: 'Free Trial',
                financialYear: 'Apr-Mar', workingDays: 'Mon-Fri', workingHours: '9 AM - 6 PM', timeZone: 'IST', currency: 'INR', dateFormat: 'DD/MM/YYYY', language: 'English',
                smtpHost: '', smtpPort: '587', smtpUser: '', smtpPass: ''
            });
            fetchCompanies();
            fetchBillingStats();
        } else toast(responseData.message || "Operation failed");
    } catch (error) { toast("Server processing error!"); }
};


    const openEditModal = (comp) => {
        setIsEditMode(true); setSelectedCompanyId(comp._id);
        setFormData({
            companyName: comp.companyName || '',
            adminEmail: comp.adminEmail || '',
            password: '',
            name: comp.name || '',
            phone: comp.phone || '',
            alternatePhone: comp.alternatePhone || '',
            companyType: comp.companyType || 'Startup',
            industryType: comp.industryType || 'IT',
            companySize: comp.companySize || '1-10',
            website: comp.website || '',
            companyStartDate: comp.companyStartDate ? new Date(comp.companyStartDate).toISOString().split('T')[0] : '',
            establishedYear: comp.establishedYear || '',
            gstNumber: comp.gstNumber || '',
            panNumber: comp.panNumber || '',
            tanNumber: comp.tanNumber || '',
            regNumber: comp.regNumber || '',
            address: comp.address || '',
            branchAddresses: comp.branchAddresses || '',
            city: comp.city || '',
            state: comp.state || '',
            country: comp.country || 'India',
            pinCode: comp.pinCode || '',
            linkedIn: comp.linkedIn || '',
            facebook: comp.facebook || '',
            twitter: comp.twitter || '',
            subscriptionPlan: comp.subscriptionPlan || 'Free Trial',
            financialYear: comp.financialYear || 'Apr-Mar',
            workingDays: comp.workingDays || 'Mon-Fri',
            workingHours: comp.workingHours || '9 AM - 6 PM',
            timeZone: comp.timeZone || 'IST',
            currency: comp.currency || 'INR',
            dateFormat: comp.dateFormat || 'DD/MM/YYYY',
            language: comp.language || 'English',
            smtpHost: comp.smtpHost || '',
            smtpPort: comp.smtpPort || '587',
            smtpUser: comp.smtpUser || '',
            smtpPass: comp.smtpPass || ''
        });
        setIsModalOpen(true);
    };

   
    
    const handleImpersonate = async (id, companyName) => {
        if (!window.confirm(`⚠️ WARNING: Are you sure you want to securely log in as the HR Admin of ${companyName}?`)) return;
        try {
            const res = await fetch(`/api/superadmin/companies/${id}/impersonate`, { method: 'POST' });
            const data = await res.json();
            if (res.ok) {
                const currentToken = localStorage.getItem('authToken');
                if (currentToken) localStorage.setItem('superAdminAuthToken', currentToken);
                localStorage.setItem('authToken', data.token);
                localStorage.setItem('userRole', data.role);
                toast(`✅ Access Granted!\nRedirecting to ${companyName} HR Dashboard...`);
                navigate('/admin/Profile');
            } else { toast(data.message || "Impersonation Failed!"); }
        } catch (error) { toast("Network Error during impersonation."); }
    };

    const handleGenerateInvoice = (comp) => {
        const doc = new jsPDF();
        doc.setFontSize(22); doc.setTextColor(79, 70, 229); doc.text("SaaS Enterprise Platform", 14, 20);
        doc.setFontSize(10); doc.setTextColor(100); doc.text("TAX INVOICE", 14, 30); doc.text(`Invoice Number: INV-${Math.floor(Math.random() * 900000) + 100000}`, 14, 36); doc.text(`Billing Date: ${new Date().toLocaleDateString()}`, 14, 42);
        doc.setFontSize(12); doc.setTextColor(0); doc.text("Billed To:", 14, 55);
        doc.setFontSize(10); doc.setTextColor(100); doc.text(`Company: ${comp.companyName}`, 14, 62); doc.text(`Email: ${comp.adminEmail}`, 14, 68); doc.text(`GSTIN: ${comp.gstNumber || 'Unregistered Entity'}`, 14, 74);
        
        let basePrice = 0;
        if(comp.subscriptionPlan === 'Starter') basePrice = 999;
        if(comp.subscriptionPlan === 'Business') basePrice = 2499;
        if(comp.subscriptionPlan === 'Enterprise') basePrice = 4999;
        
        const gstAmount = basePrice * 0.18; const totalAmount = basePrice + gstAmount;


        // 📄Å  NAYA SAFE AUTOTABLE CODE
        autoTable(doc, {
            startY: 85,
            head: [['Description', 'Billing Cycle', 'Amount (INR)']],
            body: [[`Software License - ${comp.subscriptionPlan} Tier`, 'Monthly', `Rs. ${basePrice.toFixed(2)}`], ['Platform IGST (18%)', '-', `Rs. ${gstAmount.toFixed(2)}`]],
            foot: [['Total Payable Amount', '', `Rs. ${totalAmount.toFixed(2)}`]],
            theme: 'grid', 
            headStyles: { fillColor: [30, 27, 75] }, 
            footStyles: { fillColor: [243, 244, 246], textColor: [0,0,0], fontStyle: 'bold' }
        });

        doc.setFontSize(9); doc.setTextColor(150); doc.text("This is a system-generated electronic invoice and requires no physical signature.", 14, doc.lastAutoTable.finalY + 20); doc.text("Thank you for choosing our Enterprise Platform.", 14, doc.lastAutoTable.finalY + 26);
        doc.save(`Invoice_${comp.companyName.replace(/\s+/g, '_')}_${new Date().getMonth()+1}Y26.pdf`);
    };


    const handleResolveTicket = async (id) => {
        try { const res = await fetch(`/api/superadmin/tickets/${id}/status`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'Resolved' }) });
            if (res.ok) fetchTickets(); } catch (error) { toast("Ticket resolve failed!"); }
    };

    const handleLogout = () => { localStorage.clear(); navigate('/'); };

    const handleSendReminder = async (comp) => {
        try {
            const res = await fetch(`/api/superadmin/companies/${comp._id}/send-reminder`, { method: 'POST', headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` } });
            const data = await res.json();
            if (res.ok) toast(data.message);
            else toast(data.message || "Failed to send reminder");
        } catch (err) { toast("Connection error while dispatching reminder."); }
    };

    const handleManualPaymentOverride = async (comp, actionType, planName = 'Starter') => {
        try {
            const res = await fetch(`/api/superadmin/companies/${comp._id}/manual-payment`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('authToken')}` },
                body: JSON.stringify({ actionType, planName, status: 'Active' })
            });
            const data = await res.json();
            if (res.ok) {
                toast(data.message);
                fetchCompanies();
            } else toast(data.message || "Override failed");
        } catch (err) { toast("Connection error during manual override."); }
    };

    const handleIssueRefund = async (comp) => {
        if (!window.confirm(`Are you sure you want to issue a refund for ${comp.companyName}?`)) return;
        try {
            const res = await fetch(`/api/superadmin/companies/${comp._id}/refund`, { method: 'POST', headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` } });
            const data = await res.json();
            if (res.ok) toast(data.message);
            else toast(data.message || "Refund processing failed");
        } catch (err) { toast("Connection error during refund processing."); }
    };

    const handleTestGatewayConnection = async (gateway) => {
        try {
            const res = await fetch('/api/superadmin/test-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('authToken')}` },
                body: JSON.stringify({ gateway })
            });
            const data = await res.json();
            if (res.ok) toast(data.message);
            else toast(data.message || "Connection check failed.");
        } catch (err) { toast("Network connection failure during test."); }
    };

    const handleIpCompanyChange = (companyId) => {
        setSelectedIpCompanyId(companyId);
        const comp = companies.find(c => c._id === companyId);
        setIpWhitelistText(comp ? (comp.ipWhitelist || '') : '');
    };

    const handleSaveIpWhitelist = async (e) => {
        e.preventDefault();
        if (!selectedIpCompanyId) {
            toast("Please select a company first!");
            return;
        }
        setSavingIpWhitelist(true);
        try {
            const res = await fetch(`/api/superadmin/companies/${selectedIpCompanyId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ipWhitelist: ipWhitelistText })
            });
            const data = await res.json();
            if (res.ok) {
                toast("IP Whitelist updated successfully!");
                setCompanies(prev => prev.map(c => c._id === selectedIpCompanyId ? { ...c, ipWhitelist: ipWhitelistText } : c));
            } else {
                toast(data.message || "Failed to update whitelist");
            }
        } catch (err) {
            toast("Error saving whitelist settings");
        } finally {
            setSavingIpWhitelist(false);
        }
    };



    const handleTestPayment = async () => {
        if (window.confirm("Simulate Razorpay Gateway Request? \n(Click OK to view Demo Success)")) {
            setTimeout(() => { toast(`✅ Payment Processed Successfully! \nTransaction ID: pay_test_${Math.floor(Math.random() * 100000000)}\n\n(Note: Connect real keys in backend for actual pop-up)`); }, 1000);
        }
    };

    const getStatusBadge = (status) => {
        switch(status) {
            case 'Pending Approval': return 'bg-amber-100 text-amber-700 border-amber-200';
            case 'Active': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
            case 'Suspended': return 'bg-orange-100 text-orange-700 border-orange-200';
            case 'Blacklisted': return 'bg-red-100 text-red-700 border-red-200';
            default: return 'bg-gray-100 text-gray-700';
        }
    };

    const pieColors = ['#94a3b8', '#3b82f6', '#8b5cf6', '#10b981']; 
    const safeCompanies     = companies || [];
    const displayedCompanies = selectedStatusFilter === 'All' ? safeCompanies : safeCompanies.filter(c => c?.status === selectedStatusFilter);
    const safePlanCounts    = billingStats?.planCounts   || {};
    const safeTotalRevenue  = billingStats?.totalMRR     || billingStats?.totalRevenue || 0;
    const safeTotalARR      = billingStats?.totalARR     || safeTotalRevenue * 12;
    const safeLedger        = billingStats?.ledger       || [];
    const safeTrend         = billingStats?.trend        || [];
    const safeChurned       = billingStats?.churned      || 0;
    // Legacy compat — paidCompanies still used by invoice handlers
    const paidCompanies     = safeCompanies.filter(c => c.subscriptionPlan && c.subscriptionPlan !== 'Free Trial');
    const planData          = Object.keys(safePlanCounts).map((key) => ({ name: key, value: safePlanCounts[key] })).filter(item => item.value > 0);
    const statusCounts      = safeCompanies.reduce((acc, comp) => { if(comp && comp.status) { acc[comp.status] = (acc[comp.status] || 0) + 1; } return acc; }, {});
    const statusData        = Object.keys(statusCounts).map(key => ({ name: key, count: statusCounts[key] }));

    const TAB_META = {
        analytics:       { label: 'Dashboard',           icon: '📊', sub: 'Platform-wide analytics & KPIs' },
        companies:       { label: 'Company Registry',    icon: '🏢', sub: 'Manage all registered companies' },
        'billing-revenue':{ label: 'Billing & Revenue',  icon: '💳', sub: 'Billing stats, subscription plans & coupons' },
        users:           { label: 'Global Users',        icon: '👥', sub: 'All users across all companies' },
        team:            { label: 'SA Team',             icon: '👨‍💼', sub: 'Super admin team members & sub-roles' },
        broadcast:       { label: 'Broadcasts',          icon: '📣', sub: 'Send global announcements & alerts' },
        settings:        { label: 'App Configuration',  icon: '⚙️', sub: 'Global platform settings & feature flags' },
        integrations:    { label: 'API & Integrations',  icon: '🔗', sub: 'Webhooks, API keys & 3rd-party connectors' },
        sso:             { label: 'SSO Management',      icon: '🔑', sub: 'Single sign-on logs & configuration' },
        'hr-oversight':  { label: 'HR Module Oversight', icon: '🏗️',  sub: 'Cross-company HR data insights' },
        reports:         { label: 'Reports & Exports',   icon: '📋', sub: 'Platform-wide downloadable reports' },
        'data-management':{ label: 'Data Management',   icon: '🗄️',  sub: 'Import, export, purge & retention policies' },
        support:         { label: 'Helpdesk Support',    icon: '🎟️', sub: 'Company support tickets & SLA tracking' },
        coupons:         { label: 'Coupons Manager',     icon: '🏷️', sub: 'Generate & track discount coupon redemptions' },
    };
    const currentMeta = TAB_META[activeTab] || TAB_META['analytics'];

    if (isInitialLoading) {
        return (
            <div style={{
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#0f172a',
                fontFamily: 'Inter, sans-serif',
                gap: 16
            }}>
                <div style={{
                    width: 48,
                    height: 48,
                    border: '4px solid rgba(255,255,255,0.1)',
                    borderTop: '4px solid #6366f1',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                }}></div>
                <p style={{ color: '#94a3b8', fontSize: 13, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    Loading SecOps Workspace...
                </p>
                <style>{`
                    @keyframes spin {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                    }
                `}</style>
            </div>
        );
    }

    return (
        <>
        <ToastContainer position="top-right" autoClose={4000} theme="light" />
        <style>{`
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
            :root {
                --sd-bg:         #ffffff;
                --sd-surface:    #ffffff;
                --sd-border:     rgba(0,0,0,0.06);
                --sd-shadow:     0 1px 3px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.05);
                --sd-shadow-h:   0 4px 8px rgba(0,0,0,0.06), 0 16px 40px rgba(0,0,0,0.10);
                --sd-radius:     14px;
                --sd-primary:    #e11d48;
                --sd-primary-lt: #ffe4e6;
                --sd-success:    #16a34a;
                --sd-danger:     #dc2626;
                --sd-muted:      #94a3b8;
                --sd-body:       #374151;
                --sd-heading:    #0f172a;
            }
            .sa-root, .sa-root * { font-family:'Inter',-apple-system,BlinkMacSystemFont,sans-serif; box-sizing:border-box; -webkit-font-smoothing:antialiased; }
            @keyframes sdFade { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:none} }
            .animate-fadeIn { animation:sdFade 0.25s cubic-bezier(.16,1,.3,1); }
            @keyframes sdPulse { 0%,100%{opacity:1} 50%{opacity:.45} }
            .animate-pulse { animation:sdPulse 2s ease infinite; }

            .sd-card { background:#fff; border-radius:var(--sd-radius); border:1px solid var(--sd-border); box-shadow:var(--sd-shadow); transition:transform .18s ease, box-shadow .18s ease; }
            .sd-card:hover { transform:translateY(-2px); box-shadow:var(--sd-shadow-h); }
            .sd-flat { background:#fff; border-radius:var(--sd-radius); border:1px solid var(--sd-border); box-shadow:var(--sd-shadow); }
            .sd-section-card { background:#fff; border-radius:var(--sd-radius); border:1px solid var(--sd-border); box-shadow:var(--sd-shadow); padding:28px 32px; }

            .sd-tbl { width:100%; border-collapse:collapse; }
            .sd-tbl thead tr { background:#f9fafb; }
            .sd-tbl thead th { padding:10px 20px; font-size:10px; font-weight:700; color:var(--sd-muted); text-transform:uppercase; letter-spacing:.08em; white-space:nowrap; border-bottom:1px solid var(--sd-border); text-align:left; }
            .sd-tbl tbody td { padding:14px 20px; font-size:13px; color:var(--sd-body); border-bottom:1px solid rgba(0,0,0,.035); vertical-align:middle; }
            .sd-tbl tbody tr { transition:background .1s; }
            .sd-tbl tbody tr:hover { background:#f9fafb; }
            .sd-tbl tbody tr:last-child td { border-bottom:none; }

            .sd-badge { display:inline-flex; align-items:center; padding:3px 10px; border-radius:20px; font-size:10px; font-weight:700; letter-spacing:.04em; text-transform:uppercase; white-space:nowrap; }
            .bd-indigo { background:#eef2ff; color:#4338ca; }
            .bd-green  { background:#f0fdf4; color:#15803d; }
            .bd-amber  { background:#fffbeb; color:#b45309; }
            .bd-red    { background:#fef2f2; color:#b91c1c; }
            .bd-gray   { background:#f3f4f6; color:#4b5563; }
            .bd-blue   { background:#eff6ff; color:#1d4ed8; }
            .bd-orange { background:#fff7ed; color:#c2410c; }
            .bd-violet { background:#f5f3ff; color:#6d28d9; }

            .sd-btn { display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:8px 18px; border-radius:9px; font-size:12px; font-weight:700; border:none; cursor:pointer; transition:all .15s ease; font-family:inherit; letter-spacing:.01em; }
            .sd-btn:disabled { opacity:.5; cursor:not-allowed; }
            .sd-primary { background:var(--sd-primary); color:#fff; box-shadow:0 1px 2px rgba(225,29,72,.2),0 4px 8px rgba(225,29,72,.12); }
            .sd-primary:hover:not(:disabled) { background:#4338ca; transform:translateY(-1px); box-shadow:0 2px 4px rgba(79,70,229,.3),0 8px 16px rgba(79,70,229,.18); }
            .sd-ghost  { background:transparent; color:var(--sd-body); border:1px solid rgba(0,0,0,.12); }
            .sd-ghost:hover  { background:#f3f4f6; }
            .sd-danger-btn { background:#fef2f2; color:var(--sd-danger); border:1px solid #fecaca; }
            .sd-danger-btn:hover { background:#fee2e2; }
            .sd-success-btn { background:#f0fdf4; color:var(--sd-success); border:1px solid #bbf7d0; }
            .sd-success-btn:hover { background:#dcfce7; }
            .sd-sm { padding:5px 12px; font-size:11px; border-radius:7px; }

            .sd-input { width:100%; padding:10px 14px; border-radius:9px; border:1px solid rgba(0,0,0,.12); background:#fff; font-size:13px; font-weight:500; color:var(--sd-heading); outline:none; transition:border .15s, box-shadow .15s; font-family:inherit; }
            .sd-input:focus { border-color:var(--sd-primary); box-shadow:0 0 0 3px rgba(225,29,72,.1); }
            .sd-select { appearance:none; }
            .sd-lbl { display:block; font-size:10px; font-weight:700; color:var(--sd-muted); text-transform:uppercase; letter-spacing:.1em; margin-bottom:6px; }
            .sd-mono { font-family:'Menlo','Consolas','Monaco',monospace; font-size:12px; }

            .sd-tog { position:relative; display:inline-block; width:40px; height:22px; flex-shrink:0; }
            .sd-tog input { opacity:0; width:0; height:0; }
            .sd-tog-slider { position:absolute; top:0; left:0; right:0; bottom:0; background:#d1d5db; border-radius:11px; cursor:pointer; transition:background .2s; }
            .sd-tog-slider::before { content:''; position:absolute; width:16px; height:16px; left:3px; bottom:3px; background:#fff; border-radius:50%; box-shadow:0 1px 3px rgba(0,0,0,.2); transition:transform .2s; }
            .sd-tog input:checked + .sd-tog-slider { background:var(--sd-primary); }
            .sd-tog input:checked + .sd-tog-slider::before { transform:translateX(18px); }

            .sd-avatar { display:flex; align-items:center; justify-content:center; border-radius:10px; font-weight:800; flex-shrink:0; overflow:hidden; }
            .sd-empty { display:flex; flex-direction:column; align-items:center; justify-content:center; padding:64px 32px; text-align:center; color:var(--sd-muted); gap:10px; }
            .sd-empty p { font-size:13px; font-weight:500; margin:0; }
            .sd-mod-on  { background:#eef2ff; color:#4338ca; padding:2px 7px; border-radius:4px; font-size:9px; font-weight:700; text-transform:uppercase; }
            .sd-mod-off { background:#f3f4f6; color:#9ca3af; padding:2px 7px; border-radius:4px; font-size:9px; font-weight:700; text-transform:uppercase; text-decoration:line-through; }
        `}</style>

        <div className="sa-root" style={{display:'flex',minHeight:'100vh',background:'var(--sd-bg)'}}>

            {/* ── SIDEBAR (fixed, 256px wide) ── */}
            <SuperAdminSidebar activeTab={activeTab} setActiveTab={setActiveTab} />

            {/* ── MAIN CONTENT — offset exactly the fixed sidebar width ── */}
            <div style={{flex:1,display:'flex',flexDirection:'column',minWidth:0,marginLeft:'256px'}}>

                {/* TOP BAR */}
                <header style={{background:'rgba(255,255,255,0.88)',backdropFilter:'blur(14px)',borderBottom:'1px solid var(--sd-border)',padding:'0 32px',height:64,display:'flex',alignItems:'center',justifyContent:'space-between',position:'sticky',top:0,zIndex:40}}>
                    <div>
                        <h1 style={{margin:0,fontSize:15,fontWeight:800,color:'var(--sd-heading)',letterSpacing:'-0.02em'}}>{TAB_META[activeTab]?.label || 'Dashboard'}</h1>
                        <p style={{margin:'1px 0 0',fontSize:11,color:'var(--sd-muted)',fontWeight:500}}>{TAB_META[activeTab]?.sub}</p>
                    </div>
                    <div style={{display:'flex',alignItems:'center',gap:12}}>
                        <button onClick={() => setIsSecurityModalOpen(true)} className="sd-btn" style={{padding:'8px', borderRadius:'12px', background:'#f5f3ff', color:'#7c3aed', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center'}}>
                            <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                        </button>
                        <NotificationBell />
                    </div>
                </header>

                {/* CONTENT */}
                <main style={{flex:1,padding:'28px 32px',overflowY:'auto',display:'flex',flexDirection:'column',gap:24}}>

                    {/* ═══════════════════════ ANALYTICS ═══════════════════════ */}
                    {activeTab === 'analytics' && (() => {
                        const ad = analyticsData;
                        const cs = ad?.companyStats || {};
                        const us = ad?.userStats || {};
                        const rs = ad?.revenueStats || {};
                        const hs = ad?.hrStats || {};
                        const apps = ad?.appUsageStats || {};

                        // Fallback local calcs for cards that don't need backend data
                        const totalCompaniesCount = cs.totalCompanies ?? safeCompanies.length;
                        const activeCompaniesCount = cs.active ?? safeCompanies.filter(c => c?.status === 'Active').length;
                        const suspendedCount = cs.suspended ?? 0;
                        const blacklistedCount = cs.blacklisted ?? 0;
                        const trialCount = cs.trial ?? 0;
                        const churnRate = cs.churnRate ?? 0;

                        const totalEmployees = us.totalUsers ? Object.values(us.totalUsers).reduce((a,b) => a+b, 0) : users.length;
                        const adminCount = us.totalUsers?.Admin ?? 0;
                        const hrCountB = us.totalUsers?.HR ?? 0;
                        const empCount = us.totalUsers?.Employee ?? 0;
                        const activeUsersB = us.activeUsers ?? 0;

                        const mrr = rs.totalMRR ?? safeTotalRevenue;
                        const arr = rs.totalARR ?? (mrr * 12);
                        const paidRevenue = rs.totalPaidRevenue ?? 0;
                        const pendingAmt = rs.pendingPaymentsAmount ?? 0;
                        const pendingCount = rs.pendingPaymentsCount ?? 0;
                        const upcomingRenewals = rs.upcomingRenewalsCount ?? 0;
                        const refunds = rs.refundsIssuedAmount ?? 0;
                        const revenueByPlan = rs.revenueByPlanType ?? {};

                        const avgEmpPerComp = hs.averageEmployeesPerCompany ?? 0;
                        const attendanceCount = hs.attendanceCount ?? 0;
                        const leaveCount = hs.leaveCount ?? 0;
                        const pendingLeaves = hs.pendingLeaves ?? 0;
                        const payrollVol = hs.payrollVolume ?? 0;
                        const deptDist = hs.departmentDistribution ?? {};
                        const attTrend = hs.attendanceTrend ?? [];
                        const leaveTrend = hs.leaveTrend ?? [];

                        const dau = apps.dau ?? 0;
                        const mau = apps.mau ?? 0;
                        const peakHour = apps.peakUsageHour ?? 0;
                        const moduleUsage = apps.mostUsedModules ?? {};
                        const companyUsageStats = apps.companyUsageStats ?? [];
                        const geographic = cs.geographic ?? {};

                        const moduleData = Object.entries(moduleUsage).map(([name, count]) => ({name, count})).sort((a,b) => b.count-a.count);
                        const revPlanData = Object.entries(revenueByPlan).map(([name, revenue]) => ({name, revenue})).filter(r => r.revenue > 0);
                        const growthTrend = us.growthTrend ?? [];
                        const industryData = Object.entries(cs.byIndustry ?? {}).map(([name, count]) => ({name, count}));
                        const sizeData = Object.entries(cs.bySize ?? {}).map(([name, count]) => ({name, count}));

                        const subTabs = [
                            { id: 'companies', label: '🏢 Companies & Churn', color: '#4f46e5' },
                            { id: 'workforce', label: '👥 Workforce & Users', color: '#16a34a' },
                            { id: 'financials', label: '💳 Financials & Revenue', color: '#7c3aed' },
                            { id: 'hr', label: '📊 HR Volume', color: '#d97706' },
                            { id: 'app', label: '📈 App Activity', color: '#db2777' },
                        ];

                        const engagementRate = mau > 0 ? ((dau / mau) * 100).toFixed(1) : '—';

                        return (
                            <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                                {/* Sub-tab nav */}
                                <div style={{display:'flex',gap:6,flexWrap:'wrap',background:'#f8fafc',borderRadius:12,padding:6,border:'1px solid #e2e8f0'}}>
                                    {subTabs.map(st => (
                                        <button key={st.id} onClick={() => setAnalyticsSubTab(st.id)}
                                            style={{
                                                flex:'1 1 auto',padding:'10px 16px',borderRadius:8,border:'none',cursor:'pointer',fontWeight:700,fontSize:12,
                                                transition:'all .2s',
                                                background: analyticsSubTab === st.id ? st.color : 'transparent',
                                                color: analyticsSubTab === st.id ? '#fff' : '#64748b',
                                                boxShadow: analyticsSubTab === st.id ? `0 2px 8px ${st.color}44` : 'none'
                                            }}>{st.label}</button>
                                    ))}
                                </div>

                                {loadingAnalytics && (
                                    <div style={{textAlign:'center',padding:40,color:'#94a3b8',fontSize:13}}>
                                        <div style={{width:32,height:32,border:'3px solid #e2e8f0',borderTopColor:'#4f46e5',borderRadius:'50%',animation:'spin 1s linear infinite',margin:'0 auto 12px'}}/>
                                        Loading live analytics data...
                                    </div>
                                )}

                                {/* ── Sub-tab 1: Companies & Churn ── */}
                                {analyticsSubTab === 'companies' && (
                                    <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                                        {/* KPI Cards */}
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:14}}>
                                            {[
                                                {label:'Total Companies', value:totalCompaniesCount, icon:'🏢', color:'#4f46e5', sub:`${activeCompaniesCount} active`},
                                                {label:'Active', value:activeCompaniesCount, icon:'✅', color:'#16a34a', sub:'Live subscriptions'},
                                                {label:'Suspended', value:suspendedCount, icon:'⏸️', color:'#d97706', sub:'Temporarily paused'},
                                                {label:'Blacklisted', value:blacklistedCount, icon:'🚫', color:'#dc2626', sub:'Banned accounts'},
                                                {label:'Free Trial', value:trialCount, icon:'🎁', color:'#7c3aed', sub:'Unpaid users'},
                                                {label:'Churn Rate', value:`${churnRate}%`, icon:'📉', color:'#db2777', sub:'Suspended + blacklisted / total'},
                                                {label:'New (Today)', value:cs.newCompaniesDaily ?? 0, icon:'🆕', color:'#2563eb', sub:'Registered today'},
                                                {label:'New (This Month)', value:cs.newCompaniesMonthly ?? 0, icon:'📅', color:'#0891b2', sub:'Last 30 days'},
                                            ].map(({label,value,icon,color,sub}) => (
                                                <div key={label} className="sd-card" style={{padding:'18px 16px',position:'relative',overflow:'hidden'}}>
                                                    <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:color,borderRadius:'14px 14px 0 0'}}/>
                                                    <div style={{fontSize:22,marginBottom:6}}>{icon}</div>
                                                    <div style={{fontSize:26,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.04em'}}>{value}</div>
                                                    <div style={{fontSize:11,fontWeight:700,color:'var(--sd-heading)',marginTop:4}}>{label}</div>
                                                    <div style={{fontSize:10,color:'var(--sd-muted)',marginTop:2}}>{sub}</div>
                                                </div>
                                            ))}
                                        </div>
                                        {/* Charts Row */}
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(380px,1fr))',gap:20}}>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>📊 By Industry</div>
                                                <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                    {industryData.length > 0
                                                        ? <CustomBarChart data={industryData} dataKey="count" fill="#4f46e5"/>
                                                        : <span style={{color:'#94a3b8',fontSize:12}}>No industry data</span>}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>📐 By Company Size</div>
                                                <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                    {sizeData.length > 0
                                                        ? <CustomBarChart data={sizeData} dataKey="count" fill="#10b981"/>
                                                        : <span style={{color:'#94a3b8',fontSize:12}}>No size data</span>}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🗺️ Geographic Distribution (HQ Locations)</div>
                                                <GeographicMapView geographic={geographic} companies={safeCompanies} />
                                            </div>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>📋 Subscription Plan Split</div>
                                                <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                    <CustomDonutChart data={planData.length > 0 ? planData : [{name:'No Data',value:1}]} colors={pieColors}/>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* ── Sub-tab 2: Workforce & Users ── */}
                                {analyticsSubTab === 'workforce' && (
                                    <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:14}}>
                                            {[
                                                {label:'Total Employees', value:totalEmployees, icon:'👤', color:'#16a34a', sub:'Across all companies'},
                                                {label:'Active Users', value:activeUsersB, icon:'✅', color:'#0891b2', sub:'Currently active status'},
                                                {label:'Admins', value:adminCount, icon:'🛡️', color:'#4f46e5', sub:'Company admin seats'},
                                                {label:'HR Staff', value:hrCountB, icon:'🧑‍💼', color:'#7c3aed', sub:'HR role users'},
                                                {label:'Employees', value:empCount, icon:'👥', color:'#16a34a', sub:'Employee role users'},
                                                {label:'Avg / Company', value:avgEmpPerComp, icon:'📊', color:'#d97706', sub:'Average workforce size'},
                                            ].map(({label,value,icon,color,sub}) => (
                                                <div key={label} className="sd-card" style={{padding:'18px 16px',position:'relative',overflow:'hidden'}}>
                                                    <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:color,borderRadius:'14px 14px 0 0'}}/>
                                                    <div style={{fontSize:22,marginBottom:6}}>{icon}</div>
                                                    <div style={{fontSize:26,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.04em'}}>{value}</div>
                                                    <div style={{fontSize:11,fontWeight:700,color:'var(--sd-heading)',marginTop:4}}>{label}</div>
                                                    <div style={{fontSize:10,color:'var(--sd-muted)',marginTop:2}}>{sub}</div>
                                                </div>
                                            ))}
                                        </div>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(380px,1fr))',gap:20}}>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>📈 New Employee Registrations (6 months)</div>
                                                <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                    {growthTrend.length > 0
                                                        ? <CustomBarChart data={growthTrend} dataKey="count" xDataKey="month" fill="#16a34a"/>
                                                        : <span style={{color:'#94a3b8',fontSize:12}}>No growth data</span>}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🏆 Most Active Companies (by Employee Count)</div>
                                                <div style={{display:'flex',flexDirection:'column',gap:12,marginTop:8}}>
                                                    {(us.mostActiveCompanies ?? []).length === 0
                                                        ? <div style={{color:'#94a3b8',fontSize:12}}>No data available</div>
                                                        : (us.mostActiveCompanies ?? []).map((comp, i) => (
                                                            <div key={i} style={{display:'flex',alignItems:'center',gap:12}}>
                                                                <div style={{width:28,height:28,borderRadius:'50%',background:['#4f46e5','#16a34a','#d97706','#db2777','#0891b2'][i%5],color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:800,flexShrink:0}}>{i+1}</div>
                                                                <div style={{flex:1,minWidth:0}}>
                                                                    <div style={{fontSize:12,fontWeight:700,color:'var(--sd-heading)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{comp.name}</div>
                                                                    <div style={{fontSize:10,color:'var(--sd-muted)'}}>{comp.employeeCount} employees</div>
                                                                </div>
                                                                <div style={{fontSize:12,fontWeight:900,color:'var(--sd-primary)'}}>{comp.employeeCount}</div>
                                                            </div>
                                                        ))}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🎭 Platform Role Distribution</div>
                                                <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                    <CustomDonutChart
                                                        data={[
                                                            {name:'Admins', value:adminCount},
                                                            {name:'HR Staff', value:hrCountB},
                                                            {name:'Employees', value:empCount}
                                                        ].filter(d => d.value > 0)}
                                                        colors={['#4f46e5','#7c3aed','#16a34a']}/>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* ── Sub-tab 3: Financials & Revenue ── */}
                                {analyticsSubTab === 'financials' && (
                                    <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:14}}>
                                            {[
                                                {label:'Monthly Recurring Revenue', value:`₹${mrr.toLocaleString('en-IN')}`, icon:'💰', color:'#7c3aed', sub:'MRR from active subscriptions'},
                                                {label:'Annual Recurring Revenue', value:`₹${arr.toLocaleString('en-IN')}`, icon:'📅', color:'#4f46e5', sub:'ARR = MRR × 12'},
                                                {label:'Total Paid Revenue', value:`₹${paidRevenue.toLocaleString('en-IN')}`, icon:'✅', color:'#16a34a', sub:'From paid invoices'},
                                                {label:'Pending Payments', value:`₹${pendingAmt.toLocaleString('en-IN')}`, icon:'⏳', color:'#d97706', sub:`${pendingCount} unpaid/overdue invoices`},
                                                {label:'Upcoming Renewals', value:upcomingRenewals, icon:'🔄', color:'#0891b2', sub:'Expiring within 30 days'},
                                                {label:'Refunds Issued', value:`₹${refunds.toLocaleString('en-IN')}`, icon:'↩️', color:'#dc2626', sub:'Total refunded amount'},
                                            ].map(({label,value,icon,color,sub}) => (
                                                <div key={label} className="sd-card" style={{padding:'18px 16px',position:'relative',overflow:'hidden'}}>
                                                    <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:color,borderRadius:'14px 14px 0 0'}}/>
                                                    <div style={{fontSize:22,marginBottom:6}}>{icon}</div>
                                                    <div style={{fontSize:22,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.03em'}}>{value}</div>
                                                    <div style={{fontSize:11,fontWeight:700,color:'var(--sd-heading)',marginTop:4}}>{label}</div>
                                                    <div style={{fontSize:10,color:'var(--sd-muted)',marginTop:2}}>{sub}</div>
                                                </div>
                                            ))}
                                        </div>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(380px,1fr))',gap:20}}>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>💹 Revenue by Plan (₹)</div>
                                                <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                    {revPlanData.length > 0
                                                        ? <CustomBarChart data={revPlanData} dataKey="revenue" fill="#7c3aed" formatVal={v => `₹${v.toLocaleString('en-IN')}`}/>
                                                        : <span style={{color:'#94a3b8',fontSize:12}}>No revenue data</span>}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>📋 Revenue Breakdown Table</div>
                                                <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                                                    <thead>
                                                        <tr style={{borderBottom:'2px solid #f1f5f9'}}>
                                                            {['Plan','Companies','Monthly Revenue','Annual Revenue'].map(h => (
                                                                <th key={h} style={{padding:'8px 12px',textAlign:'left',fontWeight:700,color:'var(--sd-muted)',fontSize:10,textTransform:'uppercase'}}>{h}</th>
                                                            ))}
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {Object.entries(revenueByPlan).length === 0
                                                            ? <tr><td colSpan={4} style={{padding:20,textAlign:'center',color:'#94a3b8'}}>No plan data</td></tr>
                                                            : Object.entries(revenueByPlan).map(([plan, revenue], i) => (
                                                                <tr key={plan} style={{background:i%2===0?'transparent':'#f8fafc',borderBottom:'1px solid #f1f5f9'}}>
                                                                    <td style={{padding:'10px 12px',fontWeight:700,color:'var(--sd-heading)'}}>{plan}</td>
                                                                    <td style={{padding:'10px 12px',color:'var(--sd-muted)'}}>{Object.values(planData).find(p=>p.name===plan)?.value ?? (safePlanCounts[plan] ?? '—')}</td>
                                                                    <td style={{padding:'10px 12px',fontWeight:700,color:'#7c3aed'}}>₹{revenue.toLocaleString('en-IN')}</td>
                                                                    <td style={{padding:'10px 12px',fontWeight:700,color:'#4f46e5'}}>₹{(revenue*12).toLocaleString('en-IN')}</td>
                                                                </tr>
                                                            ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* ── Sub-tab 4: HR Volume & Workforce Engagement ── */}
                                {analyticsSubTab === 'hr' && (
                                    <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:14}}>
                                            {[
                                                {label:'Total Employees', value:hs.totalEmployees ?? 0, icon:'👥', color:'#4f46e5', sub:'All active employee seats'},
                                                {label:'Avg/Company', value:avgEmpPerComp, icon:'📊', color:'#16a34a', sub:'Average workforce per org'},
                                                {label:'Attendance Records', value:attendanceCount.toLocaleString(), icon:'🕐', color:'#0891b2', sub:'Total attendance logs'},
                                                {label:'Leave Records', value:leaveCount.toLocaleString(), icon:'🏖️', color:'#d97706', sub:'Total leave applications'},
                                                {label:'Pending Leaves', value:pendingLeaves, icon:'⏳', color:'#dc2626', sub:'Awaiting approval'},
                                                {label:'Payroll Volume', value:`₹${payrollVol.toLocaleString('en-IN')}`, icon:'💵', color:'#7c3aed', sub:'Total net pay disbursed'},
                                            ].map(({label,value,icon,color,sub}) => (
                                                <div key={label} className="sd-card" style={{padding:'18px 16px',position:'relative',overflow:'hidden'}}>
                                                    <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:color,borderRadius:'14px 14px 0 0'}}/>
                                                    <div style={{fontSize:22,marginBottom:6}}>{icon}</div>
                                                    <div style={{fontSize:22,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.03em'}}>{value}</div>
                                                    <div style={{fontSize:11,fontWeight:700,color:'var(--sd-heading)',marginTop:4}}>{label}</div>
                                                    <div style={{fontSize:10,color:'var(--sd-muted)',marginTop:2}}>{sub}</div>
                                                </div>
                                            ))}
                                        </div>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(380px,1fr))',gap:20}}>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🕐 Attendance Entries – 6 Month Trend</div>
                                                <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                    {attTrend.length > 0
                                                        ? <CustomBarChart data={attTrend} dataKey="count" xDataKey="month" fill="#0891b2"/>
                                                        : <span style={{color:'#94a3b8',fontSize:12}}>No attendance trend data</span>}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🏖️ Leave Applications – 6 Month Trend</div>
                                                <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                    {leaveTrend.length > 0
                                                        ? <CustomBarChart data={leaveTrend} dataKey="count" xDataKey="month" fill="#d97706"/>
                                                        : <span style={{color:'#94a3b8',fontSize:12}}>No leave trend data</span>}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🏬 Department Distribution</div>
                                                <div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:8}}>
                                                    {Object.entries(deptDist).length === 0
                                                        ? <div style={{color:'#94a3b8',fontSize:12}}>No department data</div>
                                                        : Object.entries(deptDist).map(([dept, count]) => (
                                                            <div key={dept} style={{background:'#f0fdf4',border:'1px solid #86efac',borderRadius:8,padding:'6px 12px',fontSize:11,fontWeight:700,color:'#16a34a',display:'flex',gap:6,alignItems:'center'}}>
                                                                <span>{dept}</span><span style={{background:'#16a34a',color:'#fff',borderRadius:'50%',width:18,height:18,display:'flex',alignItems:'center',justifyContent:'center',fontSize:9,fontWeight:900}}>{count}</span>
                                                            </div>
                                                        ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* ── Sub-tab 5: App Activity & Module Adoption ── */}
                                {analyticsSubTab === 'app' && (
                                    <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:14}}>
                                            {[
                                                {label:'Daily Active Users', value:dau, icon:'🌞', color:'#db2777', sub:'Unique logins today'},
                                                {label:'Monthly Active Users', value:mau, icon:'📅', color:'#7c3aed', sub:'Unique logins this month'},
                                                {label:'DAU/MAU Ratio', value:`${engagementRate}%`, icon:'📊', color:'#16a34a', sub:'Platform engagement rate'},
                                                {label:'Peak Usage Hour', value:`${peakHour}:00`, icon:'⏰', color:'#d97706', sub:'Busiest hour on platform'},
                                            ].map(({label,value,icon,color,sub}) => (
                                                <div key={label} className="sd-card" style={{padding:'18px 16px',position:'relative',overflow:'hidden'}}>
                                                    <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:color,borderRadius:'14px 14px 0 0'}}/>
                                                    <div style={{fontSize:22,marginBottom:6}}>{icon}</div>
                                                    <div style={{fontSize:26,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.04em'}}>{value}</div>
                                                    <div style={{fontSize:11,fontWeight:700,color:'var(--sd-heading)',marginTop:4}}>{label}</div>
                                                    <div style={{fontSize:10,color:'var(--sd-muted)',marginTop:2}}>{sub}</div>
                                                </div>
                                            ))}
                                        </div>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(380px,1fr))',gap:20}}>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🧩 Module Adoption</div>
                                                <div style={{display:'flex',flexDirection:'column',gap:10}}>
                                                    {moduleData.length === 0
                                                        ? <div style={{color:'#94a3b8',fontSize:12}}>No module data</div>
                                                        : (() => {
                                                            const maxVal = Math.max(...moduleData.map(m => m.count), 1);
                                                            return moduleData.map(({name, count}) => (
                                                                <div key={name}>
                                                                    <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}>
                                                                        <span style={{fontSize:12,fontWeight:600,color:'var(--sd-heading)'}}>{name}</span>
                                                                        <span style={{fontSize:11,fontWeight:700,color:'var(--sd-primary)'}}>{count} users</span>
                                                                    </div>
                                                                    <div style={{height:6,background:'#f1f5f9',borderRadius:4,overflow:'hidden'}}>
                                                                        <div style={{height:'100%',background:'linear-gradient(90deg,#db2777,#7c3aed)',borderRadius:4,width:`${(count/maxVal)*100}%`,transition:'width .5s ease'}}/>
                                                                    </div>
                                                                </div>
                                                            ));
                                                        })()}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24,overflow:'auto'}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🏢 Per-Company Feature Utilization</div>
                                                {companyUsageStats.length === 0
                                                    ? <div style={{color:'#94a3b8',fontSize:12}}>No data available</div>
                                                    : (
                                                        <table style={{width:'100%',borderCollapse:'collapse',fontSize:11}}>
                                                            <thead>
                                                                <tr style={{borderBottom:'2px solid #f1f5f9'}}>
                                                                    {['Company','Employees','Attendance','Leaves','Payslips','Status'].map(h => (
                                                                        <th key={h} style={{padding:'8px 10px',textAlign:'left',fontWeight:700,color:'var(--sd-muted)',fontSize:10,textTransform:'uppercase',whiteSpace:'nowrap'}}>{h}</th>
                                                                    ))}
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {companyUsageStats.map((row, i) => (
                                                                    <tr key={i} style={{borderBottom:'1px solid #f8fafc',background:i%2===0?'transparent':'#f8fafc'}}>
                                                                        <td style={{padding:'8px 10px',fontWeight:700,color:'var(--sd-heading)',maxWidth:160,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{row.companyName}</td>
                                                                        <td style={{padding:'8px 10px',textAlign:'center'}}>{row.employeeCount}</td>
                                                                        <td style={{padding:'8px 10px',textAlign:'center',color:row.attendanceCount>0?'#16a34a':'#dc2626',fontWeight:700}}>{row.attendanceCount > 0 ? row.attendanceCount : '—'}</td>
                                                                        <td style={{padding:'8px 10px',textAlign:'center',color:row.leaveCount>0?'#16a34a':'#dc2626',fontWeight:700}}>{row.leaveCount > 0 ? row.leaveCount : '—'}</td>
                                                                        <td style={{padding:'8px 10px',textAlign:'center',color:row.payslipCount>0?'#16a34a':'#dc2626',fontWeight:700}}>{row.payslipCount > 0 ? row.payslipCount : '—'}</td>
                                                                        <td style={{padding:'8px 10px'}}>
                                                                            {row.unusedFeatures?.length === 0
                                                                                ? <span style={{background:'#f0fdf4',color:'#16a34a',padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>✅ All active</span>
                                                                                : <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
                                                                                    {row.unusedFeatures?.map(f => (
                                                                                        <span key={f} style={{background:'#fef2f2',color:'#dc2626',padding:'2px 6px',borderRadius:20,fontSize:9,fontWeight:700}}>⚠️ {f}</span>
                                                                                    ))}
                                                                                </div>}
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })()}

                    {/* ═══════════════════════ COMPANIES ═══════════════════════ */}
                    {activeTab === 'companies' && (
                        <div className="animate-fadeIn sd-flat" style={{overflow:'hidden'}}>
                            <div style={{padding:'20px 24px',borderBottom:'1px solid var(--sd-border)',display:'flex',flexDirection:'column',gap:16}}>
                                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,flexWrap:'wrap'}}>
                                    <div>
                                        <div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)'}}>Company Registry</div>
                                        <div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500,marginTop:2}}>{safeCompanies.length} tenants · {safeCompanies.filter(c=>c?.status==='Active').length} active</div>
                                    </div>
                                    <div style={{display:'flex',gap:10,alignItems:'center'}}>
                                        <div style={{display:'flex',gap:2,background:'#f3f4f6',borderRadius:9,padding:3}}>
                                            {['list','grid'].map(m=><button key={m} onClick={()=>setViewMode(m)} style={{padding:'5px 14px',borderRadius:7,border:'none',cursor:'pointer',fontSize:11,fontWeight:700,transition:'all .15s',background:viewMode===m?'#fff':'transparent',color:viewMode===m?'var(--sd-heading)':'var(--sd-muted)',boxShadow:viewMode===m?'0 1px 3px rgba(0,0,0,0.1)':'none'}}>{m.charAt(0).toUpperCase()+m.slice(1)}</button>)}
                                        </div>
                                        <button onClick={()=>{setIsEditMode(false);setIsModalOpen(true);}} className="sd-btn sd-primary">+ New Client</button>
                                    </div>
                                </div>
                                <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',paddingTop:12,borderTop:'1px solid rgba(0,0,0,0.03)'}}>
                                    {['All', 'Active', 'Suspended', 'Blacklisted', 'Pending Approval'].map(f => (
                                        <button 
                                            key={f} 
                                            onClick={() => setSelectedStatusFilter(f)} 
                                            className="sd-btn sd-sm" 
                                            style={{
                                                background: selectedStatusFilter === f ? 'var(--sd-primary)' : '#fff',
                                                color: selectedStatusFilter === f ? '#fff' : 'var(--sd-body)',
                                                border: selectedStatusFilter === f ? 'none' : '1px solid var(--sd-border)'
                                            }}
                                        >
                                            {f} ({f === 'All' ? safeCompanies.length : safeCompanies.filter(c => c.status === f).length})
                                        </button>
                                    ))}
                                </div>
                            </div>
                            {loadingCompanies ? <div className="sd-empty"><p className="animate-pulse">Loading companies...</p></div>
                            : displayedCompanies.length===0 ? <div className="sd-empty"><p>No companies found with status '{selectedStatusFilter}'.</p></div>
                            : viewMode==='list' ? (
                                <div style={{overflowX:'auto'}}>
                                    <table className="sd-tbl">
                                        <thead><tr><th>Company</th><th>Profile</th><th>Tax / KYC</th><th>Plan</th><th>Status</th><th style={{textAlign:'right'}}>Actions</th></tr></thead>
                                        <tbody>
                                            {displayedCompanies.map(comp => {
                                                const ci=comp.companyName?.charCodeAt(0)%4;
                                                return (
                                                    <tr key={comp._id}>
                                                        <td>
                                                            <div 
                                                                onClick={() => setSelectedCompanyDetails(comp)}
                                                                style={{display:'flex',alignItems:'center',gap:12,cursor:'pointer'}}
                                                                title="View Profile Details"
                                                            >
                                                                <div className="sd-avatar" style={{width:36,height:36,background:['#eef2ff','#f0fdf4','#fffbeb','#fdf2f8'][ci],color:['#4338ca','#15803d','#b45309','#9d174d'][ci],fontSize:12}}>
                                                                    {comp.logo ? <img src={comp.logo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : comp.companyName?.substring(0,2).toUpperCase()}
                                                                </div>
                                                                <div>
                                                                    <div style={{fontWeight:700,color:'var(--sd-heading)',fontSize:13,textDecoration:'underline decoration-dotted'}}>{comp.companyName}</div>
                                                                    <div style={{fontSize:11,color:'var(--sd-muted)',marginTop:1}}>{comp.adminEmail}</div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td><div style={{fontWeight:600,fontSize:12}}>{comp.companyType} · {comp.industryType}</div><div style={{fontSize:11,color:'var(--sd-muted)'}}>{comp.companySize} employees</div></td>
                                                        <td><div style={{fontSize:11,fontFamily:'monospace'}}>{comp.gstNumber||'—'}</div><div style={{fontSize:11,fontFamily:'monospace',color:'var(--sd-muted)'}}>{comp.panNumber||'—'}</div></td>
                                                        <td><span className={`sd-badge ${comp.subscriptionPlan==='Enterprise'?'bd-indigo':comp.subscriptionPlan==='Business'?'bd-blue':comp.subscriptionPlan==='Free Trial'?'bd-gray':'bd-green'}`}>{comp.subscriptionPlan||'Free Trial'}</span></td>
                                                        <td><span className={`sd-badge ${comp.status==='Active'?'bd-green':comp.status==='Pending Approval'?'bd-amber':comp.status==='Suspended'?'bd-orange':'bd-red'}`}>{comp.status}</span></td>
                                                        <td><div style={{display:'flex',gap:5,justifyContent:'flex-end',flexWrap:'wrap'}}>
                                                            {comp.status==='Active' && <button onClick={()=>handleImpersonate(comp._id,comp.companyName)} className="sd-btn sd-sm" style={{background:'#f5f3ff',color:'#6d28d9',border:'none',padding:'4px 8px',fontSize:11,whiteSpace:'nowrap'}}>Login</button>}
                                                            {comp.status==='Pending Approval' && <button onClick={()=>handleStatusChange(comp._id,'Active')} className="sd-btn sd-success-btn sd-sm" style={{padding:'4px 8px',fontSize:11,whiteSpace:'nowrap'}}>Approve</button>}
                                                            {comp.status==='Pending Approval' && <button onClick={()=>handleStatusChange(comp._id,'Rejected')} className="sd-btn sd-danger-btn sd-sm" style={{padding:'4px 8px',fontSize:11,whiteSpace:'nowrap'}}>Reject</button>}
                                                            {comp.status==='Active' && <button onClick={()=>setConfirmModal({ isOpen: true, company: comp, action: 'Suspended' })} className="sd-btn sd-sm" style={{background:'#fff7ed',color:'#c2410c',border:'none',padding:'4px 8px',fontSize:11,whiteSpace:'nowrap'}}>Suspend</button>}
                                                            {comp.status==='Suspended' && <button onClick={()=>handleStatusChange(comp._id,'Active')} className="sd-btn sd-success-btn sd-sm" style={{padding:'4px 8px',fontSize:11,whiteSpace:'nowrap'}}>Restore</button>}
                                                            {comp.status!=='Blacklisted' && <button onClick={()=>setConfirmModal({ isOpen: true, company: comp, action: 'Blacklisted' })} className="sd-btn sd-ghost sd-sm" style={{padding:'4px 8px',fontSize:11,whiteSpace:'nowrap'}}>Blacklist</button>}
                                                            {comp.status==='Blacklisted' && <button onClick={()=>handleStatusChange(comp._id,'Active')} className="sd-btn sd-success-btn sd-sm" style={{padding:'4px 8px',fontSize:11,whiteSpace:'nowrap'}}>Unblock</button>}
                                                            {comp.createdBySuperAdmin && <button onClick={()=>openEditModal(comp)} className="sd-btn sd-sm" style={{background:'#eff6ff',color:'#1d4ed8',border:'none',padding:'4px 8px',fontSize:11,whiteSpace:'nowrap'}}>Edit</button>}
                                                            <button onClick={()=>handleDelete(comp._id)} className="sd-btn sd-danger-btn sd-sm" style={{padding:'4px 8px',fontSize:11,whiteSpace:'nowrap'}}>Del</button>
                                                        </div></td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div style={{padding:24,display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))',gap:16}}>
                                    {displayedCompanies.map(comp => {
                                        const ci=comp.companyName?.charCodeAt(0)%4;
                                        return (
                                            <div key={comp._id} className="sd-card" style={{padding:20,display:'flex',flexDirection:'column',gap:14}}>
                                                <div 
                                                    style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}
                                                >
                                                    <div className="sd-avatar" style={{width:44,height:44,borderRadius:12,background:['#eef2ff','#f0fdf4','#fffbeb','#fdf2f8'][ci],color:['#4338ca','#15803d','#b45309','#9d174d'][ci],fontSize:14}}>
                                                        {comp.logo ? <img src={comp.logo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : comp.companyName?.substring(0,2).toUpperCase()}
                                                    </div>
                                                    <span className={`sd-badge ${comp.status==='Active'?'bd-green':comp.status==='Pending Approval'?'bd-amber':comp.status==='Suspended'?'bd-orange':'bd-red'}`}>{comp.status}</span>
                                                </div>
                                                <div>
                                                    <div style={{fontWeight:800,color:'var(--sd-heading)',fontSize:14,textDecoration:'underline decoration-dotted'}}>{comp.companyName}</div>
                                                    <div style={{fontSize:11,color:'var(--sd-muted)',marginTop:3}}>{comp.adminEmail}</div>
                                                </div>
                                                <div style={{background:'#f9fafb',borderRadius:9,padding:'10px 12px',fontSize:11,display:'flex',flexDirection:'column',gap:4,color:'var(--sd-body)'}}>
                                                    <div><span style={{fontWeight:700}}>Type:</span> {comp.companyType} · {comp.industryType}</div>
                                                    <div><span style={{fontWeight:700}}>GST:</span> {comp.gstNumber||'—'}</div>
                                                    <div><span style={{fontWeight:700}}>Plan:</span> {comp.subscriptionPlan||'Free Trial'}</div>
                                                </div>
                                                <div style={{display:'flex',flexDirection:'column',gap:8,paddingTop:12,borderTop:'1px solid rgba(0,0,0,0.05)'}}>
                                                    {comp.status==='Active' && <button onClick={()=>handleImpersonate(comp._id,comp.companyName)} className="sd-btn" style={{width:'100%',background:'#f5f3ff',color:'#6d28d9',border:'1px solid #ede9fe',fontSize:12}}>Login As HR Admin</button>}
                                                    {comp.status==='Pending Approval' && (
                                                        <div style={{display:'flex',gap:8}}>
                                                            <button onClick={()=>handleStatusChange(comp._id,'Active')} className="sd-btn sd-success-btn sd-sm" style={{flex:1}}>Approve</button>
                                                            <button onClick={()=>handleStatusChange(comp._id,'Rejected')} className="sd-btn sd-danger-btn sd-sm" style={{flex:1}}>Reject</button>
                                                        </div>
                                                    )}
                                                    <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
                                                        {comp.status==='Active' && <button onClick={()=>setConfirmModal({ isOpen: true, company: comp, action: 'Suspended' })} className="sd-btn sd-sm" style={{flex:1,background:'#fff7ed',color:'#c2410c',border:'none'}}>Suspend</button>}
                                                        {comp.status==='Suspended' && <button onClick={()=>handleStatusChange(comp._id,'Active')} className="sd-btn sd-success-btn sd-sm" style={{flex:1}}>Restore</button>}
                                                        {comp.status!=='Blacklisted' && <button onClick={()=>setConfirmModal({ isOpen: true, company: comp, action: 'Blacklisted' })} className="sd-btn sd-ghost sd-sm" style={{flex:1}}>Blacklist</button>}
                                                        {comp.status==='Blacklisted' && <button onClick={()=>handleStatusChange(comp._id,'Active')} className="sd-btn sd-success-btn sd-sm" style={{flex:1}}>Unblock</button>}
                                                    </div>
                                                    <div style={{display:'flex',gap:8}}>
                                                        {comp.createdBySuperAdmin && <button onClick={()=>openEditModal(comp)} className="sd-btn sd-ghost sd-sm" style={{flex:1}}>Edit</button>}
                                                        <button onClick={()=>handleDelete(comp._id)} className="sd-btn sd-danger-btn sd-sm" style={{flex:1}}>Delete</button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* ═══════════════════════ BILLING & REVENUE ═══════════════════════ */}
                    {activeTab === 'billing-revenue' && (
                        <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:24}}>
                            {/* Sub-tab navigation */}
                            <div style={{
                                display: 'flex',
                                gap: 12,
                                borderBottom: '1px solid var(--sd-border)',
                                paddingBottom: 16,
                                marginBottom: 4
                            }}>
                                {[
                                    { id: 'billing', label: 'Revenue & Payments', icon: '💳' },
                                    { id: 'plans', label: 'Subscription Plans', icon: '📦' },
                                    { id: 'coupons', label: 'Coupons Manager', icon: '🏷️' }
                                ].map(tab => {
                                    const active = billingSubTab === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => setBillingSubTab(tab.id)}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 8,
                                                padding: '10px 18px',
                                                borderRadius: 10,
                                                border: '1px solid transparent',
                                                fontSize: 13,
                                                fontWeight: 600,
                                                cursor: 'pointer',
                                                transition: 'all 0.2s ease',
                                                background: active ? 'linear-gradient(135deg, #4f46e5, #4338ca)' : 'rgba(0,0,0,0.02)',
                                                color: active ? '#fff' : 'var(--sd-muted)',
                                                boxShadow: active ? '0 4px 12px rgba(79, 70, 229, 0.25)' : 'none'
                                            }}
                                            onMouseEnter={(e) => {
                                                if (!active) {
                                                    e.currentTarget.style.background = 'rgba(0,0,0,0.05)';
                                                    e.currentTarget.style.color = 'var(--sd-heading)';
                                                }
                                            }}
                                            onMouseLeave={(e) => {
                                                if (!active) {
                                                    e.currentTarget.style.background = 'rgba(0,0,0,0.02)';
                                                    e.currentTarget.style.color = 'var(--sd-muted)';
                                                }
                                            }}
                                        >
                                            <span style={{ fontSize: 15 }}>{tab.icon}</span>
                                            <span>{tab.label}</span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* ── Revenue & Payments Sub-view ── */}
                            {billingSubTab === 'billing' && (
                                <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                                    {/* ── Hero Banner ── */}
                                    <div style={{background:'linear-gradient(135deg,#0f172a 0%,#1e293b 55%,#1e1b4b 100%)',borderRadius:20,padding:'36px 40px',color:'#fff',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:28,position:'relative',overflow:'hidden',boxShadow:'0 8px 40px rgba(15,23,42,0.3)'}}>
                                        <div style={{position:'absolute',top:-80,right:80,width:320,height:320,borderRadius:'50%',background:'rgba(99,102,241,0.07)',pointerEvents:'none'}}/>
                                        <div>
                                            <p style={{margin:'0 0 8px',fontSize:10,fontWeight:700,color:'rgba(165,180,252,0.8)',textTransform:'uppercase',letterSpacing:'.14em'}}>Total Platform MRR</p>
                                            {loadingBilling
                                                ? <div style={{height:56,width:220,borderRadius:12,background:'rgba(255,255,255,0.08)',animation:'pulse 1.5s infinite'}}/>
                                                : <h2 style={{margin:0,fontSize:52,fontWeight:900,letterSpacing:'-0.04em',lineHeight:1}}>₹{safeTotalRevenue.toLocaleString('en-IN')}</h2>}
                                            <p style={{margin:'10px 0 0',fontSize:12,color:'rgba(148,163,184,0.8)',fontWeight:500}}>Across {paidCompanies.length} paid subscriptions</p>
                                        </div>
                                        <div style={{display:'flex',gap:16,flexWrap:'wrap'}}>
                                            <div style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:16,padding:'18px 22px',backdropFilter:'blur(10px)',minWidth:140}}>
                                                <p style={{margin:'0 0 4px',fontSize:9,fontWeight:700,color:'rgba(165,180,252,0.7)',textTransform:'uppercase',letterSpacing:'.12em'}}>Annual Run Rate</p>
                                                {loadingBilling
                                                    ? <div style={{height:28,width:100,borderRadius:8,background:'rgba(255,255,255,0.08)',animation:'pulse 1.5s infinite',marginTop:4}}/>
                                                    : <p style={{margin:0,fontSize:22,fontWeight:900,color:'#a5b4fc'}}>₹{(safeTotalARR/100000).toFixed(1)}L</p>}
                                            </div>
                                            <div style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:16,padding:'18px 22px',backdropFilter:'blur(10px)',minWidth:140}}>
                                                <p style={{margin:'0 0 4px',fontSize:9,fontWeight:700,color:'rgba(165,180,252,0.7)',textTransform:'uppercase',letterSpacing:'.12em'}}>Churned</p>
                                                {loadingBilling
                                                    ? <div style={{height:28,width:40,borderRadius:8,background:'rgba(255,255,255,0.08)',animation:'pulse 1.5s infinite',marginTop:4}}/>
                                                    : <p style={{margin:0,fontSize:22,fontWeight:900,color:'#fca5a5'}}>{safeChurned}</p>}
                                            </div>
                                            <div style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:16,padding:'20px 24px',backdropFilter:'blur(10px)',minWidth:200}}>
                                                <p style={{margin:'0 0 4px',fontSize:10,fontWeight:700,color:'rgba(165,180,252,0.8)',textTransform:'uppercase',letterSpacing:'.1em'}}>Gateway Health</p>
                                                <p style={{margin:'0 0 16px',fontSize:12,color:'rgba(148,163,184,0.7)'}}>Simulate a transaction to verify bridge.</p>
                                                <button onClick={handleTestPayment} className="sd-btn" style={{background:'#fff',color:'#1e1b4b',width:'100%',fontWeight:800,fontSize:12,borderRadius:10}}>Test Checkout Flow</button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* ── Plan Mix KPI Row ── */}
                                    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))',gap:14}}>
                                        {[
                                            {label:'Free Trial', key:'Free Trial', color:'#64748b', bg:'#f8fafc', emoji:'🎁'},
                                            {label:'Starter',    key:'Starter',    color:'#0891b2', bg:'#ecfeff', emoji:'🚀'},
                                            {label:'Business',   key:'Business',   color:'#7c3aed', bg:'#f5f3ff', emoji:'💼'},
                                            {label:'Enterprise', key:'Enterprise', color:'#b45309', bg:'#fffbeb', emoji:'🏢'},
                                        ].map(({label,key,color,bg,emoji})=>(
                                            <div key={key} className="sd-card" style={{padding:'18px 20px',background:bg,border:`1px solid ${color}20`}}>
                                                {loadingBilling
                                                    ? <><div style={{height:32,width:40,borderRadius:8,background:'#e2e8f0',animation:'pulse 1.5s infinite',marginBottom:8}}/><div style={{height:12,width:80,borderRadius:4,background:'#e2e8f0',animation:'pulse 1.5s infinite'}}/></>
                                                    : <><div style={{fontSize:28,fontWeight:900,color,letterSpacing:'-0.03em',lineHeight:1}}>{safePlanCounts[key]??0}</div>
                                                       <div style={{fontSize:11,fontWeight:700,color,opacity:0.7,marginTop:4,textTransform:'uppercase',letterSpacing:'.08em'}}>{emoji} {label}</div></>}
                                            </div>
                                        ))}
                                    </div>

                                    {/* ── Subscription Ledger ── */}
                                    <div className="sd-flat" style={{overflow:'hidden'}}>
                                        <div style={{padding:'20px 24px',borderBottom:'1px solid var(--sd-border)',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                                            <div>
                                                <div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)'}}>Subscription Ledger</div>
                                                <div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500,marginTop:2}}>Real-time company billing data — fetched from MongoDB via /api/superadmin/billing-stats</div>
                                            </div>
                                            <div style={{display:'flex',alignItems:'center',gap:8}}>
                                                <span style={{width:7,height:7,borderRadius:'50%',background:'#22c55e',display:'inline-block'}}/>
                                                <span style={{fontSize:11,fontWeight:700,color:'#16a34a'}}>Live Data</span>
                                            </div>
                                        </div>
                                        <div style={{overflowX:'auto'}}>
                                            <table className="sd-tbl">
                                                <thead><tr>
                                                    <th>Billed Entity</th>
                                                    <th>Plan</th>
                                                    <th style={{textAlign:'right'}}>MRR</th>
                                                    <th>Status</th>
                                                    <th>Joined</th>
                                                    <th style={{textAlign:'right'}}>Actions</th>
                                                </tr></thead>
                                                <tbody>
                                                    {loadingBilling && (
                                                        Array.from({length:4}).map((_,i)=>(
                                                            <tr key={i}>
                                                                {Array.from({length:6}).map((__,j)=>(
                                                                    <td key={j}><div style={{height:16,borderRadius:6,background:'#f1f5f9',animation:'pulse 1.5s infinite',width:j===5?90:j===2?60:'80%'}}/></td>
                                                                ))}
                                                            </tr>
                                                        ))
                                                    )}
                                                    {!loadingBilling && safeLedger.length === 0 && (
                                                        <tr><td colSpan="6">
                                                            <div className="sd-empty" style={{padding:'56px 0'}}>
                                                                <div style={{fontSize:40,marginBottom:12}}>💳</div>
                                                                <p style={{fontWeight:700,color:'var(--sd-heading)',margin:'0 0 6px'}}>No company billing data yet</p>
                                                                <p style={{fontSize:12,color:'var(--sd-muted)',margin:0}}>Companies will appear here once they register and are approved.</p>
                                                            </div>
                                                        </td></tr>
                                                    )}
                                                    {!loadingBilling && safeLedger.map((comp,i) => (
                                                        <tr key={comp._id||i}>
                                                            <td>
                                                                <div style={{fontWeight:700,color:'var(--sd-heading)',fontSize:13}}>{comp.companyName}</div>
                                                                <div style={{fontSize:11,color:'var(--sd-muted)',fontFamily:'monospace',marginTop:1}}>GST: {comp.gstNumber||'—'}</div>
                                                            </td>
                                                            <td><span className={`sd-badge ${comp.subscriptionPlan==='Enterprise'?'bd-indigo':comp.subscriptionPlan==='Business'?'bd-blue':'bd-gray'}`}>{comp.subscriptionPlan}</span></td>
                                                            <td style={{textAlign:'right'}}>
                                                                <span style={{fontWeight:800,fontSize:14,color: comp.mrr>0?'#16a34a':'var(--sd-muted)'}}>
                                                                    {comp.mrr>0 ? `₹${comp.mrr.toLocaleString('en-IN')}` : '—'}
                                                                </span>
                                                            </td>
                                                            <td>
                                                                <span style={{display:'flex',alignItems:'center',gap:5,fontSize:12,fontWeight:600,color:comp.status==='Active'?'var(--sd-success)':comp.status==='Suspended'?'#f59e0b':'var(--sd-muted)'}}>
                                                                    <span style={{width:6,height:6,borderRadius:'50%',background:'currentColor',flexShrink:0}}/>{comp.status}
                                                                </span>
                                                            </td>
                                                            <td style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500}}>{comp.joinedAt ? new Date(comp.joinedAt).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}) : '—'}</td>
                                                            <td><div style={{display:'flex',gap:5,justifyContent:'flex-end',flexWrap:'wrap'}}>
                                                                <button onClick={()=>handleGenerateInvoice(comp)} className="sd-btn sd-primary sd-sm">Invoice PDF</button>
                                                                <button onClick={()=>handleSendReminder(comp)} className="sd-btn sd-sm" style={{background:'#fffbeb',color:'#b45309',border:'none'}}>Remind</button>
                                                                <button onClick={()=>handleManualPaymentOverride(comp,'override')} className="sd-btn sd-success-btn sd-sm">Override Paid</button>
                                                                <button onClick={()=>handleManualPaymentOverride(comp,'extend-trial')} className="sd-btn sd-sm" style={{background:'#eff6ff',color:'#1d4ed8',border:'none'}}>Extend Trial</button>
                                                                <button onClick={()=>handleIssueRefund(comp)} className="sd-btn sd-danger-btn sd-sm">Refund</button>
                                                            </div></td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ── Subscription Plans Sub-view ── */}
                            {billingSubTab === 'plans' && (
                                <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                                    <div className="sd-flat" style={{padding:'20px 24px',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:16}}>
                                        <div>
                                            <div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)'}}>Subscription Plans</div>
                                            <div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500,marginTop:2}}>Configure pricing tiers, feature limits, and module access</div>
                                        </div>
                                        <button onClick={()=>{setIsEditPlanMode(false);setPlanForm({name:'',priceMonthly:0,priceYearly:0,maxEmployees:50,maxHrUsers:3,maxDepartments:10,storageLimitGB:10,modules:{attendance:true,leave:true,payroll:false,performance:false,recruitment:false,training:false,asset:false,expense:false,documents:false,chat:false},isPopular:false,isRecommended:false,yearlyDiscountPercent:20,status:'Active'});setIsPlanModalOpen(true);}} className="sd-btn sd-primary">+ New Plan Tier</button>
                                    </div>
                                    {loadingPlans ? <div className="sd-flat"><div className="sd-empty"><p className="animate-pulse">Loading plans...</p></div></div>
                                    : plans.length===0 ? <div className="sd-flat" style={{border:'2px dashed rgba(0,0,0,0.08)'}}><div className="sd-empty"><p style={{fontWeight:700,color:'var(--sd-heading)'}}>No plans configured</p><p>Click "+ New Plan Tier" to get started</p></div></div>
                                    : <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:20}}>
                                        {plans.map(plan=>(
                                            <div key={plan._id} className="sd-card" style={{padding:24,display:'flex',flexDirection:'column',gap:16,position:'relative',overflow:'hidden'}}>
                                                <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:`linear-gradient(90deg,${plan.isPopular?'#f59e0b,#fcd34d':plan.isRecommended?'#4f46e5,#818cf8':'#e2e8f0,#e2e8f0'})`}}/>
                                                <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
                                                    <div><div style={{fontSize:16,fontWeight:800,color:'var(--sd-heading)',marginBottom:4}}>{plan.name}</div><span className={`sd-badge ${plan.status==='Active'?'bd-green':'bd-gray'}`}>{plan.status}</span></div>
                                                    {plan.isPopular && <span style={{background:'#fef3c7',color:'#92400e',fontSize:9,fontWeight:800,padding:'3px 8px',borderRadius:20,textTransform:'uppercase',letterSpacing:'.04em'}}>★ Popular</span>}
                                                    {plan.isRecommended&&!plan.isPopular && <span style={{background:'#eef2ff',color:'#4338ca',fontSize:9,fontWeight:800,padding:'3px 8px',borderRadius:20,textTransform:'uppercase'}}>Recommended</span>}
                                                </div>
                                                <div style={{paddingBottom:14,borderBottom:'1px solid rgba(0,0,0,0.06)'}}>
                                                    <div style={{display:'flex',alignItems:'baseline',gap:4}}><span style={{fontSize:36,fontWeight:900,letterSpacing:'-0.04em',color:'var(--sd-heading)',lineHeight:1}}>₹{plan.priceMonthly}</span><span style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500}}>/mo</span></div>
                                                    <div style={{fontSize:11,color:'var(--sd-muted)',marginTop:4,display:'flex',alignItems:'center',gap:6}}>₹{plan.priceYearly}/yr <span style={{background:'#dcfce7',color:'#15803d',fontSize:9,fontWeight:800,padding:'2px 6px',borderRadius:4}}>Save {plan.yearlyDiscountPercent}%</span></div>
                                                </div>
                                                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
                                                    {[['Users',plan.maxEmployees===99999?'∞':plan.maxEmployees],['HR Admins',plan.maxHrUsers===999?'∞':plan.maxHrUsers],['Departments',plan.maxDepartments===999?'∞':plan.maxDepartments],['Storage',`${plan.storageLimitGB}GB`]].map(([l,v])=>(
                                                        <div key={l} style={{background:'#f9fafb',borderRadius:8,padding:'8px 10px'}}><div style={{fontSize:9,color:'var(--sd-muted)',fontWeight:700,textTransform:'uppercase',letterSpacing:'.06em'}}>{l}</div><div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)',marginTop:1}}>{v}</div></div>
                                                    ))}
                                                </div>
                                                <div>
                                                    <div style={{fontSize:9,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:8}}>Modules</div>
                                                    <div style={{display:'flex',flexWrap:'wrap',gap:5}}>{Object.keys(plan.modules||{}).map(m=><span key={m} className={plan.modules[m]?'sd-mod-on':'sd-mod-off'}>{m}</span>)}</div>
                                                </div>
                                                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,paddingTop:12,borderTop:'1px solid rgba(0,0,0,0.05)'}}>
                                                    <button onClick={()=>openEditPlanModal(plan)} className="sd-btn" style={{background:'#eef2ff',color:'#4338ca',border:'none',fontSize:12,borderRadius:8}}>Edit Plan</button>
                                                    <button onClick={()=>handlePlanDelete(plan._id)} className="sd-btn sd-danger-btn" style={{fontSize:12,borderRadius:8}}>Delete</button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>}
                                </div>
                            )}

                            {/* ── Coupons Manager Sub-view ── */}
                            {billingSubTab === 'coupons' && (
                                <div className="animate-fadeIn" style={{padding:'4px 0'}}>
                                    <CouponManagement />
                                </div>
                            )}
                        </div>
                    )}

                    {/* ═══════════════════════ USERS ═══════════════════════ */}
                    {activeTab === 'users' && (() => {
                        const uniqueUserCompanies = Array.from(new Set((users || []).map(u => u.company).filter(Boolean)));
                        const filteredUsers = (users || []).filter(user => {
                            const query = userSearchQuery.trim().toLowerCase();
                            const matchesSearch = !query || 
                                user.name?.toLowerCase().includes(query) ||
                                user.email?.toLowerCase().includes(query) ||
                                user.phone?.toLowerCase().includes(query) ||
                                user.id?.toLowerCase().includes(query);
                                
                            const matchesRole = userRoleFilter === 'All' || 
                                (userRoleFilter === 'Admin' && user.role === 'Admin') ||
                                (userRoleFilter === 'HR' && user.role?.toUpperCase() === 'HR') ||
                                (userRoleFilter === 'Employee' && user.role?.toUpperCase() !== 'ADMIN' && user.role?.toUpperCase() !== 'HR');
                                
                            const matchesStatus = userStatusFilter === 'All' || user.status?.toLowerCase() === userStatusFilter.toLowerCase();
                            const matchesCompany = userCompanyFilter === 'All' || user.company === userCompanyFilter;
                            
                            let matchesDate = true;
                            if (user.date) {
                                const dateObj = new Date(user.date);
                                const now = new Date();
                                const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                                const weekStart = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000);
                                const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                                const yearStart = new Date(now.getFullYear(), 0, 1);

                                if (userDateFilter === 'Today') {
                                    matchesDate = dateObj >= todayStart;
                                } else if (userDateFilter === 'Week') {
                                    matchesDate = dateObj >= weekStart;
                                } else if (userDateFilter === 'Month') {
                                    matchesDate = dateObj >= monthStart;
                                } else if (userDateFilter === 'Year') {
                                    matchesDate = dateObj >= yearStart;
                                }
                            } else if (userDateFilter !== 'All') {
                                matchesDate = false;
                            }

                            return matchesSearch && matchesRole && matchesStatus && matchesCompany && matchesDate;
                        });

                        const handleSelectAll = (e) => {
                            if (e.target.checked) {
                                setSelectedUserIds(filteredUsers.map(u => u.id));
                            } else {
                                setSelectedUserIds([]);
                            }
                        };

                        const handleSelectUser = (id) => {
                            if (selectedUserIds.includes(id)) {
                                setSelectedUserIds(selectedUserIds.filter(uId => uId !== id));
                            } else {
                                setSelectedUserIds([...selectedUserIds, id]);
                            }
                        };

                        const handleExportSelected = () => {
                            const selectedUserData = users.filter(u => selectedUserIds.includes(u.id));
                            const headers = ["Name", "Email", "Phone", "Company", "Role", "Status", "Date Joined"];
                            const rows = selectedUserData.map(u => [u.name, u.email, u.phone, u.company, u.role, u.status, u.date ? new Date(u.date).toLocaleDateString() : 'N/A']);
                            const csvContent = "data:text/csv;charset=utf-8," 
                                + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
                            const encodedUri = encodeURI(csvContent);
                            const link = document.createElement("a");
                            link.setAttribute("href", encodedUri);
                            link.setAttribute("download", `HRMS_Users_Export_${Date.now()}.csv`);
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                        };

                        return (
                            <div className="animate-fadeIn sd-flat" style={{overflow:'hidden', display:'flex', flexDirection:'column', gap:20, padding:24}}>
                                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:16, borderBottom:'1px solid var(--sd-border)', paddingBottom:16}}>
                                    <div>
                                        <div style={{fontSize:16,fontWeight:800,color:'var(--sd-heading)'}}>Global User Directory</div>
                                        <div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500,marginTop:2}}>View, moderate, reset credentials, merge, and inspect actions for all database users.</div>
                                    </div>
                                    <div style={{display:'flex', gap:10}}>
                                        <button onClick={() => setIsMergeModalOpen(true)} className="sd-btn sd-ghost sd-sm">🔗 Merge Accounts</button>
                                    </div>
                                </div>

                                {/* Filters and Search Bar */}
                                <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(160px, 1fr))', gap:12, background:'#f9fafb', padding:16, borderRadius:12, border:'1px solid var(--sd-border)'}}>
                                    <div>
                                        <label className="sd-lbl" style={{marginBottom:6}}>Search Users</label>
                                        <input 
                                            type="text" 
                                            value={userSearchQuery} 
                                            onChange={e => setUserSearchQuery(e.target.value)} 
                                            placeholder="Search name, email, phone..." 
                                            className="sd-input"
                                            style={{padding:'8px 12px', fontSize:12}}
                                        />
                                    </div>
                                    <div>
                                        <label className="sd-lbl" style={{marginBottom:6}}>Filter by Company</label>
                                        <select value={userCompanyFilter} onChange={e => setUserCompanyFilter(e.target.value)} className="sd-input sd-select" style={{padding:'8px 12px', fontSize:12, height:'auto'}}>
                                            <option value="All">All Companies</option>
                                            {uniqueUserCompanies.map(c => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="sd-lbl" style={{marginBottom:6}}>Filter by Role</label>
                                        <select value={userRoleFilter} onChange={e => setUserRoleFilter(e.target.value)} className="sd-input sd-select" style={{padding:'8px 12px', fontSize:12, height:'auto'}}>
                                            <option value="All">All Roles</option>
                                            <option value="Admin">Admin / CEO</option>
                                            <option value="HR">HR Specialist</option>
                                            <option value="Employee">Standard Employee</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="sd-lbl" style={{marginBottom:6}}>Filter by Status</label>
                                        <select value={userStatusFilter} onChange={e => setUserStatusFilter(e.target.value)} className="sd-input sd-select" style={{padding:'8px 12px', fontSize:12, height:'auto'}}>
                                            <option value="All">All Statuses</option>
                                            <option value="Active">Active</option>
                                            <option value="Suspended">Suspended</option>
                                            <option value="Inactive">Inactive</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="sd-lbl" style={{marginBottom:6}}>Date Joined</label>
                                        <select value={userDateFilter} onChange={e => setUserDateFilter(e.target.value)} className="sd-input sd-select" style={{padding:'8px 12px', fontSize:12, height:'auto'}}>
                                            <option value="All">All Time</option>
                                            <option value="Today">Registered Today</option>
                                            <option value="Week">This Week</option>
                                            <option value="Month">This Month</option>
                                            <option value="Year">This Year</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Bulk Action Bar */}
                                {selectedUserIds.length > 0 && (
                                    <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', background:'#eef2ff', padding:'12px 20px', borderRadius:10, border:'1px solid #c7d2fe', animation:'fadeIn 0.2s'}}>
                                        <span style={{fontSize:12, fontWeight:700, color:'#4338ca'}}>{selectedUserIds.length} users selected</span>
                                        <div style={{display:'flex', gap:10}}>
                                            <button onClick={handleUserBulkDeactivate} className="sd-btn sd-danger-btn sd-sm" style={{padding:'6px 14px'}}>Bulk Deactivate</button>
                                            <button onClick={handleExportSelected} className="sd-btn sd-primary sd-sm" style={{padding:'6px 14px'}}>Bulk Export (CSV)</button>
                                        </div>
                                    </div>
                                )}

                                {/* User table */}
                                <div style={{overflowX:'auto', border:'1px solid var(--sd-border)', borderRadius:12}}>
                                    <table className="sd-tbl" style={{margin:0}}>
                                        <thead>
                                            <tr>
                                                <th style={{width:30}}><input type="checkbox" onChange={handleSelectAll} checked={filteredUsers.length > 0 && selectedUserIds.length === filteredUsers.length}/></th>
                                                <th>User</th>
                                                <th>Email</th>
                                                <th>Company</th>
                                                <th>Role</th>
                                                <th>Status</th>
                                                <th>Joined</th>
                                                <th style={{textAlign:'right'}}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {loadingUsers ? (
                                                <tr><td colSpan="8"><div className="sd-empty"><p className="animate-pulse">Loading directory entries...</p></div></td></tr>
                                            ) : filteredUsers.length === 0 ? (
                                                <tr><td colSpan="8"><div className="sd-empty"><p>No user profiles match the selected criteria.</p></div></td></tr>
                                            ) : filteredUsers.map((user) => {
                                                const ui = user.name?.charCodeAt(0) % 4;
                                                const isUserChecked = selectedUserIds.includes(user.id);
                                                return (
                                                    <tr key={user.id} style={isUserChecked ? {background:'#f8fafc'} : {}}>
                                                        <td><input type="checkbox" checked={isUserChecked} onChange={() => handleSelectUser(user.id)}/></td>
                                                        <td>
                                                            <div style={{display:'flex',alignItems:'center',gap:10}}>
                                                                <div className="sd-avatar" style={{
                                                                    width:34,
                                                                    height:34,
                                                                    background:['#eef2ff','#f0fdf4','#fffbeb','#fdf2f8'][ui],
                                                                    color:['#4338ca','#15803d','#b45309','#9d174d'][ui],
                                                                    fontSize:11
                                                                }}>
                                                                    {user.name?.substring(0,2).toUpperCase()}
                                                                </div>
                                                                <div>
                                                                    <div style={{fontWeight:700,color:'var(--sd-heading)',fontSize:13}}>{user.name}</div>
                                                                    <div style={{fontSize:11,color:'var(--sd-muted)',marginTop:1}}>{user.phone}</div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td style={{color:'var(--sd-muted)',fontSize:12,fontFamily:'monospace'}}>{user.email}</td>
                                                        <td style={{fontWeight:600,fontSize:12}}>{user.company}</td>
                                                        <td>
                                                            <span className={`sd-badge ${
                                                                user.role === 'Admin' ? 'bd-indigo' : 
                                                                user.role === 'HR' ? 'bd-blue' : 'bd-gray'
                                                            }`}>{user.role}</span>
                                                        </td>
                                                        <td>
                                                            <span className={`sd-badge ${
                                                                user.status === 'Active' ? 'bd-green' : 
                                                                user.status === 'Suspended' ? 'bd-orange' : 'bd-red'
                                                            }`}>{user.status}</span>
                                                        </td>
                                                        <td style={{fontSize:12, color:'var(--sd-muted)'}}>
                                                            {user.date ? new Date(user.date).toLocaleDateString() : 'N/A'}
                                                        </td>
                                                        <td>
                                                            <div style={{display:'flex',gap:4,justifyContent:'flex-end'}}>
                                                                <button onClick={() => handleUserImpersonate(user.id)} className="sd-btn sd-sm" style={{background:'#f5f3ff',color:'#6d28d9',border:'none',padding:'4px 8px',fontSize:11,whiteSpace:'nowrap'}} title="Impersonate / Login As">Login</button>
                                                                <button 
                                                                    onClick={() => {
                                                                        setResetPasswordUserId(user.id);
                                                                        setResetPasswordValue('');
                                                                        setIsResetPasswordModalOpen(true);
                                                                    }} 
                                                                    className="sd-btn sd-ghost sd-sm" 
                                                                    style={{padding:'4px 8px',fontSize:11,whiteSpace:'nowrap'}}
                                                                    title="Force Reset Password"
                                                                >Reset</button>
                                                                <button onClick={() => fetchUserLogs(user.id)} className="sd-btn sd-sm" style={{background:'#eff6ff',color:'#1d4ed8',border:'none',padding:'4px 8px',fontSize:11,whiteSpace:'nowrap'}} title="View Audit Logs">Logs</button>
                                                                {user.status === 'Active' ? (
                                                                    <button onClick={() => handleUserStatusChange(user.id, 'Suspended')} className="sd-btn sd-sm" style={{background:'#fff7ed',color:'#c2410c',border:'none',padding:'4px 8px',fontSize:11,whiteSpace:'nowrap'}} title="Deactivate account">Suspend</button>
                                                                ) : (
                                                                    <button onClick={() => handleUserStatusChange(user.id, 'Active')} className="sd-btn sd-success-btn sd-sm" style={{padding:'4px 8px',fontSize:11,whiteSpace:'nowrap'}} title="Restore account">Restore</button>
                                                                )}
                                                                <button onClick={() => handleUserDelete(user.id)} className="sd-btn sd-danger-btn sd-sm" style={{padding:'4px 8px',fontSize:11,whiteSpace:'nowrap'}} title="Permanently delete account">Delete</button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        );
                    })()}

                    {/* ═══════════════════════ SUPPORT ═══════════════════════ */}
                    {activeTab === 'support' && (
                        <div className="animate-fadeIn sd-flat" style={{overflow:'hidden'}}>
                            <div style={{padding:'20px 24px',borderBottom:'1px solid var(--sd-border)'}}>
                                <div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)'}}>Enterprise Helpdesk</div>
                                <div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500,marginTop:2}}>Company support tickets &amp; resolution tracking</div>
                            </div>
                            <div style={{overflowX:'auto'}}>
                                <table className="sd-tbl">
                                    <thead><tr><th>Company</th><th>Issue Type</th><th>Description</th><th>Status</th><th style={{textAlign:'center'}}>Action</th></tr></thead>
                                    <tbody>
                                        {loadingTickets ? <tr><td colSpan="5"><div className="sd-empty"><p className="animate-pulse">Loading tickets...</p></div></td></tr>
                                        : (tickets||[]).length===0 ? <tr><td colSpan="5"><div className="sd-empty"><p>No open tickets. All clear! ✓</p></div></td></tr>
                                        : tickets.map(t=>(
                                            <tr key={t._id}>
                                                <td><div style={{fontWeight:700,color:'var(--sd-heading)',fontSize:13}}>{t?.companyName}</div><div style={{fontSize:11,color:'var(--sd-muted)',marginTop:1}}>{t?.adminEmail}</div></td>
                                                <td><span className="sd-badge bd-blue">{t?.issueType}</span></td>
                                                <td style={{maxWidth:280,color:'var(--sd-muted)',fontSize:12,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{t?.description}</td>
                                                <td><span className={`sd-badge ${t?.status==='Resolved'?'bd-green':'bd-red'}`}>{t?.status}</span></td>
                                                <td style={{textAlign:'center'}}>{t?.status!=='Resolved'?<button onClick={()=>handleResolveTicket(t._id)} className="sd-btn sd-success-btn sd-sm">Resolve</button>:<span style={{fontSize:12,color:'var(--sd-muted)',fontWeight:600}}>Done ✓</span>}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* ═══════════════════════ TEAM ═══════════════════════ */}
                    {activeTab === 'team' && (
                        <div className="animate-fadeIn sd-flat" style={{overflow:'hidden'}}>
                            <div style={{padding:'20px 24px',borderBottom:'1px solid var(--sd-border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                <div>
                                    <div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)'}}>SA Team Management</div>
                                    <div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500,marginTop:2}}>Super-admin operators and roles</div>
                                </div>
                                <button onClick={()=>{setIsEditTeamMode(false);setTeamForm({name:'',email:'',password:''});setIsTeamModalOpen(true);}} className="sd-btn sd-primary">+ Add Member</button>
                            </div>
                            <div style={{overflowX:'auto'}}>
                                <table className="sd-tbl">
                                    <thead><tr><th>Identity</th><th>Email</th><th>Role</th><th>Status</th><th>2FA</th><th>Actions</th></tr></thead>
                                    <tbody>
                                        {loadingTeam ? <tr><td colSpan="6"><div className="sd-empty"><p className="animate-pulse">Loading team...</p></div></td></tr>
                                        : teamMembers.length===0 ? <tr><td colSpan="6"><div className="sd-empty"><p>No team members found.</p></div></td></tr>
                                        : teamMembers.map(m=>(
                                            <tr key={m._id}>
                                                <td><div style={{display:'flex',alignItems:'center',gap:10}}><div className="sd-avatar" style={{width:34,height:34,background:'#eef2ff',color:'#4338ca',fontSize:11}}>{m.name?.substring(0,2).toUpperCase()}</div><span style={{fontWeight:700,color:'var(--sd-heading)',fontSize:13}}>{m.name}</span></div></td>
                                                <td style={{color:'var(--sd-muted)',fontSize:12}}>{m.email}</td>
                                                <td><span style={{fontSize:11,fontWeight:700,background:'#f1f5f9',padding:'3px 8px',borderRadius:6}}>{m.subRole || 'Owner'}</span></td>
                                                <td><span className="sd-badge bd-green">Active</span></td>
                                                <td>{m.twoFactorEnabled ? <span style={{fontSize:10,color:'#16a34a',fontWeight:700}}>Enabled</span> : <span style={{fontSize:10,color:'#dc2626',fontWeight:700}}>Disabled</span>}</td>
                                                <td>
                                                    <div style={{display:'flex',gap:8}}>
                                                        <button onClick={()=>openEditTeamModal(m)} className="sd-btn sd-sm" style={{background:'#eff6ff',color:'#1d4ed8',border:'none'}}>Edit</button>
                                                        <button onClick={()=>openTeamLogsModal(m._id)} className="sd-btn sd-sm" style={{background:'#f3f4f6',color:'#475569',border:'none'}}>Logs</button>
                                                        <button onClick={()=>triggerDeleteTeamConfirm(m)} className="sd-btn sd-danger-btn sd-sm">Remove</button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* ═══════════════════════ BROADCAST ═══════════════════════ */}
                    {activeTab === 'broadcast' && (
                        <div className="animate-fadeIn" style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20,alignItems:'start'}}>
                            <div className="sd-flat" style={{padding:28}}>
                                <div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)',marginBottom:4}}>Send Broadcast</div>
                                <div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500,marginBottom:24}}>Push announcements to all companies or specific segments</div>
                                <form onSubmit={handleSendBroadcast} style={{display:'flex',flexDirection:'column',gap:16}}>
                                    <div><label className="sd-lbl">Title *</label><input value={broadcastForm.title} onChange={e=>setBroadcastForm({...broadcastForm,title:e.target.value})} className="sd-input" required placeholder="Announcement title"/></div>
                                    <div><label className="sd-lbl">Message *</label><textarea value={broadcastForm.message} onChange={e=>setBroadcastForm({...broadcastForm,message:e.target.value})} className="sd-input" required placeholder="Broadcast content..." rows={4} style={{resize:'vertical'}}/></div>
                                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                                        <div><label className="sd-lbl">Priority</label><select value={broadcastForm.priority} onChange={e=>setBroadcastForm({...broadcastForm,priority:e.target.value})} className="sd-input sd-select"><option>Standard</option><option>High</option><option>Critical</option></select></div>
                                        <div><label className="sd-lbl">Audience</label><select value={broadcastForm.targetAudience} onChange={e=>setBroadcastForm({...broadcastForm,targetAudience:e.target.value})} className="sd-input sd-select"><option>All</option><option>Active</option><option>Trial</option><option>Enterprise</option></select></div>
                                    </div>
                                    <div><label className="sd-lbl">Channels</label>
                                        <div style={{display:'flex',gap:16,marginTop:6}}>
                                            {[['email','Email'],['sms','SMS'],['inApp','In-App']].map(([k,l])=>(
                                                <label key={k} style={{display:'flex',alignItems:'center',gap:8,fontSize:12,fontWeight:600,cursor:'pointer'}}>
                                                    <input type="checkbox" checked={broadcastForm.channels[k]} onChange={e=>setBroadcastForm({...broadcastForm,channels:{...broadcastForm.channels,[k]:e.target.checked}})} style={{accentColor:'var(--sd-primary)'}}/>
                                                    {l}
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                    <div><label className="sd-lbl">Scheduled At (optional)</label><input type="datetime-local" value={broadcastForm.scheduledAt} onChange={e=>setBroadcastForm({...broadcastForm,scheduledAt:e.target.value})} className="sd-input"/></div>
                                    <button type="submit" disabled={sendingBroadcast} className="sd-btn sd-primary" style={{marginTop:4}}>{sendingBroadcast?'Sending...':'Send Broadcast'}</button>
                                </form>
                            </div>
                            <div className="sd-flat" style={{overflow:'hidden'}}>
                                <div style={{padding:'20px 24px',borderBottom:'1px solid var(--sd-border)'}}><div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)'}}>Broadcast History</div></div>
                                {loadingBroadcasts ? <div className="sd-empty"><p className="animate-pulse">Loading...</p></div>
                                : (broadcasts||[]).length===0 ? <div className="sd-empty"><p>No broadcasts sent yet.</p></div>
                                : <div style={{maxHeight:500,overflowY:'auto'}}>
                                    {broadcasts.map((b,i)=>(
                                        <div key={i} style={{padding:'16px 24px',borderBottom:'1px solid var(--sd-border)',display:'flex',flexDirection:'column',gap:4}}>
                                            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
                                                <span style={{fontWeight:700,color:'var(--sd-heading)',fontSize:13}}>{b.title}</span>
                                                <span className={`sd-badge ${b.priority==='Critical'?'bd-red':b.priority==='High'?'bd-amber':'bd-gray'}`}>{b.priority}</span>
                                            </div>
                                            <p style={{margin:0,fontSize:12,color:'var(--sd-muted)',lineHeight:1.5}}>{b.message}</p>
                                            <div style={{fontSize:10,color:'var(--sd-muted)',fontWeight:600,marginTop:4}}>{b.targetAudience} · {new Date(b.createdAt).toLocaleString()}</div>
                                        </div>
                                    ))}
                                </div>}
                            </div>
                        </div>
                    )}

                    {/* ═══════════════════════ SETTINGS ═══════════════════════ */}
                    {activeTab === 'settings' && (() => {
                        const moduleLabels = {attendance:'Attendance',leave:'Leave Management',payroll:'Payroll',performance:'Performance',recruitment:'Recruitment',training:'Training',asset:'Asset Management',expense:'Expense Management',document:'Document Management',chat:'Chat & Messaging',announcements:'Announcements',reports:'Reports & Analytics',shift:'Shift Management',overtime:'Overtime'};
                        return (
                            <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20,maxWidth:900}}>
                                {loadingSettings ? <div className="sd-flat"><div className="sd-empty"><p className="animate-pulse">Loading settings...</p></div></div>
                                : settings && (
                                    <form onSubmit={handleSaveSettings} style={{display:'flex',flexDirection:'column',gap:20}}>
                                        {/* Maintenance */}
                                        <div className="sd-section-card">
                                            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',paddingBottom:20,borderBottom:'1px solid var(--sd-border)',marginBottom:20}}>
                                                <div><div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)'}}>Maintenance Mode</div><div style={{fontSize:12,color:'var(--sd-muted)',marginTop:4}}>Locks all operations for platform maintenance</div></div>
                                                <label className="sd-tog"><input type="checkbox" checked={settings.maintenanceMode||false} onChange={e=>setSettings({...settings,maintenanceMode:e.target.checked})}/><span className="sd-tog-slider"/></label>
                                            </div>
                                            {settings.maintenanceMode && (
                                                <div style={{marginBottom:16, display:'flex', flexDirection:'column', gap:12}}>
                                                    <div>
                                                        <label className="sd-lbl">Maintenance Level</label>
                                                        <select value={settings.maintenanceType || 'Full'} onChange={e=>setSettings({...settings,maintenanceType:e.target.value})} className="sd-input sd-select">
                                                            <option value="Full">Full (Block Platform Entirely)</option>
                                                            <option value="Partial">Partial (Read-Only Mode Enabled)</option>
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label className="sd-lbl">Maintenance Message</label>
                                                        <textarea value={settings.maintenanceMessage||''} onChange={e=>setSettings({...settings,maintenanceMessage:e.target.value})} className="sd-input" rows={2}/>
                                                    </div>
                                                </div>
                                            )}
                                            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
                                                <div><label className="sd-lbl">App Version</label><input type="text" value={settings.appVersion||'1.0.0'} onChange={e=>setSettings({...settings,appVersion:e.target.value})} className="sd-input"/></div>
                                                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',background:'#f9fafb',borderRadius:10,padding:'12px 16px'}}>
                                                    <div><div style={{fontSize:12,fontWeight:700,color:'var(--sd-heading)'}}>Force Update</div><div style={{fontSize:11,color:'var(--sd-muted)'}}>Enforce update on all devices</div></div>
                                                    <label className="sd-tog"><input type="checkbox" checked={settings.forceUpdate||false} onChange={e=>setSettings({...settings,forceUpdate:e.target.checked})}/><span className="sd-tog-slider"/></label>
                                                </div>
                                            </div>
                                        </div>
                                        {/* Feature Flags */}
                                        <div className="sd-section-card">
                                            <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)',marginBottom:20}}>Feature Flag Controllers</div>
                                            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
                                                {Object.keys(moduleLabels).map(m=>(
                                                    <div key={m} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'12px 16px',border:'1px solid var(--sd-border)',borderRadius:10}}>
                                                        <span style={{fontSize:12,fontWeight:600,color:'var(--sd-body)'}}>{moduleLabels[m]}</span>
                                                        <label className="sd-tog"><input type="checkbox" checked={settings.modules?.[m]??true} onChange={e=>setSettings({...settings,modules:{...(settings.modules||{}),[m]:e.target.checked}})}/><span className="sd-tog-slider"/></label>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                        {/* Localization */}
                                        <div className="sd-section-card">
                                            <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)',marginBottom:20}}>Default Localization & Formats</div>
                                            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr 1fr',gap:16}}>
                                                <div><label className="sd-lbl">Language</label><select value={settings.defaultLanguage||'English'} onChange={e=>setSettings({...settings,defaultLanguage:e.target.value})} className="sd-input sd-select"><option>English</option><option>Hindi</option></select></div>
                                                <div><label className="sd-lbl">Timezone</label><select value={settings.defaultTimezone||'UTC'} onChange={e=>setSettings({...settings,defaultTimezone:e.target.value})} className="sd-input sd-select"><option>UTC</option><option>Asia/Kolkata</option><option>America/New_York</option></select></div>
                                                <div><label className="sd-lbl">Currency</label><select value={settings.defaultCurrency||'INR'} onChange={e=>setSettings({...settings,defaultCurrency:e.target.value})} className="sd-input sd-select"><option>INR</option><option>USD</option><option>EUR</option></select></div>
                                                <div><label className="sd-lbl">Date Format</label><select value={settings.dateFormat||'YYYY-MM-DD'} onChange={e=>setSettings({...settings,dateFormat:e.target.value})} className="sd-input sd-select"><option>YYYY-MM-DD</option><option>DD/MM/YYYY</option><option>MM-DD-YYYY</option></select></div>
                                            </div>
                                        </div>
                                        {/* Global Limits */}
                                        <div className="sd-section-card">
                                            <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)',marginBottom:20}}>Global Limits & Constraints</div>
                                            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:16}}>
                                                <div><label className="sd-lbl">Storage Limit Per Company (GB)</label><input type="number" value={settings.storageLimitPerCompanyGB||10} onChange={e=>setSettings({...settings,storageLimitPerCompanyGB:Number(e.target.value)})} className="sd-input"/></div>
                                                <div><label className="sd-lbl">File Upload Size Limit (MB)</label><input type="number" value={settings.fileUploadSizeLimitMB||10} onChange={e=>setSettings({...settings,fileUploadSizeLimitMB:Number(e.target.value)})} className="sd-input"/></div>
                                                <div><label className="sd-lbl">API Rate Limit (Req/Min)</label><input type="number" value={settings.apiRateLimit||100} onChange={e=>setSettings({...settings,apiRateLimit:Number(e.target.value)})} className="sd-input"/></div>
                                            </div>
                                        </div>
                                        {/* Legal & Policy */}
                                        <div className="sd-section-card">
                                            <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)',marginBottom:20}}>Legal & Compliance Policies</div>
                                            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:16}}>
                                                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',background:'#f9fafb',borderRadius:10,padding:'12px 16px'}}>
                                                    <div><div style={{fontSize:12,fontWeight:700,color:'var(--sd-heading)'}}>GDPR Compliance Tools</div><div style={{fontSize:11,color:'var(--sd-muted)'}}>Enable GDPR erasure & export requests</div></div>
                                                    <label className="sd-tog"><input type="checkbox" checked={settings.gdprToolsEnabled||false} onChange={e=>setSettings({...settings,gdprToolsEnabled:e.target.checked})}/><span className="sd-tog-slider"/></label>
                                                </div>
                                                <div><label className="sd-lbl">Data Retention Bounds (Months)</label><input type="number" value={settings.dataRetentionMonths||12} onChange={e=>setSettings({...settings,dataRetentionMonths:Number(e.target.value)})} className="sd-input"/></div>
                                            </div>
                                            <div style={{display:'flex',flexDirection:'column',gap:16}}>
                                                <div><label className="sd-lbl">Terms & Conditions Content</label><textarea value={settings.termsAndConditions||''} onChange={e=>setSettings({...settings,termsAndConditions:e.target.value})} className="sd-input" rows={3} placeholder="Terms of Service details..."/></div>
                                                <div><label className="sd-lbl">Privacy Policy Content</label><textarea value={settings.privacyPolicy||''} onChange={e=>setSettings({...settings,privacyPolicy:e.target.value})} className="sd-input" rows={3} placeholder="Privacy Guidelines details..."/></div>
                                                <div><label className="sd-lbl">Refund Policy Content</label><textarea value={settings.refundPolicy||''} onChange={e=>setSettings({...settings,refundPolicy:e.target.value})} className="sd-input" rows={3} placeholder="Refund policies details..."/></div>
                                            </div>
                                        </div>
                                        {/* Branding */}
                                        <div className="sd-section-card">
                                            <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)',marginBottom:20}}>Platform Branding</div>
                                            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
                                                <div><label className="sd-lbl">Platform Name</label><input type="text" value={settings.platformName||''} onChange={e=>setSettings({...settings,platformName:e.target.value})} className="sd-input" placeholder="HRMS Platform"/></div>
                                                <div><label className="sd-lbl">Support Email</label><input type="email" value={settings.supportEmail||''} onChange={e=>setSettings({...settings,supportEmail:e.target.value})} className="sd-input" placeholder="support@company.com"/></div>
                                            </div>
                                        </div>
                                        {/* SMTP */}
                                        <div className="sd-section-card">
                                            <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)',marginBottom:20}}>SMTP Email Gateway</div>
                                            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
                                                {[['SMTP Host','smtpHost','mail.example.com'],['SMTP Port','smtpPort','587'],['SMTP User','smtpUser','user@example.com']].map(([l,k,ph])=><div key={k}><label className="sd-lbl">{l}</label><input type="text" value={settings[k]||''} onChange={e=>setSettings({...settings,[k]:e.target.value})} className="sd-input" placeholder={ph}/></div>)}
                                                <div><label className="sd-lbl">SMTP Password</label><input type="password" value={settings.smtpPass||''} onChange={e=>setSettings({...settings,smtpPass:e.target.value})} className="sd-input" placeholder="••••••••"/></div>
                                            </div>
                                        </div>
                                        {/* Twilio SMS */}
                                        <div className="sd-section-card">
                                            <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)',marginBottom:20}}>Twilio SMS Gateway</div>
                                            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
                                                <div><label className="sd-lbl">SMS Provider</label><input type="text" value={settings.smsProvider||'Twilio'} onChange={e=>setSettings({...settings,smsProvider:e.target.value})} className="sd-input" placeholder="Twilio"/></div>
                                                <div><label className="sd-lbl">Twilio Phone Number (Sender ID)</label><input type="text" value={settings.smsSenderId||''} onChange={e=>setSettings({...settings,smsSenderId:e.target.value})} className="sd-input" placeholder="+1234567890"/></div>
                                                <div style={{gridColumn:'span 2'}}><label className="sd-lbl">Twilio Credentials (ACCOUNT_SID:AUTH_TOKEN)</label><input type="password" value={settings.smsApiKey||''} onChange={e=>setSettings({...settings,smsApiKey:e.target.value})} className="sd-input" placeholder="ACxxx:authxxx"/></div>
                                            </div>
                                        </div>
                                        <button type="submit" disabled={savingSettings} className="sd-btn sd-primary" style={{padding:'14px 32px',fontSize:14,borderRadius:12}}>{savingSettings?'Saving...':'Save Configuration'}</button>
                                    </form>
                                )}
                            </div>
                        );
                    })()}

                    {/* ═══════════════════════ INTEGRATIONS ═══════════════════════ */}
                    {activeTab === 'integrations' && (
                        <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20,maxWidth:900}}>
                            {isIntegrationLoading ? <div className="sd-flat"><div className="sd-empty"><p className="animate-pulse">Loading integrations...</p></div></div> : (<>
                                <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:16}}>
                                    <div className="sd-card" style={{padding:20}}><div style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:8}}>Total API Requests</div><div style={{fontSize:28,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.03em'}}>{integrationConfig?.usageMetrics?.totalRequests||0}</div></div>
                                    <div className="sd-card" style={{padding:20}}><div style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:8}}>Webhook Deliveries</div><div style={{fontSize:28,fontWeight:900,color:'var(--sd-success)',letterSpacing:'-0.03em'}}>{integrationConfig?.usageMetrics?.webhookDeliveries||0}</div></div>
                                    <div className="sd-card" style={{padding:20}}><div style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:8}}>Last Transmission</div><div style={{fontSize:12,fontWeight:700,color:'var(--sd-body)',marginTop:8}}>{integrationConfig?.usageMetrics?.lastUsedAt?new Date(integrationConfig.usageMetrics.lastUsedAt).toLocaleString():'—'}</div></div>
                                </div>
                                <div className="sd-section-card">
                                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
                                        <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)'}}>System API Key</div>
                                        <a href="/api-docs" target="_blank" className="sd-btn sd-ghost" style={{padding:'4px 10px',fontSize:11,height:'auto',textDecoration:'none'}}>View API Docs ↗</a>
                                    </div>
                                    <p style={{margin:'0 0 16px',fontSize:12,color:'var(--sd-muted)'}}>Inject this token in external request headers for secure access.</p>
                                    <div style={{display:'flex',gap:10,alignItems:'center'}}>
                                        <div style={{flex:1,background:'#0f172a',padding:'12px 16px',borderRadius:10,fontFamily:'monospace',fontSize:12,color:'#818cf8',overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'}}>{showApiKey?integrationConfig?.apiKey:'••••••••••••••••••••••••••••••••••••••••••••••'}</div>
                                        <button onClick={()=>setShowApiKey(!showApiKey)} className="sd-btn sd-ghost">{showApiKey?'Hide':'Reveal'}</button>
                                        <button onClick={handleRegenerateKey} className="sd-btn sd-danger-btn">Cycle Key</button>
                                    </div>
                                </div>
                                <div className="sd-section-card">
                                    <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)',marginBottom:4}}>Webhook Endpoint</div>
                                    <p style={{margin:'0 0 16px',fontSize:12,color:'var(--sd-muted)'}}>Route platform events to your external servers in real-time.</p>
                                    <form onSubmit={handleSaveWebhook} style={{display:'flex',flexDirection:'column',gap:14}}>
                                        <div><label className="sd-lbl">Webhook URL</label><input type="url" placeholder="https://yourserver.com/webhooks" value={webhookInput} onChange={e=>setWebhookInput(e.target.value)} className="sd-input sd-mono" required/></div>
                                        <div style={{background:'#f9fafb',padding:'12px 16px',borderRadius:10,border:'1px solid var(--sd-border)'}}><div className="sd-lbl" style={{marginBottom:4}}>Signing Secret</div><div style={{fontSize:12,fontFamily:'monospace',color:'var(--sd-body)',fontWeight:600}}>{integrationConfig?.webhookSecret||'—'}</div></div>
                                        <button type="submit" className="sd-btn sd-primary" style={{alignSelf:'flex-start'}}>Deploy Webhook</button>
                                    </form>
                                </div>
                                <div className="sd-section-card">
                                    <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)',marginBottom:4}}>Notification Channels</div>
                                    <p style={{margin:'0 0 20px',fontSize:12,color:'var(--sd-muted)'}}>Connect Slack, Teams, and WhatsApp for automated event notifications.</p>
                                    <form onSubmit={handleSaveChannels} style={{display:'flex',flexDirection:'column',gap:16}}>
                                        <div><label className="sd-lbl">Slack Incoming Webhook</label><input type="url" placeholder="https://hooks.slack.com/services/..." value={slackUrl||''} onChange={e=>setSlackUrl(e.target.value)} className="sd-input sd-mono"/></div>
                                        <div><label className="sd-lbl">MS Teams Webhook</label><input type="url" placeholder="https://yourcompany.webhook.office.com/..." value={teamsUrl||''} onChange={e=>setTeamsUrl(e.target.value)} className="sd-input sd-mono"/></div>
                                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                                            <div><label className="sd-lbl">WhatsApp Access Token</label><input type="password" placeholder="EAABw..." value={waToken||''} onChange={e=>setWaToken(e.target.value)} className="sd-input sd-mono"/></div>
                                            <div><label className="sd-lbl">WhatsApp Phone ID</label><input type="text" placeholder="109283746..." value={waPhoneId||''} onChange={e=>setWaPhoneId(e.target.value)} className="sd-input sd-mono"/></div>
                                        </div>
                                        <button type="submit" className="sd-btn sd-success-btn" style={{alignSelf:'flex-start'}}>Save Channels</button>
                                    </form>
                                </div>
                                <div className="sd-section-card">
                                    <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)',marginBottom:4}}>Third-Party Connectors (Industry Integrations)</div>
                                    <p style={{margin:'0 0 20px',fontSize:12,color:'var(--sd-muted)'}}>Manage OAuth connections and API keys for external business tools.</p>
                                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
                                        {/* Zoom */}
                                        <div style={{padding:16,border:'1px solid var(--sd-border)',borderRadius:12,background:'#f8fafc',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                            <div>
                                                <div style={{fontSize:14,fontWeight:700,color:'var(--sd-heading)'}}>Zoom (Interviews)</div>
                                                <div style={{fontSize:11,color:integrationConfig?.zoomToken?.connected?'#16a34a':'var(--sd-muted)',marginTop:4,fontWeight:600}}>{integrationConfig?.zoomToken?.connected?'OAuth Connected':'Not Connected'}</div>
                                            </div>
                                            {integrationConfig?.zoomToken?.connected ? (
                                                <button className="sd-btn sd-ghost" disabled>Connected</button>
                                            ) : (
                                                <button onClick={() => window.location.href = `/api/integrations/zoom/auth?token=${localStorage.getItem('authToken')}`} className="sd-btn sd-primary" style={{textDecoration:'none',padding:'6px 12px',fontSize:12,height:'auto'}}>Connect OAuth</button>
                                            )}
                                        </div>
                                        {/* Google Workspace */}
                                        <div style={{padding:16,border:'1px solid var(--sd-border)',borderRadius:12,background:'#f8fafc',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                            <div>
                                                <div style={{fontSize:14,fontWeight:700,color:'var(--sd-heading)'}}>Google Workspace</div>
                                                <div style={{fontSize:11,color:integrationConfig?.googleWorkspaceToken?.connected?'#16a34a':'var(--sd-muted)',marginTop:4,fontWeight:600}}>{integrationConfig?.googleWorkspaceToken?.connected?'OAuth Connected':'Not Connected'}</div>
                                            </div>
                                            {integrationConfig?.googleWorkspaceToken?.connected ? (
                                                <button className="sd-btn sd-ghost" disabled>Connected</button>
                                            ) : (
                                                <button onClick={() => window.location.href = `/api/integrations/google/auth?token=${localStorage.getItem('authToken')}`} className="sd-btn sd-primary" style={{textDecoration:'none',padding:'6px 12px',fontSize:12,height:'auto'}}>Connect OAuth</button>
                                            )}
                                        </div>
                                        {/* QuickBooks */}
                                        <div style={{padding:16,border:'1px solid var(--sd-border)',borderRadius:12,background:'#f8fafc',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                            <div>
                                                <div style={{fontSize:14,fontWeight:700,color:'var(--sd-heading)'}}>QuickBooks (Payroll)</div>
                                                <div style={{fontSize:11,color:integrationConfig?.quickbooksConfig?.connected?'#16a34a':'var(--sd-muted)',marginTop:4,fontWeight:600}}>{integrationConfig?.quickbooksConfig?.connected?'API Connected':'Not Connected'}</div>
                                            </div>
                                            <button className="sd-btn sd-ghost" onClick={()=>toast('Connect to QuickBooks prompt would open here.')}>Configure</button>
                                        </div>
                                        {/* Tally */}
                                        <div style={{padding:16,border:'1px solid var(--sd-border)',borderRadius:12,background:'#f8fafc',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                            <div>
                                                <div style={{fontSize:14,fontWeight:700,color:'var(--sd-heading)'}}>Tally ERP</div>
                                                <div style={{fontSize:11,color:integrationConfig?.tallyConfig?.connected?'#16a34a':'var(--sd-muted)',marginTop:4,fontWeight:600}}>{integrationConfig?.tallyConfig?.connected?'API Connected':'Not Connected'}</div>
                                            </div>
                                            <button className="sd-btn sd-ghost" onClick={()=>toast('Tally URL config prompt would open here.')}>Configure</button>
                                        </div>
                                        {/* Biometrics */}
                                        <div style={{padding:16,border:'1px solid var(--sd-border)',borderRadius:12,background:'#f8fafc',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                            <div>
                                                <div style={{fontSize:14,fontWeight:700,color:'var(--sd-heading)'}}>Biometric Devices</div>
                                                <div style={{fontSize:11,color:integrationConfig?.biometricConfig?.connected?'#16a34a':'var(--sd-muted)',marginTop:4,fontWeight:600}}>{integrationConfig?.biometricConfig?.connected?'IP Configured':'Not Configured'}</div>
                                            </div>
                                            <button className="sd-btn sd-ghost" onClick={()=>toast('Biometric Device IP config prompt would open here.')}>Configure</button>
                                        </div>
                                    </div>
                                </div>
                            </>)}
                        </div>
                    )}

                    {/* ═══════════════════════ SSO ═══════════════════════ */}
                    {activeTab === 'sso' && (
                        <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20,maxWidth:900}}>
                            {loadingSso ? <div className="sd-flat"><div className="sd-empty"><p className="animate-pulse">Loading SSO data...</p></div></div> : (<>
                                {ssoAnalytics && (
                                    <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:16}}>
                                        {[['Total SSO Logins',ssoAnalytics.totalLogins],['Success Rate',`${ssoAnalytics.successRate||0}%`],['Failures Today',ssoAnalytics.failuresToday||0]].map(([l,v])=>(
                                            <div key={l} className="sd-card" style={{padding:20}}><div style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:8}}>{l}</div><div style={{fontSize:28,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.03em'}}>{v}</div></div>
                                        ))}
                                    </div>
                                )}
                                <div className="sd-flat" style={{overflow:'hidden'}}>
                                    <div style={{padding:'20px 24px',borderBottom:'1px solid var(--sd-border)'}}><div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)'}}>SSO Event Logs</div></div>
                                    {(ssoLogs||[]).length===0 ? <div className="sd-empty"><p>No SSO events recorded.</p></div> : (
                                        <div style={{overflowX:'auto'}}>
                                            <table className="sd-tbl">
                                                <thead><tr><th>User</th><th>Company</th><th>Provider</th><th>Status</th><th>Time</th></tr></thead>
                                                <tbody>{ssoLogs.map((log,i)=>(
                                                    <tr key={i}>
                                                        <td style={{fontWeight:600,color:'var(--sd-heading)',fontSize:13}}>{log.userEmail||log.email}</td>
                                                        <td style={{fontSize:12,color:'var(--sd-muted)'}}>{log.companyName}</td>
                                                        <td><span className="sd-badge bd-blue">{log.provider}</span></td>
                                                        <td><span className={`sd-badge ${log.status==='Success'?'bd-green':'bd-red'}`}>{log.status}</span></td>
                                                        <td style={{fontSize:11,color:'var(--sd-muted)'}}>{new Date(log.timestamp||log.createdAt).toLocaleString()}</td>
                                                    </tr>
                                                ))}</tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                                {settings && (
                                    <div className="sd-section-card">
                                        <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)',marginBottom:20}}>SSO Provider Configuration</div>
                                        <div style={{display:'flex',flexDirection:'column',gap:14}}>
                                            {[['Google Client ID','googleClientId','123-abc.apps.googleusercontent.com'],['Google Client Secret','googleClientSecret','••••••••'],['Microsoft App ID','microsoftClientId','xxxxxxxx-xxxx-xxxx-xxxx'],['Okta Domain','oktaDomain','yourcompany.okta.com']].map(([l,k,ph])=>(
                                                <div key={k}><label className="sd-lbl">{l}</label><input type={k.includes('Secret')?'password':'text'} value={settings[k]||''} onChange={e=>setSettings({...settings,[k]:e.target.value})} className="sd-input sd-mono" placeholder={ph}/></div>
                                            ))}
                                            <button onClick={handleSaveSettings} className="sd-btn sd-primary" style={{alignSelf:'flex-start',marginTop:4}}>Save SSO Config</button>
                                        </div>
                                    </div>
                                )}
                            </>)}
                        </div>
                    )}

                    {/* ═══════════════════════ HR OVERSIGHT ═══════════════════════ */}
                    {activeTab === 'hr-oversight' && (
                        <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                            <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:16}}>
                                <div className="sd-card" style={{padding:16}}><div style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:10}}>Platform Payroll</div><div style={{fontSize:24,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.03em'}}>₹{(hrSummary.totalPlatformPayroll/100000).toFixed(2)}L</div><div style={{fontSize:11,color:'var(--sd-muted)',marginTop:4}}>/month</div></div>
                                <div className="sd-card" style={{padding:16}}><div style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:10}}>Avg Attendance</div><div style={{fontSize:24,fontWeight:900,color:'var(--sd-success)',letterSpacing:'-0.03em'}}>87.5%</div><div style={{fontSize:11,color:'var(--sd-muted)',marginTop:4}}>global average</div></div>
                                <div className="sd-card" style={{padding:16}}><div style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:10}}>KPI Completion</div><div style={{fontSize:24,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.03em'}}>82%</div><div style={{fontSize:11,color:'var(--sd-muted)',marginTop:4}}>performance cycles</div></div>
                                <div className="sd-card" style={{padding:16}}><div style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:10}}>Active Recruitment</div><div style={{fontSize:24,fontWeight:900,color:'var(--sd-success)',letterSpacing:'-0.03em'}}>{hrSummary.totalCompanies > 0 ? (hrSummary.totalPlatformCandidates / hrSummary.totalCompanies).toFixed(1) : 0}</div><div style={{fontSize:11,color:'var(--sd-muted)',marginTop:4}}>avg per tenant</div></div>
                                <div className="sd-card" style={{padding:16,background:'#fff9f9',border:'1px solid #fecaca'}}><div style={{fontSize:10,fontWeight:700,color:'#ef4444',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:10}}>Risk Alerts</div><div style={{fontSize:24,fontWeight:900,color:'#dc2626',letterSpacing:'-0.03em'}}>{hrOversightData.filter(d=>d.flagged).length}</div><div style={{fontSize:11,color:'#ef4444',marginTop:4}}>flagged tenants</div></div>
                            </div>
                            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
                                <div className="sd-flat" style={{padding:24}}>
                                    <div style={{fontSize:12,fontWeight:700,color:'var(--sd-heading)',marginBottom:20}}>Salary Disbursement Trends</div>
                                    <div style={{height:220}}>
                                        {chartTrendsData.length > 0 && chartTrendsData.some(d => d.totalSalaryDisbursed > 0) ? (
                                            <AreaChart width={500} height={220} data={chartTrendsData} margin={{top:10,right:10,left:-10,bottom:0}}>
                                                <defs>
                                                    <linearGradient id="cg1" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.15}/>
                                                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                                                    </linearGradient>
                                                </defs>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/>
                                                <XAxis dataKey="month" stroke="#94a3b8" fontSize={10} tickLine={false}/>
                                                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false}/>
                                                <ChartTooltip contentStyle={{borderRadius:10,border:'none',boxShadow:'0 4px 20px rgba(0,0,0,.12)',fontFamily:'Inter,sans-serif'}}/>
                                                <Area type="monotone" dataKey="totalSalaryDisbursed" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#cg1)"/>
                                            </AreaChart>
                                        ) : (
                                            <div style={{display:'flex',justifyContent:'center',alignItems:'center',height:'100%',color:'var(--sd-muted)',fontSize:13}}>No data available</div>
                                        )}
                                    </div>
                                </div>
                                <div className="sd-flat" style={{padding:24}}>
                                    <div style={{fontSize:12,fontWeight:700,color:'var(--sd-heading)',marginBottom:20}}>Monthly Hiring Velocity</div>
                                    <div style={{height:220, display:'flex', alignItems:'center', justifyContent:'center'}}>
                                        {chartTrendsData.length > 0 && chartTrendsData.some(d => d.activeHires > 0) ? (
                                            <CustomBarChart data={chartTrendsData} dataKey="activeHires" xDataKey="month" fill="#10b981" />
                                        ) : (
                                            <div style={{display:'flex',justifyContent:'center',alignItems:'center',height:'100%',color:'var(--sd-muted)',fontSize:13}}>No data available</div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="sd-flat" style={{overflow:'hidden'}}>
                                <div style={{padding:'20px 24px',borderBottom:'1px solid var(--sd-border)'}}><div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)'}}>Global Tenant Audit Console</div><div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500,marginTop:2}}>Real-time HR oversight tracking across all tenant companies</div></div>
                                {isHrLoading ? <div className="sd-empty"><p className="animate-pulse">Aggregating data...</p></div> : (
                                    <div style={{overflowX:'auto'}}>
                                        <table className="sd-tbl">
                                            <thead><tr><th>Company</th><th>Employees</th><th>Attendance</th><th>Active Leave</th><th>Payroll Status</th><th>KPI %</th><th>Training %</th><th>Flags</th></tr></thead>
                                            <tbody>
                                                {hrOversightData.length===0 ? <tr><td colSpan="8"><div className="sd-empty"><p>No HR oversight data available.</p></div></td></tr>
                                                : hrOversightData.map((row,i)=>(
                                                    <tr key={i} style={{background: row.flagged ? '#fff0f0' : 'transparent'}}>
                                                        <td style={{fontWeight:700,color:'var(--sd-heading)',fontSize:13}}>{row.companyName}</td>
                                                        <td>{row.totalEmployees}</td>
                                                        <td style={{color:row.lowAttendanceFlag?'#dc2626':'inherit'}}>{row.attendanceRate}%</td>
                                                        <td>{row.activeLeaveCount} <span style={{fontSize:10,color:'#94a3b8'}}>({row.topLeaveType})</span></td>
                                                        <td style={{color:row.pendingPayroll?'#d97706':'#16a34a'}}>{row.pendingPayroll?'Pending':'Disbursed'}</td>
                                                        <td>{row.kpiCompletionRate}%</td>
                                                        <td>{row.trainingCompletionRate}%</td>
                                                        <td>
                                                            <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
                                                                {row.lowAttendanceFlag && <span style={{fontSize:9,background:'#fee2e2',color:'#b91c1c',padding:'2px 6px',borderRadius:4,fontWeight:700}}>LOW_ATTENDANCE</span>}
                                                                {row.leaveAbuseFlag && <span style={{fontSize:9,background:'#fee2e2',color:'#b91c1c',padding:'2px 6px',borderRadius:4,fontWeight:700}}>LEAVE_ABUSE</span>}
                                                                {row.pendingPayroll && <span style={{fontSize:9,background:'#fef3c7',color:'#b45309',padding:'2px 6px',borderRadius:4,fontWeight:700}}>PENDING_PAYROLL</span>}
                                                                {row.kpiCompletionRate < 65 && <span style={{fontSize:9,background:'#f1f5f9',color:'#64748b',padding:'2px 6px',borderRadius:4,fontWeight:700}}>LOW_KPI</span>}
                                                                {!row.flagged && <span style={{fontSize:9,background:'#dcfce7',color:'#15803d',padding:'2px 6px',borderRadius:4,fontWeight:700}}>HEALTHY</span>}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* ═══════════════════════ REPORTS ═══════════════════════ */}
                    {activeTab === 'reports' && (
                        <div className="animate-fadeIn sd-section-card" style={{display:'flex',flexDirection:'column',gap:20}}>
                            <div><div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)'}}>Platform Reports Hub</div><div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500,marginTop:2}}>Generate, filter, and export platform-wide analytics reports</div></div>
                            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,alignItems:'end'}}>
                                <div><label className="sd-lbl">Report Type</label><select value={selectedReportType} onChange={e=>{setSelectedReportType(e.target.value);setReportData([]);}} className="sd-input sd-select"><option value="growth">Company Growth</option><option value="revenue">Revenue Stream</option><option value="user_activity">User Activity</option><option value="subscription">Subscription</option><option value="support">Helpdesk</option><option value="hr_usage">HR Module Usage</option></select></div>
                                <div><label className="sd-lbl">Start Date</label><input type="date" id="startDate" className="sd-input"/></div>
                                <div><label className="sd-lbl">End Date</label><input type="date" id="endDate" className="sd-input"/></div>
                                <button onClick={()=>{const s=document.getElementById('startDate').value,en=document.getElementById('endDate').value;setIsReportLoading(true);fetch(`/api/reports/platform-metrics?type=${selectedReportType}&startDate=${s}&endDate=${en}&t=${Date.now()}`).then(r=>r.json()).then(result=>{if(result.success)setReportData(result.data);else toast(result.message||'Failed');}).catch(()=>toast('Server error')).finally(()=>setIsReportLoading(false));}} className="sd-btn sd-primary" style={{height:42}}>Run Query</button>
                            </div>
                            {reportData&&reportData.length>0 && (
                                <div style={{display:'flex',gap:10,flexWrap:'wrap',padding:'14px 18px',background:'#f9fafb',borderRadius:12,border:'1px solid var(--sd-border)',alignItems:'center'}}>
                                    <span style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginRight:4}}>Export:</span>
                                    <button onClick={downloadCSVReport} className="sd-btn sd-ghost sd-sm">CSV</button>
                                    <button onClick={downloadExcelReport} className="sd-btn sd-success-btn sd-sm">Excel</button>
                                    <button onClick={downloadPDFReport} className="sd-btn sd-danger-btn sd-sm">PDF</button>
                                </div>
                            )}
                            {isReportLoading ? <div className="sd-empty"><p className="animate-pulse">Running query...</p></div>
                            : reportData&&reportData.length>0 ? (
                                <div style={{overflowX:'auto',borderRadius:12,border:'1px solid var(--sd-border)'}}>
                                    <table className="sd-tbl"><thead><tr>{Object.keys(reportData[0]).map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{reportData.map((row,i)=><tr key={i}>{Object.values(row).map((v,j)=><td key={j} style={{fontSize:12}}>{String(v)}</td>)}</tr>)}</tbody></table>
                                </div>
                            ) : <div className="sd-empty" style={{border:'2px dashed rgba(0,0,0,0.08)',borderRadius:12}}><p>Select a report type and click "Run Query" to view results.</p></div>}

                            <div style={{marginTop:20,borderTop:'1px solid var(--sd-border)',paddingTop:20}}>
                                <div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)'}}>Scheduled Auto-Reports (Cron)</div>
                                <div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500,marginBottom:16}}>Automate your reporting via email attachments.</div>
                                
                                <form onSubmit={handleScheduleReport} style={{display:'grid',gridTemplateColumns:'1.5fr 1fr 2fr 1fr auto',gap:12,alignItems:'end',background:'#f8fafc',padding:16,borderRadius:12,border:'1px solid var(--sd-border)'}}>
                                    <div><label className="sd-lbl">Report</label><select value={newSchedule.reportType} onChange={e=>setNewSchedule({...newSchedule,reportType:e.target.value})} className="sd-input sd-select"><option value="growth">Company Growth</option><option value="revenue">Revenue Stream</option><option value="user_activity">User Activity</option><option value="subscription">Subscription</option></select></div>
                                    <div><label className="sd-lbl">Frequency</label><select value={newSchedule.frequency} onChange={e=>setNewSchedule({...newSchedule,frequency:e.target.value})} className="sd-input sd-select"><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div>
                                    <div><label className="sd-lbl">Recipient Emails (comma separated)</label><input type="text" placeholder="admin@domain.com, ceo@domain.com" required value={newSchedule.recipients} onChange={e=>setNewSchedule({...newSchedule,recipients:e.target.value})} className="sd-input"/></div>
                                    <div><label className="sd-lbl">Format</label><select value={newSchedule.format} onChange={e=>setNewSchedule({...newSchedule,format:e.target.value})} className="sd-input sd-select"><option value="excel">Excel</option><option value="csv">CSV</option><option value="pdf">PDF</option></select></div>
                                    <button type="submit" className="sd-btn sd-primary" style={{height:42}}>Activate Job</button>
                                </form>

                                <div style={{marginTop:20}}>
                                    <div style={{fontSize:13,fontWeight:800,marginBottom:10,color:'var(--sd-heading)'}}>Active Background Jobs</div>
                                    <table className="sd-tbl">
                                        <thead><tr><th>Report</th><th>Frequency</th><th>Recipients</th><th>Format</th><th>Next Run</th></tr></thead>
                                        <tbody>
                                            {scheduledReports.length===0 ? <tr><td colSpan="5"><div className="sd-empty">No active cron jobs.</div></td></tr>
                                            : scheduledReports.map(job => (
                                                <tr key={job._id}>
                                                    <td style={{textTransform:'capitalize',fontWeight:600}}>{job.reportType}</td>
                                                    <td style={{textTransform:'capitalize'}}>{job.frequency}</td>
                                                    <td>{job.recipients.join(', ')}</td>
                                                    <td><span className="sd-badge bd-blue">{job.format.toUpperCase()}</span></td>
                                                    <td style={{color:'var(--sd-muted)',fontSize:12}}>{job.nextRunAt ? new Date(job.nextRunAt).toLocaleString() : 'Pending'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ═══════════════════════ DATA MANAGEMENT ═══════════════════════ */}
                    {activeTab === 'data-management' && (
                        <div className="animate-fadeIn max-w-5xl space-y-8">
                            {/* TOP CARDS: Export & Storage */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="bg-white rounded-3xl p-8 border border-neutral-100 shadow-xl flex flex-col gap-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center border border-indigo-100">
                                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#4f46e5" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
                                        </div>
                                        <div>
                                            <h2 className="text-sm font-black text-black uppercase tracking-widest">Global Data Export</h2>
                                            <p className="text-xs font-bold text-neutral-400 mt-1">Download compiled ledger records</p>
                                        </div>
                                    </div>
                                    <select value={exportFormat} onChange={e=>setExportFormat(e.target.value)} className="w-full px-4 py-3 text-sm font-bold bg-neutral-50 border border-neutral-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-600 transition-all text-black">
                                        <option value="excel">Excel (.xlsx)</option>
                                        <option value="csv">CSV (.csv)</option>
                                        <option value="pdf">PDF Report (.pdf)</option>
                                        <option value="json">JSON System Dump (.json)</option>
                                    </select>
                                    <a href={exportFormat === 'json' ? `/api/data-management/export-json?token=${localStorage.getItem('authToken')}` : `/api/data-management/export-companies?format=${exportFormat}&token=${localStorage.getItem('authToken')}`} download className="w-full text-center font-black text-xs uppercase tracking-widest py-4 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg mt-auto transition-all">
                                        Download Ledger
                                    </a>
                                </div>
                                <div className="bg-white rounded-3xl p-8 border border-neutral-100 shadow-xl flex flex-col gap-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center border border-emerald-100">
                                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
                                        </div>
                                        <div>
                                            <h2 className="text-sm font-black text-black uppercase tracking-widest">Storage Allocation</h2>
                                            <p className="text-xs font-bold text-neutral-400 mt-1">Real-time disk usage</p>
                                        </div>
                                    </div>
                                    <div className="max-h-[160px] overflow-y-auto pr-2 space-y-4">
                                        {storageMetrics.length===0 ? <p className="text-xs font-bold text-neutral-400">No storage data.</p>
                                        : storageMetrics.map((m,i)=>(
                                            <div key={i}>
                                                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-neutral-500 mb-1">
                                                    <span>{m.companyName}</span>
                                                    <span className="text-neutral-400">{m.storageUsed}MB / {m.storageLimit}MB</span>
                                                </div>
                                                <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
                                                    <div className={`h-full rounded-full transition-all ${m.percentage>80?'bg-rose-500':m.percentage>50?'bg-amber-500':'bg-emerald-500'}`} style={{width:`${m.percentage}%`}}/>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* MID CARDS: Telemetry & Backups */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="bg-white rounded-3xl p-8 border border-neutral-100 shadow-xl">
                                    <div className="flex justify-between items-center mb-6">
                                        <h2 className="text-sm font-black text-black uppercase tracking-widest">DB Health & Telemetry</h2>
                                        {dbHealth?.status === 'Connected' ? <span className="text-[9px] font-black text-emerald-700 bg-emerald-100 px-3 py-1 rounded-lg uppercase tracking-widest">Healthy</span> : <span className="text-[9px] font-black text-rose-700 bg-rose-100 px-3 py-1 rounded-lg uppercase tracking-widest">Offline</span>}
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100">
                                            <div className="text-[9px] font-black text-neutral-400 uppercase tracking-widest">Avg Query Latency</div>
                                            <div className="text-xl font-black text-black mt-1">{dbHealth?.latency || 'N/A'}</div>
                                        </div>
                                        <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100">
                                            <div className="text-[9px] font-black text-neutral-400 uppercase tracking-widest">CPU Load</div>
                                            <div className="text-xl font-black text-black mt-1">{dbHealth?.cpuLoad || 'N/A'}</div>
                                        </div>
                                        <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100">
                                            <div className="text-[9px] font-black text-neutral-400 uppercase tracking-widest">Active Connections</div>
                                            <div className="text-xl font-black text-black mt-1">{dbHealth?.connections || 0}</div>
                                        </div>
                                        <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100">
                                            <div className="text-[9px] font-black text-neutral-400 uppercase tracking-widest">Total Collections</div>
                                            <div className="text-xl font-black text-black mt-1">{dbHealth?.totalCollections || 0}</div>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-white rounded-3xl p-8 border border-neutral-100 shadow-xl flex flex-col">
                                    <div className="flex justify-between items-start mb-6">
                                        <div>
                                            <h2 className="text-sm font-black text-black uppercase tracking-widest">Backup & Restore</h2>
                                            <p className="text-xs font-bold text-neutral-400 mt-1">Manage system snapshots</p>
                                        </div>
                                        <button onClick={handleCreateBackup} disabled={isBackupLoading} className="text-[9px] font-black text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-4 py-2 rounded-xl uppercase tracking-widest transition-all">
                                            {isBackupLoading ? 'Running...' : 'Create Snapshot'}
                                        </button>
                                    </div>
                                    <div className="max-h-[140px] overflow-y-auto space-y-3 pr-2">
                                        {backups.length === 0 ? <p className="text-xs font-bold text-neutral-400">No backups available.</p>
                                        : backups.map((b,i) => (
                                            <div key={i} className="flex justify-between items-center p-3 bg-neutral-50 rounded-xl border border-neutral-100">
                                                <div>
                                                    <div className="text-xs font-black text-black">{b.id}</div>
                                                    <div className="text-[10px] font-bold text-neutral-400 mt-1">{new Date(b.timestamp).toLocaleString()} • {b.size}</div>
                                                </div>
                                                <button onClick={() => handleRestoreBackup(b.id)} className="text-[9px] font-black text-orange-600 bg-orange-50 hover:bg-orange-100 px-3 py-1.5 rounded-lg uppercase tracking-widest transition-all">
                                                    Restore
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* BOTTOM CARD: Bulk Import */}
                            <div className="bg-white rounded-3xl p-8 border border-neutral-100 shadow-xl">
                                <div className="mb-6">
                                    <h2 className="text-sm font-black text-black uppercase tracking-widest">Bulk Import & Migration</h2>
                                    <p className="text-xs font-bold text-neutral-400 mt-1">Import JSON, CSV, or migrate from other platforms.</p>
                                </div>
                                <form onSubmit={handleBulkImport} className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                                        <div className="col-span-1">
                                            <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Source Engine</label>
                                            <select value={sourcePlatform} onChange={e=>setSourcePlatform(e.target.value)} className="w-full px-4 py-3 text-sm font-bold bg-neutral-50 border border-neutral-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-600 transition-all text-black">
                                                <option value="json">JSON Global Dump (.json)</option>
                                                <option value="standard">HRMS Native (.xlsx/.csv)</option>
                                                <option value="bamboohr">BambooHR Export</option>
                                                <option value="darwinbox">Darwinbox Cloud</option>
                                            </select>
                                        </div>
                                        <div className="col-span-1 md:col-span-2">
                                            <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Upload Data File</label>
                                            <div className="border-2 border-dashed border-neutral-200 hover:border-indigo-500 rounded-xl p-8 text-center cursor-pointer relative bg-neutral-50 transition-all">
                                                <input type="file" accept=".json,.csv,.xlsx,.xls" onChange={e=>setSelectedFile(e.target.files[0])} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
                                                <div className="text-xs font-black text-black mb-1">{selectedFile ? `Selected: ${selectedFile.name}` : 'Drop file here or click to browse'}</div>
                                                <div className="text-[10px] font-bold text-neutral-400">JSON, CSV, XLSX up to 50MB</div>
                                            </div>
                                        </div>
                                    </div>
                                    {importStatus.message && (
                                        <div className={`p-4 rounded-xl text-xs font-black uppercase tracking-wider border ${importStatus.success ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                                            {importStatus.message}
                                        </div>
                                    )}
                                    <div className="flex justify-end">
                                        <button type="submit" disabled={isImporting} className="font-black text-xs uppercase tracking-widest px-8 py-4 rounded-xl bg-black text-white hover:bg-neutral-800 shadow-xl transition-all">
                                            {isImporting ? 'Processing...' : 'Execute Import Engine'}
                                        </button>
                                    </div>
                                </form>
                            </div>

                            {/* DANGER ZONE: Retention & Purge */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                <div className="md:col-span-2 bg-white rounded-3xl p-8 border border-neutral-100 shadow-xl">
                                    <div className="mb-6">
                                        <h2 className="text-sm font-black text-black uppercase tracking-widest">Data Retention Policy</h2>
                                        <p className="text-xs font-bold text-neutral-400 mt-1">Set how long soft-deleted data is kept before permanent removal.</p>
                                    </div>
                                    <form onSubmit={handleUpdatePolicy} className="flex flex-col sm:flex-row gap-4 items-end">
                                        <div className="flex-1 w-full">
                                            <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Retention Period</label>
                                            <select value={retentionDays} onChange={e=>setRetentionDays(e.target.value)} className="w-full px-4 py-3 text-sm font-bold bg-neutral-50 border border-neutral-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-600 transition-all text-black">
                                                <option value="15">15 Days</option>
                                                <option value="30">30 Days (Standard)</option>
                                                <option value="90">90 Days (Enterprise)</option>
                                                <option value="365">365 Days (Regulatory)</option>
                                            </select>
                                        </div>
                                        <button type="submit" className="font-black text-xs uppercase tracking-widest px-6 py-3.5 rounded-xl bg-neutral-100 text-neutral-700 hover:bg-neutral-200 transition-all whitespace-nowrap">
                                            Save Policy
                                        </button>
                                    </form>
                                    {policyMessage && <div className="mt-4 text-xs font-black text-emerald-600">{policyMessage}</div>}
                                </div>
                                <div className="md:col-span-1 bg-rose-50 rounded-3xl p-8 border border-rose-100 shadow-xl flex flex-col justify-between">
                                    <div>
                                        <span className="text-[9px] font-black text-rose-700 bg-rose-200 px-2 py-1 rounded uppercase tracking-widest mb-4 inline-block">Destructive</span>
                                        <h2 className="text-sm font-black text-rose-900 uppercase tracking-widest">Immediate Purge</h2>
                                        <p className="text-[10px] font-bold text-rose-700 mt-2 leading-relaxed">Permanently wipe all soft-deleted data from the database right now.</p>
                                    </div>
                                    <button onClick={handleImmediatePurge} disabled={purgeLoading} className="w-full mt-6 font-black text-xs uppercase tracking-widest py-3 rounded-xl bg-rose-600 text-white hover:bg-rose-700 shadow-lg transition-all">
                                        {purgeLoading ? 'Purging...' : 'Force Purge Now'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </main>
            </div>

            {/* ══════════════════ MODAL: Company Details ══════════════════ */}
            {selectedCompanyDetails && (
                <div style={{position:'fixed',inset:0,background:'rgba(15,23,42,0.55)',backdropFilter:'blur(6px)',display:'flex',alignItems:'center',justifyContent:'center',padding:16,zIndex:100}}>
                    <div style={{background:'#fff',borderRadius:20,width:'100%',maxWidth:860,maxHeight:'92vh',display:'flex',flexDirection:'column',boxShadow:'0 24px 80px rgba(0,0,0,0.25)'}}>
                        <div style={{padding:'20px 28px',borderBottom:'1px solid var(--sd-border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                            <div style={{display:'flex',alignItems:'center',gap:16}}>
                                <div style={{width:56,height:56,borderRadius:12,background:'var(--sd-primary-lt)',color:'var(--sd-primary)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:24,fontWeight:900}}>
                                    {selectedCompanyDetails.companyName.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <h3 style={{margin:0,fontSize:18,fontWeight:800,color:'var(--sd-heading)'}}>{selectedCompanyDetails.companyName}</h3>
                                    <p style={{margin:'4px 0 0',fontSize:12,color:'var(--sd-muted)',fontWeight:500}}>Admin: {selectedCompanyDetails.adminEmail}</p>
                                    <div style={{display:'flex',gap:6,marginTop:8}}>
                                        <span className="sd-badge bd-indigo">{selectedCompanyDetails.subscriptionPlan || 'Free Trial'}</span>
                                        <span className={`sd-badge ${selectedCompanyDetails.status === 'Active' ? 'bd-green' : 'bd-orange'}`}>{selectedCompanyDetails.status}</span>
                                    </div>
                                </div>
                            </div>
                            <button onClick={() => setSelectedCompanyDetails(null)} style={{background:'#f3f4f6',border:'none',borderRadius:8,width:32,height:32,cursor:'pointer',fontSize:16,color:'var(--sd-muted)',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
                        </div>
                        <div style={{padding:28,overflowY:'auto',display:'flex',flexDirection:'column',gap:24}}>

                            {/* Section 1: Company Profile Details */}
                            <div>
                                <h4 style={{fontSize:11,fontWeight:800,color:'var(--sd-primary)',textTransform:'uppercase',letterSpacing:'.12em',paddingBottom:8,borderBottom:'1px solid var(--sd-border)',marginBottom:12}}>Company Profile Details</h4>
                                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'12px 24px',fontSize:13}}>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Company Type</strong> {selectedCompanyDetails.companyType || 'Startup'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Industry Type</strong> {selectedCompanyDetails.industryType || 'IT'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Establishment Year</strong> {selectedCompanyDetails.establishedYear || 'N/A'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Company Size</strong> {selectedCompanyDetails.companySize || '1-10'} employees</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Website</strong> {selectedCompanyDetails.website ? <a href={selectedCompanyDetails.website.startsWith('http') ? selectedCompanyDetails.website : `https://${selectedCompanyDetails.website}`} target="_blank" rel="noopener noreferrer" style={{color:'#1d4ed8',textDecoration:'underline'}}>{selectedCompanyDetails.website}</a> : 'N/A'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>LinkedIn / Social</strong> {selectedCompanyDetails.linkedIn ? <a href={selectedCompanyDetails.linkedIn} target="_blank" rel="noopener noreferrer" style={{color:'#1d4ed8',textDecoration:'underline'}}>LinkedIn Profile</a> : 'N/A'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>GST Number</strong> <span style={{fontFamily:'monospace'}}>{selectedCompanyDetails.gstNumber || 'N/A'}</span></div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Govt. Reg. Number</strong> <span style={{fontFamily:'monospace'}}>{selectedCompanyDetails.regNumber || 'N/A'}</span></div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>PAN Number</strong> <span style={{fontFamily:'monospace'}}>{selectedCompanyDetails.panNumber || 'N/A'}</span></div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>TAN Number</strong> <span style={{fontFamily:'monospace'}}>{selectedCompanyDetails.tanNumber || 'N/A'}</span></div>
                                </div>
                            </div>

                            {/* Section 2: Contact Info */}
                            <div>
                                <h4 style={{fontSize:11,fontWeight:800,color:'var(--sd-primary)',textTransform:'uppercase',letterSpacing:'.12em',paddingBottom:8,borderBottom:'1px solid var(--sd-border)',marginBottom:12}}>Company Contact Info</h4>
                                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'12px 24px',fontSize:13}}>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Official Email</strong> {selectedCompanyDetails.adminEmail}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Phone Number</strong> {selectedCompanyDetails.phone || 'N/A'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Alternate Phone</strong> {selectedCompanyDetails.alternatePhone || 'N/A'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Registered Address</strong> {selectedCompanyDetails.address || 'N/A'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>City / State / Country / PIN</strong> {`${selectedCompanyDetails.city || ''}, ${selectedCompanyDetails.state || ''}, ${selectedCompanyDetails.country || 'India'} - ${selectedCompanyDetails.pinCode || ''}`}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Financial Year</strong> {selectedCompanyDetails.financialYear || 'N/A'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Working Days</strong> {selectedCompanyDetails.workingDays || 'N/A'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Time Zone</strong> {selectedCompanyDetails.timeZone || 'N/A'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Currency</strong> {selectedCompanyDetails.currency || 'N/A'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Date Format</strong> {selectedCompanyDetails.dateFormat || 'N/A'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Language</strong> {selectedCompanyDetails.language || 'N/A'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>SMTP Host</strong> {selectedCompanyDetails.smtpHost || 'N/A'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>LinkedIn</strong> {selectedCompanyDetails.linkedIn || 'N/A'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Facebook</strong> {selectedCompanyDetails.facebook || 'N/A'}</div>
                                    <div><strong style={{color:'var(--sd-muted)',fontSize:11,display:'block',textTransform:'uppercase',marginBottom:2}}>Twitter</strong> {selectedCompanyDetails.twitter || 'N/A'}</div>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div style={{padding:'16px 28px',borderTop:'1px solid var(--sd-border)',display:'flex',justifyContent:'flex-end',background:'#f9fafb',borderRadius:'0 0 20px 20px'}}>
                            <button onClick={() => setSelectedCompanyDetails(null)} className="sd-btn sd-primary">Close Details</button>
                        </div>
                    </div>
                </div>
            )}

            {/* ══════════════════ MODAL: Add / Edit Company ══════════════════ */}
            {isModalOpen && (
                <div style={{position:'fixed',inset:0,background:'rgba(15,23,42,0.55)',backdropFilter:'blur(6px)',display:'flex',alignItems:'center',justifyContent:'center',padding:16,zIndex:100}}>
                    <div style={{background:'#fff',borderRadius:20,width:'100%',maxWidth:860,maxHeight:'92vh',display:'flex',flexDirection:'column',boxShadow:'0 24px 80px rgba(0,0,0,0.25)'}}>
                        <div style={{padding:'20px 28px',borderBottom:'1px solid var(--sd-border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                            <div style={{fontSize:16,fontWeight:800,color:'var(--sd-heading)'}}>{isEditMode?'Edit Company Profile':'Register New Client'}</div>
                            <button onClick={()=>setIsModalOpen(false)} style={{background:'#f3f4f6',border:'none',borderRadius:8,width:32,height:32,cursor:'pointer',fontSize:16,color:'var(--sd-muted)',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
                        </div>
                        <div style={{overflowY:'auto',padding:28}}>
                            <form id="enterpriseForm" onSubmit={handleFormSubmit} style={{display:'flex',flexDirection:'column',gap:24}}>
                                {[
                                    ['Account & Billing', [
                                        ['Founder / Admin Name *','text','name',true],
                                        ['Admin Email *','email','adminEmail',true],
                                        ['Password * (Min 8 chars, 1 Letter, 1 Number)','password','password',!isEditMode],
                                        ['Phone *','text','phone',true],
                                        ['Alternate Phone','text','alternatePhone',false],
                                        ['Subscription Plan','select','subscriptionPlan',false]
                                    ]],
                                    ['Company Profile', [
                                        ['Company Name *','text','companyName',true],
                                        ['Company Type','select','companyType',false],
                                        ['Industry','text','industryType',false],
                                        ['Size','select','companySize',false],
                                        ['Website','text','website',false],
                                        ['Incorporation Date','date','companyStartDate',false],
                                        ['HQ Location','text','branchLocation',false]
                                    ]],
                                    ['Legal & KYC', [
                                        ['GST Number','text','gstNumber',false],
                                        ['PAN Number','text','panNumber',false],
                                        ['TAN Number','text','tanNumber',false],
                                        ['Reg. Number','text','regNumber',false]
                                    ]],
                                    ['Localization Options', [
                                        ['Financial Year','select','financialYear',false],
                                        ['Working Days','select','workingDays',false],
                                        ['Working Hours','text','workingHours',false],
                                        ['Time Zone','select','timeZone',false],
                                        ['Currency','select','currency',false],
                                        ['Date Format','select','dateFormat',false],
                                        ['Language','select','language',false]
                                    ]],
                                    ['Social Media', [
                                        ['LinkedIn','text','linkedIn',false],
                                        ['Facebook','text','facebook',false],
                                        ['Twitter','text','twitter',false]
                                    ]],
                                    ['SMTP Configuration', [
                                        ['SMTP Host','text','smtpHost',false],
                                        ['SMTP Port','text','smtpPort',false],
                                        ['SMTP User','text','smtpUser',false],
                                        ['SMTP Password','password','smtpPass',false]
                                    ]]
                                ].map(([section,fields])=>(
                                    <div key={section}>
                                        <div style={{fontSize:10,fontWeight:800,color:'var(--sd-primary)',textTransform:'uppercase',letterSpacing:'.12em',paddingBottom:10,borderBottom:'1px solid var(--sd-border)',marginBottom:16}}>{section}</div>
                                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
                                            {fields.map(([l,t,k,req])=>(
                                                <div key={k} style={t==='password' && isEditMode && k==='password' ? {display:'none'} : {}}>
                                                    <label className="sd-lbl">{l}</label>
                                                    {t==='select'&&k==='subscriptionPlan'?<select value={formData[k]} onChange={e=>setFormData({...formData,[k]:e.target.value})} className="sd-input sd-select"><option value="">Select a Plan</option>{plans.length > 0 ? plans.map(p => <option key={p._id || p.name} value={p.name}>{p.name}</option>) : <><option value="Free Trial">Free Trial</option><option value="Starter">Starter</option><option value="Business">Business</option><option value="Enterprise">Enterprise</option></>}</select>
                                                    :t==='select'&&k==='companyType'?<select value={formData[k]} onChange={e=>setFormData({...formData,[k]:e.target.value})} className="sd-input sd-select"><option>Startup</option><option>SME</option><option>Enterprise</option><option>MNC</option></select>
                                                    :t==='select'&&k==='companySize'?<select value={formData[k]} onChange={e=>setFormData({...formData,[k]:e.target.value})} className="sd-input sd-select"><option>1-10</option><option>11-50</option><option>51-200</option><option>201-500</option><option>500+</option></select>
                                                    :t==='select'&&k==='financialYear'?<select value={formData[k]} onChange={e=>setFormData({...formData,[k]:e.target.value})} className="sd-input sd-select"><option>Apr-Mar</option><option>Jan-Dec</option></select>
                                                    :t==='select'&&k==='workingDays'?<select value={formData[k]} onChange={e=>setFormData({...formData,[k]:e.target.value})} className="sd-input sd-select"><option>Mon-Fri</option><option>Mon-Sat</option></select>
                                                    :t==='select'&&k==='timeZone'?<select value={formData[k]} onChange={e=>setFormData({...formData,[k]:e.target.value})} className="sd-input sd-select"><option>IST</option><option>GMT</option><option>EST</option></select>
                                                    :t==='select'&&k==='currency'?<select value={formData[k]} onChange={e=>setFormData({...formData,[k]:e.target.value})} className="sd-input sd-select"><option>INR</option><option>USD</option><option>EUR</option></select>
                                                    :t==='select'&&k==='dateFormat'?<select value={formData[k]} onChange={e=>setFormData({...formData,[k]:e.target.value})} className="sd-input sd-select"><option>DD/MM/YYYY</option><option>MM/DD/YYYY</option><option>YYYY-MM-DD</option></select>
                                                    :t==='select'&&k==='language'?<select value={formData[k]} onChange={e=>setFormData({...formData,[k]:e.target.value})} className="sd-input sd-select"><option>English</option><option>Spanish</option><option>French</option><option>Hindi</option></select>
                                                    :<input type={t} required={req} disabled={isEditMode&&k==='adminEmail'} value={formData[k]||''} onChange={e=>setFormData({...formData,[k]:e.target.value})} className="sd-input" style={isEditMode&&k==='adminEmail'?{background:'#f9fafb',color:'var(--sd-muted)'}:{}} placeholder={k==='gstNumber'?'e.g. 22AAAAA0000A1Z5':k==='panNumber'?'e.g. ABCDE1234F':''}/>}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                                <div>
                                    <div style={{fontSize:10,fontWeight:800,color:'var(--sd-primary)',textTransform:'uppercase',letterSpacing:'.12em',paddingBottom:10,borderBottom:'1px solid var(--sd-border)',marginBottom:16}}>Address</div>
                                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
                                        <div style={{gridColumn:'span 2'}}><label className="sd-lbl">Registered Address</label><textarea value={formData.address||''} onChange={e=>setFormData({...formData,address:e.target.value})} className="sd-input" rows={2}/></div>
                                        {[['City','city'],['State','state'],['Country','country'],['PIN Code','pinCode']].map(([l,k])=><div key={k}><label className="sd-lbl">{l}</label><input type="text" value={formData[k]||''} onChange={e=>setFormData({...formData,[k]:e.target.value})} className="sd-input"/></div>)}
                                        <div style={{gridColumn:'span 2', marginTop: 10}}>
                                            <label className="sd-lbl" style={{display:'flex',alignItems:'center',gap:6}}>🗺️ Live Map Preview</label>
                                            <div style={{borderRadius:12,overflow:'hidden',border:'1px solid var(--sd-border)',background:'#f1f5f9'}}>
                                                <iframe
                                                    title="Google Maps Preview"
                                                    width="100%"
                                                    height="180"
                                                    style={{border:0, display:'block'}}
                                                    loading="lazy"
                                                    allowFullScreen
                                                    src={`https://maps.google.com/maps?q=${encodeURIComponent(formData.address ? `${formData.address}, ${formData.city || ''}, ${formData.state || ''}, ${formData.country || ''}` : 'India')}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                                                ></iframe>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div><label className="sd-lbl">Company Logo</label><input type="file" accept="image/*" onChange={e=>setLogoFile(e.target.files[0])} className="sd-input"/></div>
                            </form>
                        </div>
                        <div style={{padding:'16px 28px',borderTop:'1px solid var(--sd-border)',display:'flex',justifyContent:'flex-end',gap:12,background:'#f9fafb',borderRadius:'0 0 20px 20px'}}>
                            <button onClick={()=>setIsModalOpen(false)} className="sd-btn sd-ghost">Cancel</button>
                            <button form="enterpriseForm" type="submit" className="sd-btn sd-primary">{isEditMode?'Update Client':'Register Client'}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* ══════════════════ MODAL: Plan Add / Edit ══════════════════ */}
            {isPlanModalOpen && (
                <div style={{position:'fixed',inset:0,background:'rgba(15,23,42,0.55)',backdropFilter:'blur(6px)',display:'flex',alignItems:'center',justifyContent:'center',padding:16,zIndex:100}}>
                    <div style={{background:'#fff',borderRadius:20,width:'100%',maxWidth:700,maxHeight:'92vh',display:'flex',flexDirection:'column',boxShadow:'0 24px 80px rgba(0,0,0,0.25)'}}>
                        <div style={{padding:'20px 28px',borderBottom:'1px solid var(--sd-border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                            <div style={{fontSize:16,fontWeight:800,color:'var(--sd-heading)'}}>{isEditPlanMode?'Edit Plan':'Create New Plan Tier'}</div>
                            <button onClick={()=>setIsPlanModalOpen(false)} style={{background:'#f3f4f6',border:'none',borderRadius:8,width:32,height:32,cursor:'pointer',fontSize:16,color:'var(--sd-muted)',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
                        </div>
                        <div style={{overflowY:'auto',padding:28}}>
                            <form id="planForm" onSubmit={handlePlanSubmit} style={{display:'flex',flexDirection:'column',gap:20}}>
                                <div><label className="sd-lbl">Plan Name *</label><input required value={planForm.name} onChange={e=>setPlanForm({...planForm,name:e.target.value})} className="sd-input" placeholder="e.g. Starter, Business, Enterprise"/></div>
                                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
                                    <div><label className="sd-lbl">Monthly Price (₹)</label><input type="number" value={planForm.priceMonthly} onChange={e=>setPlanForm({...planForm,priceMonthly:Number(e.target.value)})} className="sd-input"/></div>
                                    <div><label className="sd-lbl">Yearly Price (₹)</label><input type="number" value={planForm.priceYearly} onChange={e=>setPlanForm({...planForm,priceYearly:Number(e.target.value)})} className="sd-input"/></div>
                                    <div><label className="sd-lbl">Max Employees</label><input type="number" value={planForm.maxEmployees} onChange={e=>setPlanForm({...planForm,maxEmployees:Number(e.target.value)})} className="sd-input"/></div>
                                    <div><label className="sd-lbl">Max HR Users</label><input type="number" value={planForm.maxHrUsers} onChange={e=>setPlanForm({...planForm,maxHrUsers:Number(e.target.value)})} className="sd-input"/></div>
                                    <div><label className="sd-lbl">Max Departments</label><input type="number" value={planForm.maxDepartments} onChange={e=>setPlanForm({...planForm,maxDepartments:Number(e.target.value)})} className="sd-input"/></div>
                                    <div><label className="sd-lbl">Storage (GB)</label><input type="number" value={planForm.storageLimitGB} onChange={e=>setPlanForm({...planForm,storageLimitGB:Number(e.target.value)})} className="sd-input"/></div>
                                    <div><label className="sd-lbl">Yearly Discount %</label><input type="number" value={planForm.yearlyDiscountPercent} onChange={e=>setPlanForm({...planForm,yearlyDiscountPercent:Number(e.target.value)})} className="sd-input"/></div>
                                    <div><label className="sd-lbl">Status</label><select value={planForm.status} onChange={e=>setPlanForm({...planForm,status:e.target.value})} className="sd-input sd-select"><option>Active</option><option>Inactive</option></select></div>
                                </div>
                                <div>
                                    <label className="sd-lbl" style={{marginBottom:12}}>Module Access</label>
                                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
                                        {Object.keys(planForm.modules).map(m=>(
                                            <label key={m} style={{display:'flex',alignItems:'center',gap:10,fontSize:12,fontWeight:600,cursor:'pointer',padding:'10px 14px',border:'1px solid var(--sd-border)',borderRadius:8}}>
                                                <input type="checkbox" checked={planForm.modules[m]} onChange={e=>setPlanForm({...planForm,modules:{...planForm.modules,[m]:e.target.checked}})} style={{accentColor:'var(--sd-primary)'}}/>
                                                {m.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                                            </label>
                                        ))}
                                    </div>
                                </div>
                                <div style={{display:'flex',gap:20}}>
                                    {[['isPopular','Mark as Popular'],['isRecommended','Mark as Recommended']].map(([k,l])=>(
                                        <label key={k} style={{display:'flex',alignItems:'center',gap:8,fontSize:12,fontWeight:600,cursor:'pointer'}}>
                                            <input type="checkbox" checked={planForm[k]} onChange={e=>setPlanForm({...planForm,[k]:e.target.checked})} style={{accentColor:'var(--sd-primary)'}}/>
                                            {l}
                                        </label>
                                    ))}
                                </div>
                            </form>
                        </div>
                        <div style={{padding:'16px 28px',borderTop:'1px solid var(--sd-border)',display:'flex',justifyContent:'flex-end',gap:12,background:'#f9fafb',borderRadius:'0 0 20px 20px'}}>
                            <button onClick={()=>setIsPlanModalOpen(false)} className="sd-btn sd-ghost">Cancel</button>
                            <button form="planForm" type="submit" className="sd-btn sd-primary">{isEditPlanMode?'Update Plan':'Save Plan'}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* ══════════════════ MODAL: Team Member ══════════════════ */}
            {isTeamModalOpen && (
                <div style={{position:'fixed',inset:0,background:'rgba(15,23,42,0.55)',backdropFilter:'blur(6px)',display:'flex',alignItems:'center',justifyContent:'center',padding:16,zIndex:100}}>
                    <div style={{background:'#fff',borderRadius:20,width:'100%',maxWidth:480,boxShadow:'0 24px 80px rgba(0,0,0,0.25)'}}>
                        <div style={{padding:'20px 28px',borderBottom:'1px solid var(--sd-border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                            <div style={{fontSize:16,fontWeight:800,color:'var(--sd-heading)'}}>{isEditTeamMode?'Edit Team Member':'Add Team Member'}</div>
                            <button onClick={()=>setIsTeamModalOpen(false)} style={{background:'#f3f4f6',border:'none',borderRadius:8,width:32,height:32,cursor:'pointer',fontSize:16,color:'var(--sd-muted)',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
                        </div>
                        <form onSubmit={handleAddTeamMember} style={{padding:28,display:'flex',flexDirection:'column',gap:16}}>
                            <div><label className="sd-lbl">Full Name *</label><input required value={teamForm.name} onChange={e=>setTeamForm({...teamForm,name:e.target.value})} className="sd-input" placeholder="John Doe"/></div>
                            <div><label className="sd-lbl">Email *</label><input type="email" required disabled={isEditTeamMode} value={teamForm.email} onChange={e=>setTeamForm({...teamForm,email:e.target.value})} className="sd-input" placeholder="john@company.com" style={isEditTeamMode?{background:'#f9fafb',color:'var(--sd-muted)'}:{}}/></div>
                            {!isEditTeamMode && <div><label className="sd-lbl">Password *</label><input type="password" required value={teamForm.password} onChange={e=>setTeamForm({...teamForm,password:e.target.value})} className="sd-input" placeholder="••••••••"/></div>}
                            <div style={{display:'flex',gap:12}}>
                                <div style={{flex:1}}><label className="sd-lbl">Sub-Role</label><select value={teamForm.subRole} onChange={e=>setTeamForm({...teamForm,subRole:e.target.value})} className="sd-input"><option value="Owner">Owner</option><option value="Billing">Billing</option><option value="Support">Support</option><option value="Analytics">Analytics</option><option value="Content">Content</option></select></div>
                                <div style={{display:'flex',alignItems:'flex-end',paddingBottom:10}}>
                                    <label style={{display:'flex',alignItems:'center',gap:8,fontSize:13,fontWeight:600,cursor:'pointer'}}>
                                        <input type="checkbox" checked={teamForm.twoFactorEnabled} onChange={e=>setTeamForm({...teamForm,twoFactorEnabled:e.target.checked})} style={{width:16,height:16,accentColor:'#4f46e5'}} /> Require 2FA
                                    </label>
                                </div>
                            </div>
                            <div style={{display:'flex',justifyContent:'flex-end',gap:12,paddingTop:8,borderTop:'1px solid var(--sd-border)'}}>
                                <button type="button" onClick={()=>setIsTeamModalOpen(false)} className="sd-btn sd-ghost">Cancel</button>
                                <button type="submit" className="sd-btn sd-primary">{isEditTeamMode?'Update Member':'Add Member'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ══════════════════ MODAL: Team Logs ══════════════════ */}
            {isTeamLogsModalOpen && (
                <div style={{position:'fixed',inset:0,background:'rgba(15,23,42,0.55)',backdropFilter:'blur(6px)',display:'flex',alignItems:'center',justifyContent:'center',padding:16,zIndex:100}}>
                    <div style={{background:'#fff',borderRadius:20,width:'100%',maxWidth:600,boxShadow:'0 24px 80px rgba(0,0,0,0.25)',display:'flex',flexDirection:'column',maxHeight:'80vh'}}>
                        <div style={{padding:'20px 28px',borderBottom:'1px solid var(--sd-border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                            <div>
                                <div style={{fontSize:16,fontWeight:800,color:'var(--sd-heading)'}}>Security Logs</div>
                                <div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500}}>{teamLogs?.name}</div>
                            </div>
                            <button onClick={()=>setIsTeamLogsModalOpen(false)} style={{background:'#f3f4f6',border:'none',borderRadius:8,width:32,height:32,cursor:'pointer',fontSize:16,color:'var(--sd-muted)',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
                        </div>
                        <div style={{padding:28,overflowY:'auto',display:'flex',flexDirection:'column',gap:20}}>
                            {loadingTeamLogs ? <div className="animate-pulse" style={{textAlign:'center',padding:20}}>Loading logs...</div> : (
                                <>
                                    <div>
                                        <div style={{fontSize:13,fontWeight:800,marginBottom:10,color:'var(--sd-heading)'}}>Login History</div>
                                        <table className="sd-tbl">
                                            <thead><tr><th>IP Address</th><th>Device</th><th>Timestamp</th></tr></thead>
                                            <tbody>
                                                {teamLogs.loginHistory?.length===0 ? <tr><td colSpan="3">No logins found.</td></tr> : teamLogs.loginHistory?.map((log,i)=>(
                                                    <tr key={i}><td>{log.ip||'127.0.0.1'}</td><td>{log.device||'Web Browser'}</td><td>{new Date(log.timestamp).toLocaleString()}</td></tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div>
                                        <div style={{fontSize:13,fontWeight:800,marginBottom:10,color:'var(--sd-heading)'}}>Activity Log</div>
                                        <table className="sd-tbl">
                                            <thead><tr><th>Action</th><th>Module</th><th>Timestamp</th></tr></thead>
                                            <tbody>
                                                {teamLogs.activityLogs?.length===0 ? <tr><td colSpan="3">No activity.</td></tr> : teamLogs.activityLogs?.map((log,i)=>(
                                                    <tr key={i}><td>{log.action}</td><td>{log.module}</td><td>{new Date(log.timestamp).toLocaleString()}</td></tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ══════════════════ MODAL: Confirm Delete Team ══════════════════ */}
            {isDeleteTeamModalOpen && teamMemberToDelete && (
                <div style={{position:'fixed',inset:0,background:'rgba(15,23,42,0.55)',backdropFilter:'blur(6px)',display:'flex',alignItems:'center',justifyContent:'center',padding:16,zIndex:100}}>
                    <div style={{background:'#fff',borderRadius:20,width:'100%',maxWidth:420,padding:32,boxShadow:'0 24px 80px rgba(0,0,0,0.25)',textAlign:'center'}}>
                        <div style={{width:56,height:56,background:'#fef2f2',borderRadius:16,display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 20px'}}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2"><path d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg></div>
                        <div style={{fontSize:16,fontWeight:800,color:'var(--sd-heading)',marginBottom:8}}>Remove Team Member?</div>
                        <p style={{margin:'0 0 24px',fontSize:13,color:'var(--sd-muted)'}}><strong style={{color:'var(--sd-heading)'}}>{teamMemberToDelete.name}</strong> will permanently lose access to this platform.</p>
                        <div style={{display:'flex',gap:12,justifyContent:'center'}}>
                            <button onClick={()=>{setIsDeleteTeamModalOpen(false);setTeamMemberToDelete(null);}} className="sd-btn sd-ghost">Cancel</button>
                            <button onClick={handleDeleteTeamMember} className="sd-btn" style={{background:'#dc2626',color:'#fff',border:'none'}}>Yes, Remove</button>
                        </div>
                    </div>
                </div>
            )}

            {/* ══════════════════ MODAL: Custom Suspend / Blacklist Confirmation ══════════════════ */}
            {confirmModal.isOpen && confirmModal.company && (
                <div style={{position:'fixed',inset:0,background:'rgba(15,23,42,0.6)',backdropFilter:'blur(8px)',display:'flex',alignItems:'center',justifyContent:'center',padding:16,zIndex:120}}>
                    <div style={{background:'#fff',borderRadius:24,width:'100%',maxWidth:440,padding:32,boxShadow:'0 24px 64px rgba(15,23,42,0.22)',textAlign:'center',border:'1px solid rgba(0,0,0,0.05)',animation:'fadeIn 0.25s ease-out'}}>
                        <div style={{
                            width: 64, 
                            height: 64, 
                            borderRadius: 20, 
                            background: confirmModal.action === 'Blacklisted' ? '#fef2f2' : '#fff7ed', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center', 
                            margin: '0 auto 20px'
                        }}>
                            {confirmModal.action === 'Blacklisted' ? (
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2"><path d="M18.36 6.64a9 9 0 11-12.73 12.73L18.36 6.64zM6 18h12"/></svg>
                            ) : (
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#c2410c" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/></svg>
                            )}
                        </div>
                        
                        <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:12,marginBottom:24}}>
                            <div className="sd-avatar" style={{
                                width: 72, 
                                height: 72, 
                                borderRadius: 16, 
                                fontSize: 24, 
                                fontWeight: 800, 
                                background: '#f3f4f6', 
                                color: 'var(--sd-heading)',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.06)'
                            }}>
                                {confirmModal.company.logo ? (
                                    <img src={confirmModal.company.logo} alt="" style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:16}}/>
                                ) : (
                                    confirmModal.company.companyName?.substring(0,2).toUpperCase()
                                )}
                            </div>
                            <div>
                                <h3 style={{margin:0,fontSize:18,fontWeight:900,color:'var(--sd-heading)'}}>{confirmModal.company.companyName}</h3>
                                <p style={{margin:'4px 0 0',fontSize:12,color:'var(--sd-muted)',fontWeight:600}}>{confirmModal.company.adminEmail}</p>
                            </div>
                        </div>

                        <p style={{margin:'0 0 28px',fontSize:14,color:'var(--sd-body)',lineHeight:1.6}}>
                            Are you sure you want to <strong>{confirmModal.action === 'Blacklisted' ? 'blacklist' : 'suspend'}</strong>{' '}
                            <span style={{color:'var(--sd-heading)',fontWeight:700}}>{confirmModal.company.companyName}</span>{' '}
                            / admin <span style={{color:'var(--sd-heading)',fontWeight:700}}>{confirmModal.company.adminEmail}</span>?
                            {confirmModal.action === 'Blacklisted' && (
                                <span style={{display:'block',fontSize:12,color:'#b91c1c',marginTop:12,background:'#fef2f2',padding:'8px 12px',borderRadius:8,fontWeight:500}}>
                                    ⚠️ Action is permanent. Active database records will be deleted, and a refund will be processed.
                                </span>
                            )}
                        </p>

                        <div style={{display:'flex',gap:12}}>
                            <button 
                                onClick={() => setConfirmModal({ isOpen: false, company: null, action: '' })} 
                                className="sd-btn sd-ghost" 
                                style={{flex:1,padding:'12px 0',borderRadius:12}}
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={handleConfirmAction} 
                                className="sd-btn" 
                                style={{
                                    flex: 1, 
                                    padding: '12px 0', 
                                    borderRadius: 12, 
                                    border: 'none',
                                    background: confirmModal.action === 'Blacklisted' ? '#dc2626' : '#c2410c', 
                                    color: '#fff',
                                    fontWeight: 700
                                }}
                            >
                                Confirm {confirmModal.action === 'Blacklisted' ? 'Blacklist' : 'Suspend'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* ══════════════════ MODAL: User Audit Logs ══════════════════ */}
            {isLogsModalOpen && selectedUserLogs && (
                <div style={{position:'fixed',inset:0,background:'rgba(15,23,42,0.55)',backdropFilter:'blur(6px)',display:'flex',alignItems:'center',justifyContent:'center',padding:16,zIndex:130}}>
                    <div style={{background:'#fff',borderRadius:20,width:'100%',maxWidth:550,boxShadow:'0 24px 80px rgba(0,0,0,0.25)',display:'flex',flexDirection:'column'}}>
                        <div style={{padding:'20px 28px',borderBottom:'1px solid var(--sd-border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                            <div style={{fontSize:16,fontWeight:800,color:'var(--sd-heading)'}}>Login History & Audit Logs</div>
                            <button onClick={()=>setIsLogsModalOpen(false)} style={{background:'#f3f4f6',border:'none',borderRadius:8,width:32,height:32,cursor:'pointer',fontSize:16,color:'var(--sd-muted)',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
                        </div>
                        <div style={{padding:28,overflowY:'auto',maxHeight:'60vh',display:'flex',flexDirection:'column',gap:16}}>
                            <div style={{background:'#f8fafc',padding:16,borderRadius:12,border:'1px solid var(--sd-border)'}}>
                                <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)'}}>{selectedUserLogs.user?.name}</div>
                                <div style={{fontSize:11,color:'var(--sd-muted)',fontFamily:'monospace',marginTop:4}}>{selectedUserLogs.user?.email}</div>
                            </div>
                            <div style={{display:'flex',flexDirection:'column',gap:12}}>
                                {(!selectedUserLogs.logs || selectedUserLogs.logs.length === 0) ? (
                                    <div style={{padding: '20px', textAlign: 'center', color: 'var(--sd-muted)', fontSize: 13, background: '#f8fafc', borderRadius: 12, border: '1px dashed var(--sd-border)'}}>
                                        No recent login history or audit logs found for this user.
                                    </div>
                                ) : (
                                    selectedUserLogs.logs.map((log,idx)=>(
                                        <div key={idx} style={{borderBottom:'1px solid #f1f5f9',paddingBottom:12,display:'flex',flexDirection:'column',gap:4}}>
                                            <div style={{display:'flex',justifyContent:'space-between',fontSize:12}}>
                                                <span style={{fontWeight:700,color:'var(--sd-heading)'}}>{log.activity}</span>
                                                <span style={{color:'var(--sd-muted)'}}>{new Date(log.timestamp).toLocaleString()}</span>
                                            </div>
                                            <div style={{fontSize:11,color:'var(--sd-muted)'}}>
                                                <strong>Device:</strong> {log.device} | <strong>IP:</strong> {log.ip} | <strong>Location:</strong> {log.location}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                        <div style={{padding:'16px 28px',borderTop:'1px solid var(--sd-border)',display:'flex',justifyContent:'flex-end',background:'#f9fafb',borderRadius:'0 0 20px 20px'}}>
                            <button onClick={()=>setIsLogsModalOpen(false)} className="sd-btn sd-primary">Close Logs</button>
                        </div>
                    </div>
                </div>
            )}

            {/* ══════════════════ MODAL: Merge Accounts ══════════════════ */}
            {isMergeModalOpen && (
                <div style={{position:'fixed',inset:0,background:'rgba(15,23,42,0.55)',backdropFilter:'blur(6px)',display:'flex',alignItems:'center',justifyContent:'center',padding:16,zIndex:130}}>
                    <div style={{background:'#fff',borderRadius:20,width:'100%',maxWidth:480,boxShadow:'0 24px 80px rgba(0,0,0,0.25)',display:'flex',flexDirection:'column'}}>
                        <div style={{padding:'20px 28px',borderBottom:'1px solid var(--sd-border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                            <div style={{fontSize:16,fontWeight:800,color:'var(--sd-heading)'}}>Merge Duplicate Accounts</div>
                            <button onClick={()=>setIsMergeModalOpen(false)} style={{background:'#f3f4f6',border:'none',borderRadius:8,width:32,height:32,cursor:'pointer',fontSize:16,color:'var(--sd-muted)',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
                        </div>
                        <div style={{padding:28,display:'flex',flexDirection:'column',gap:16}}>
                            <p style={{fontSize:12,color:'var(--sd-muted)',margin:0,lineHeight:1.6}}>Choose a primary user account to keep and a duplicate account to merge. The duplicate account will be deleted from the database.</p>
                            <div>
                                <label className="sd-lbl">Primary Account (Keep)</label>
                                <select value={mergePrimaryId} onChange={e=>setMergePrimaryId(e.target.value)} className="sd-input sd-select">
                                    <option value="">Select Primary User</option>
                                    {(users||[]).map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="sd-lbl">Duplicate Account (Delete)</label>
                                <select value={mergeDuplicateId} onChange={e=>setMergeDuplicateId(e.target.value)} className="sd-input sd-select">
                                    <option value="">Select Duplicate User</option>
                                    {(users||[]).map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
                                </select>
                            </div>
                        </div>
                        <div style={{padding:'16px 28px',borderTop:'1px solid var(--sd-border)',display:'flex',justifyContent:'flex-end',gap:12,background:'#f9fafb',borderRadius:'0 0 20px 20px'}}>
                            <button onClick={()=>setIsMergeModalOpen(false)} className="sd-btn sd-ghost">Cancel</button>
                            <button onClick={handleUserMerge} className="sd-btn sd-primary">Confirm Merge</button>
                        </div>
                    </div>
                </div>
            )}

            {/* ══════════════════ MODAL: Force Reset Password ══════════════════ */}
            {isResetPasswordModalOpen && (
                <div style={{position:'fixed',inset:0,background:'rgba(15,23,42,0.55)',backdropFilter:'blur(6px)',display:'flex',alignItems:'center',justifyContent:'center',padding:16,zIndex:130}}>
                    <div style={{background:'#fff',borderRadius:20,width:'100%',maxWidth:400,boxShadow:'0 24px 80px rgba(0,0,0,0.25)',display:'flex',flexDirection:'column'}}>
                        <div style={{padding:'20px 28px',borderBottom:'1px solid var(--sd-border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                            <div style={{fontSize:16,fontWeight:800,color:'var(--sd-heading)'}}>Force Reset Password</div>
                            <button onClick={()=>setIsResetPasswordModalOpen(false)} style={{background:'#f3f4f6',border:'none',borderRadius:8,width:32,height:32,cursor:'pointer',fontSize:16,color:'var(--sd-muted)',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
                        </div>
                        <div style={{padding:28,display:'flex',flexDirection:'column',gap:16}}>
                            <div>
                                <label className="sd-lbl">New Password</label>
                                <input 
                                    type="password" 
                                    value={resetPasswordValue} 
                                    onChange={e=>setResetPasswordValue(e.target.value)} 
                                    className="sd-input" 
                                    placeholder="Enter new strong password"
                                />
                            </div>
                        </div>
                        <div style={{padding:'16px 28px',borderTop:'1px solid var(--sd-border)',display:'flex',justifyContent:'flex-end',gap:12,background:'#f9fafb',borderRadius:'0 0 20px 20px'}}>
                            <button onClick={()=>setIsResetPasswordModalOpen(false)} className="sd-btn sd-ghost">Cancel</button>
                            <button onClick={()=>handleUserResetPassword(resetPasswordUserId, resetPasswordValue)} className="sd-btn sd-primary">Update Password</button>
                        </div>
                    </div>
                </div>
            )}
            {/* ── SECURITY SETTINGS MODAL ── */}
            {isSecurityModalOpen && (
                <div className="sd-modal-overlay">
                    <div className="sd-modal-content animate-fadeIn" style={{maxWidth:600}}>
                        <div className="sd-modal-header" style={{padding:'20px 28px',borderBottom:'1px solid var(--sd-border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                            <div>
                                <h2 style={{margin:0,fontSize:15,fontWeight:800,color:'var(--sd-heading)'}}>🛡️ Global Security Policy Controls</h2>
                                <p style={{margin:'2px 0 0',fontSize:12,color:'var(--sd-muted)',fontWeight:500}}>Manage authentication rules and IP whitelisting</p>
                            </div>
                            <button onClick={()=>setIsSecurityModalOpen(false)} style={{background:'#f3f4f6',border:'none',borderRadius:8,width:32,height:32,cursor:'pointer',fontSize:16,color:'var(--sd-muted)',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
                        </div>
                        <div className="sd-modal-body" style={{padding:28,display:'flex',flexDirection:'column',gap:24}}>
                            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))', gap:20}}>
                                <div>
                                    <label className="sd-lbl">Global Password Complexity</label>
                                    <select 
                                        className="sd-input sd-select" 
                                        style={{fontSize:12, padding:'8px 12px', height:'auto'}} 
                                        value={settings?.passwordComplexity || 'Strong'}
                                        onChange={(e) => setSettings(prev => ({ ...prev, passwordComplexity: e.target.value }))}
                                    >
                                        <option value="Basic">Basic (Minimum 6 Characters)</option>
                                        <option value="Medium">Medium (Alphanumeric, Min 8 chars)</option>
                                        <option value="Strong">Strong (Uppercase + Special + Numbers)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="sd-lbl">Enforce 2FA Authentication</label>
                                    <select 
                                        className="sd-input sd-select" 
                                        style={{fontSize:12, padding:'8px 12px', height:'auto'}} 
                                        value={settings?.enforce2FA || 'Admin Only'}
                                        onChange={(e) => setSettings(prev => ({ ...prev, enforce2FA: e.target.value }))}
                                    >
                                        <option value="Disabled">Disabled</option>
                                        <option value="Admin Only">Admin Only</option>
                                        <option value="Admin + HR Roles">Admin + HR Roles</option>
                                        <option value="Enforced for All Users">Enforced for All Users</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="sd-lbl">Idle Session Timeout</label>
                                    <select 
                                        className="sd-input sd-select" 
                                        style={{fontSize:12, padding:'8px 12px', height:'auto'}} 
                                        value={settings?.sessionTimeout || '30 Minutes'}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            let mins = 30;
                                            if (val === '15 Minutes') mins = 15;
                                            if (val === '1 Hour') mins = 60;
                                            if (val === 'No Timeout (Persistent)') mins = 1440;
                                            setSettings(prev => ({ ...prev, sessionTimeout: val, sessionTimeoutMinutes: mins }));
                                        }}
                                    >
                                        <option value="15 Minutes">15 Minutes</option>
                                        <option value="30 Minutes">30 Minutes</option>
                                        <option value="1 Hour">1 Hour</option>
                                        <option value="No Timeout (Persistent)">No Timeout (Persistent)</option>
                                    </select>
                                </div>
                            </div>
                            
                            <div style={{display:'flex',justifyContent:'flex-end'}}>
                                <button 
                                    onClick={handleSaveSettings} 
                                    disabled={savingSettings} 
                                    className="sd-btn sd-primary"
                                >
                                    {savingSettings ? 'Saving...' : 'Save Global Settings'}
                                </button>
                            </div>
                            
                            <div style={{borderTop:'1px solid rgba(0,0,0,0.06)', paddingTop:20}}>
                                <div style={{fontSize:13, fontWeight:800, color:'var(--sd-heading)', marginBottom:12}}>🏢 IP Whitelisting per Company</div>
                                <form onSubmit={handleSaveIpWhitelist} style={{display:'flex', flexDirection:'column', gap:16}}>
                                    <div>
                                        <label className="sd-lbl">Select Company</label>
                                        <select 
                                            value={selectedIpCompanyId} 
                                            onChange={e => handleIpCompanyChange(e.target.value)} 
                                            className="sd-input sd-select" 
                                            style={{fontSize:12, padding:'8px 12px', height:'auto'}}
                                        >
                                            <option value="">Select a Company</option>
                                            {companies.filter(c => c.status !== 'Blacklisted').map(c => (
                                                <option key={c._id} value={c._id}>{c.companyName}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="sd-lbl">Allowed IP Addresses (Comma-separated, leave blank for no restrictions)</label>
                                        <input 
                                            type="text" 
                                            value={ipWhitelistText} 
                                            onChange={e => setIpWhitelistText(e.target.value)} 
                                            placeholder="e.g. 192.168.1.1, 203.0.113.50" 
                                            className="sd-input"
                                            style={{fontSize:12, padding:'8px 12px'}}
                                        />
                                    </div>
                                    <div style={{display:'flex',justifyContent:'flex-end'}}>
                                        <button 
                                            type="submit" 
                                            disabled={savingIpWhitelist || !selectedIpCompanyId} 
                                            className="sd-btn sd-primary"
                                        >
                                            {savingIpWhitelist ? 'Saving...' : 'Save Whitelist'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </div>
        </>
    );
}
