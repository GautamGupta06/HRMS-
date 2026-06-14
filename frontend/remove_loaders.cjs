const fs = require('fs');
const file = 'G:/iae-1/hrms/frontend/src/superadmin/SuperAdminDashboard.jsx';
let content = fs.readFileSync(file, 'utf8');

const replacements = [
  // Analytics
  {
    from: `{loadingAnalytics && (
                                    <div style={{textAlign:'center',padding:40,color:'#94a3b8',fontSize:13}}>
                                        <div style={{width:32,height:32,border:'3px solid #e2e8f0',borderTopColor:'#4f46e5',borderRadius:'50%',animation:'spin 1s linear infinite',margin:'0 auto 12px'}}/>
                                        Loading live analytics data...
                                    </div>
                                )}`,
    to: ``
  },
  // Companies
  {
    from: `{loadingCompanies ? <div className="sd-empty"><p className="animate-pulse">Loading companies...</p></div> : (`,
    to: `(`
  },
  // Billing
  {
    from: `{loadingBilling && (
                                                    <div className="sd-empty" style={{padding:40}}>
                                                        <p className="animate-pulse" style={{margin:0}}>Loading billing records...</p>
                                                    </div>
                                                )}`,
    to: ``
  },
  // Plans
  {
    from: `{loadingPlans ? <div className="sd-flat"><div className="sd-empty"><p className="animate-pulse">Loading plans...</p></div></div> : (`,
    to: `(`
  },
  // Users
  {
    from: `{loadingUsers ? (
                                                <tr><td colSpan="8"><div className="sd-empty"><p className="animate-pulse">Loading directory entries...</p></div></td></tr>
                                            ) : (`,
    to: `(`
  },
  // Tickets
  {
    from: `{loadingTickets ? <tr><td colSpan="5"><div className="sd-empty"><p className="animate-pulse">Loading tickets...</p></div></td></tr> : `,
    to: ``
  },
  // Team
  {
    from: `{loadingTeam ? <tr><td colSpan="6"><div className="sd-empty"><p className="animate-pulse">Loading team...</p></div></td></tr> : `,
    to: ``
  },
  // Broadcasts
  {
    from: `{loadingBroadcasts ? <div className="sd-empty"><p className="animate-pulse">Loading...</p></div> : (`,
    to: `(`
  },
  // Settings
  {
    from: `{loadingSettings ? <div className="sd-flat"><div className="sd-empty"><p className="animate-pulse">Loading settings...</p></div></div> : (`,
    to: `(`
  },
  // Integrations
  {
    from: `{isIntegrationLoading ? <div className="sd-flat"><div className="sd-empty"><p className="animate-pulse">Loading integrations...</p></div></div> : (<>`,
    to: `(<>`
  },
  // SSO
  {
    from: `{loadingSso ? <div className="sd-flat"><div className="sd-empty"><p className="animate-pulse">Loading SSO data...</p></div></div> : (<>`,
    to: `(<>`
  },
  // HR Oversight
  {
    from: `{isHrLoading ? <div className="sd-empty"><p className="animate-pulse">Aggregating data...</p></div> : (`,
    to: `(`
  },
  // Reports
  {
    from: `{isReportLoading ? <div className="sd-empty"><p className="animate-pulse">Running query...</p></div> :`,
    to: `:`
  },
  // Team logs
  {
    from: `{loadingTeamLogs ? <div className="animate-pulse" style={{textAlign:'center',padding:20}}>Loading logs...</div> : (`,
    to: `(`
  }
];

let prevContent = content;
replacements.forEach(r => {
  content = content.replace(r.from, r.to);
});

if (content !== prevContent) {
  fs.writeFileSync(file, content);
  console.log('Successfully removed loaders');
} else {
  console.log('No matches found to remove.');
}
