import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';

export default function DataManagementTab(props) {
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
                                    <a href={exportFormat === 'json' ? '/api/data-management/export-json' : `/api/data-management/export-companies?format=${exportFormat}`} download className="w-full text-center font-black text-xs uppercase tracking-widest py-4 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg mt-auto transition-all">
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
                    )
}
