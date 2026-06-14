import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';

export default function CompaniesTab(props) {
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
                                        <button onClick={()=>{
                                            setIsEditMode(false);
                                            setSelectedCompanyId(null);
                                            setLogoFile(null);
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
                                            setIsModalOpen(true);
                                        }} className="sd-btn sd-primary">+ New Client</button>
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
                                                            {comp.status==='Active' && <button onClick={()=>handleImpersonate(comp._id,comp.companyName)} className="sd-btn sd-sm" style={{background:'#f5f3ff',color:'#6d28d9',border:'none'}}>Login As</button>}
                                                            {comp.status==='Pending Approval' && <button onClick={()=>handleStatusChange(comp._id,'Active')} className="sd-btn sd-success-btn sd-sm">Approve</button>}
                                                            {comp.status==='Pending Approval' && <button onClick={()=>handleStatusChange(comp._id,'Rejected')} className="sd-btn sd-danger-btn sd-sm">Reject</button>}
                                                            {comp.status==='Active' && <button onClick={()=>setConfirmModal({ isOpen: true, company: comp, action: 'Suspended' })} className="sd-btn sd-sm" style={{background:'#fff7ed',color:'#c2410c',border:'none'}}>Suspend</button>}
                                                            {comp.status==='Suspended' && <button onClick={()=>handleStatusChange(comp._id,'Active')} className="sd-btn sd-success-btn sd-sm">Restore</button>}
                                                            {comp.status==='Blacklisted' && <button onClick={()=>handleUnblock(comp._id)} className="sd-btn sd-success-btn sd-sm">Unblock</button>}
                                                            {comp.status!=='Blacklisted' && <button onClick={()=>setConfirmModal({ isOpen: true, company: comp, action: 'Blacklisted' })} className="sd-btn sd-ghost sd-sm">Blacklist</button>}
                                                            <button onClick={()=>openEditModal(comp)} className="sd-btn sd-sm" style={{background:'#eff6ff',color:'#1d4ed8',border:'none'}}>Edit</button>
                                                            <button onClick={()=>handleDelete(comp._id)} className="sd-btn sd-danger-btn sd-sm">Delete</button>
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
                                                        {comp.status==='Blacklisted' && <button onClick={()=>handleUnblock(comp._id)} className="sd-btn sd-success-btn sd-sm" style={{flex:1}}>Unblock</button>}
                                                        {comp.status!=='Blacklisted' && <button onClick={()=>setConfirmModal({ isOpen: true, company: comp, action: 'Blacklisted' })} className="sd-btn sd-ghost sd-sm" style={{flex:1}}>Blacklist</button>}
                                                    </div>
                                                    <div style={{display:'flex',gap:8}}>
                                                        <button onClick={()=>openEditModal(comp)} className="sd-btn sd-ghost sd-sm" style={{flex:1}}>Edit</button>
                                                        <button onClick={()=>handleDelete(comp._id)} className="sd-btn sd-danger-btn sd-sm" style={{flex:1}}>Delete</button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )
}
