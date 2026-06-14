import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';

export default function SettingsTab(props) {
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

    return 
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
}
