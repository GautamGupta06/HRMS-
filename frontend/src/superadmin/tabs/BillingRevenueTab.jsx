import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';

export default function BillingRevenueTab(props) {
    const {
        selectedCity,
        tooltip,
        isInitialLoading,
        viewMode,
        billingSubTab,
        companies,
        billingStats,
        users,
        tickets,
        settings,
        teamMembers,
        loadingTeam,
        teamForm,
        isTeamLogsModalOpen,
        teamLogs,
        loadingTeamLogs,
        isTeamModalOpen,
        loadingCompanies,
        loadingBilling,
        loadingUsers,
        loadingTickets,
        loadingSettings,
        savingSettings,
        isEditTeamMode,
        selectedTeamMemberId,
        isDeleteTeamModalOpen,
        ssoAnalytics,
        ssoLogs,
        loadingSso,
        teamMemberToDelete,
        reportData,
        selectedReportType,
        scheduledReports,
        newSchedule,
        isReportLoading,
        analyticsData,
        loadingAnalytics,
        analyticsSubTab,
        slackUrl,
        teamsUrl,
        waToken,
        waPhoneId,
        isModalOpen,
        isEditMode,
        selectedCompanyId,
        logoFile,
        selectedCompanyDetails,
        selectedStatusFilter,
        confirmModal,
        userSearchQuery,
        userRoleFilter,
        userStatusFilter,
        userCompanyFilter,
        userDateFilter,
        selectedIpCompanyId,
        ipWhitelistText,
        savingIpWhitelist,
        selectedUserIds,
        isLogsModalOpen,
        selectedUserLogs,
        isMergeModalOpen,
        mergePrimaryId,
        mergeDuplicateId,
        isResetPasswordModalOpen,
        resetPasswordUserId,
        resetPasswordValue,
        isSecurityModalOpen,
        storageMetrics,
        sourcePlatform,
        selectedFile,
        isImporting,
        importStatus,
        retentionDays,
        policyMessage,
        purgeLoading,
        exportFormat,
        dbHealth,
        backups,
        isBackupLoading,
        hrOversightData,
        hrSummary,
        isHrLoading,
        chartTrendsData,
        formData,
        plans,
        broadcasts,
        loadingBroadcasts,
        sendingBroadcast,
        broadcastForm,
        loadingPlans,
        isPlanModalOpen,
        isEditPlanMode,
        selectedPlanId,
        planForm,
        integrationConfig,
        isIntegrationLoading,
        webhookInput,
        showApiKey,
        setActiveTab,
        setIsInitialLoading,
        setViewMode,
        setBillingSubTab,
        setCompanies,
        setBillingStats,
        setUsers,
        setTickets,
        setSettings,
        setTeamMembers,
        setLoadingTeam,
        setTeamForm,
        setIsTeamLogsModalOpen,
        setTeamLogs,
        setLoadingTeamLogs,
        setIsTeamModalOpen,
        setLoadingCompanies,
        setLoadingBilling,
        setLoadingUsers,
        setLoadingTickets,
        setLoadingSettings,
        setSavingSettings,
        setIsEditTeamMode,
        setSelectedTeamMemberId,
        setIsDeleteTeamModalOpen,
        setSsoAnalytics,
        setSsoLogs,
        setLoadingSso,
        setTeamMemberToDelete,
        setReportData,
        setSelectedReportType,
        setScheduledReports,
        setNewSchedule,
        setIsReportLoading,
        setAnalyticsData,
        setLoadingAnalytics,
        setAnalyticsSubTab,
        setSlackUrl,
        setTeamsUrl,
        setWaToken,
        setWaPhoneId,
        setIsModalOpen,
        setIsEditMode,
        setSelectedCompanyId,
        setLogoFile,
        setSelectedCompanyDetails,
        setSelectedStatusFilter,
        setConfirmModal,
        setUserSearchQuery,
        setUserRoleFilter,
        setUserStatusFilter,
        setUserCompanyFilter,
        setUserDateFilter,
        setSelectedIpCompanyId,
        setIpWhitelistText,
        setSavingIpWhitelist,
        setSelectedUserIds,
        setIsLogsModalOpen,
        setSelectedUserLogs,
        setIsMergeModalOpen,
        setMergePrimaryId,
        setMergeDuplicateId,
        setIsResetPasswordModalOpen,
        setResetPasswordUserId,
        setResetPasswordValue,
        setIsSecurityModalOpen,
        setStorageMetrics,
        setSourcePlatform,
        setSelectedFile,
        setIsImporting,
        setImportStatus,
        setRetentionDays,
        setPolicyMessage,
        setPurgeLoading,
        setExportFormat,
        setDbHealth,
        setBackups,
        setIsBackupLoading,
        setHrOversightData,
        setHrSummary,
        setIsHrLoading,
        setChartTrendsData,
        setFormData,
        setPlans,
        setBroadcasts,
        setLoadingBroadcasts,
        setSendingBroadcast,
        setBroadcastForm,
        setLoadingPlans,
        setIsPlanModalOpen,
        setIsEditPlanMode,
        setSelectedPlanId,
        setPlanForm,
        setIntegrationConfig,
        setIsIntegrationLoading,
        setWebhookInput,
        setShowApiKey,
        CustomDonutChart,
        CustomBarChart,
        navigate,
        location,
        fetchCompanies,
        fetchBillingStats,
        fetchUsers,
        fetchTickets,
        fetchSettings,
        fetchTeamMembers,
        fetchSsoData,
        fetchBroadcasts,
        fetchIntegrationSettings,
        toast,
        handleEditCompany,
        handleSuspendCompany,
        handleBlacklistCompany,
        handleTestPayment,
        handleSaveSettings,
        handleSaveIpWhitelist,
        handleIpCompanyChange,
        handleUserResetPassword,
        handleUserMerge,
        handleUserImpersonate,
        fetchUserLogs,
        handleUserBulkDeactivate,
        handleCreateBackup,
        handleRestoreBackup,
        handleImmediatePurge,
        handleApplyRetention,
        handleImportSubmit,
        handleScheduleReport,
        downloadCSVReport,
        fetchReportMetrics,
        handleCompanySubmit,
        handlePlanSubmit,
        handlePlanDelete,
        openEditPlanModal,
        handleSendBroadcast,
        handleSaveIntegration,
        handleTeamSubmit,
        handleTeamDelete,
        openEditTeamModal,
        fetchTeamLogs,
        getStatusBadge,
        pieColors
    } = props;

    return (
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
                                            <h2 style={{margin:0,fontSize:52,fontWeight:900,letterSpacing:'-0.04em',lineHeight:1}}>₹{safeTotalRevenue.toLocaleString('en-IN')}</h2>
                                            <p style={{margin:'10px 0 0',fontSize:12,color:'rgba(148,163,184,0.8)',fontWeight:500}}>Across {paidCompanies.length} paid subscriptions</p>
                                        </div>
                                        <div style={{display:'flex',gap:16,flexWrap:'wrap'}}>
                                            <div style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:16,padding:'18px 22px',backdropFilter:'blur(10px)',minWidth:140}}>
                                                <p style={{margin:'0 0 4px',fontSize:9,fontWeight:700,color:'rgba(165,180,252,0.7)',textTransform:'uppercase',letterSpacing:'.12em'}}>Annual Run Rate</p>
                                                <p style={{margin:0,fontSize:22,fontWeight:900,color:'#a5b4fc'}}>₹{(safeTotalARR/100000).toFixed(1)}L</p>
                                            </div>
                                            <div style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:16,padding:'18px 22px',backdropFilter:'blur(10px)',minWidth:140}}>
                                                <p style={{margin:'0 0 4px',fontSize:9,fontWeight:700,color:'rgba(165,180,252,0.7)',textTransform:'uppercase',letterSpacing:'.12em'}}>Churned</p>
                                                <p style={{margin:0,fontSize:22,fontWeight:900,color:'#fca5a5'}}>{safeChurned}</p>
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
                                                <><div style={{fontSize:28,fontWeight:900,color,letterSpacing:'-0.03em',lineHeight:1}}>{safePlanCounts[key]??0}</div>
                                                   <div style={{fontSize:11,fontWeight:700,color,opacity:0.7,marginTop:4,textTransform:'uppercase',letterSpacing:'.08em'}}>{emoji} {label}</div></>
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
                    )
}
