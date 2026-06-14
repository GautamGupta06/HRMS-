const fs = require('fs');
const file = 'G:/iae-1/hrms/frontend/src/superadmin/SuperAdminDashboard.jsx';
let content = fs.readFileSync(file, 'utf8');

const regexes = [
  // Companies
  /\{loadingCompanies \? <div className="sd-empty"><p className="animate-pulse">Loading companies\.\.\.<\/p><\/div>[\s\n]*: /g,
  
  // Plans
  /\{loadingPlans \? <div className="sd-flat"><div className="sd-empty"><p className="animate-pulse">Loading plans\.\.\.<\/p><\/div><\/div>[\s\n]*: \(/g,
  
  // Users
  /\{loadingUsers \? \([\s\n]*<tr><td colSpan="8"><div className="sd-empty"><p className="animate-pulse">Loading directory entries\.\.\.<\/p><\/div><\/td><\/tr>[\s\n]*\) : \(/g,
  
  // Tickets
  /\{loadingTickets \? <tr><td colSpan="5"><div className="sd-empty"><p className="animate-pulse">Loading tickets\.\.\.<\/p><\/div><\/td><\/tr>[\s\n]*: /g,
  
  // Team
  /\{loadingTeam \? <tr><td colSpan="6"><div className="sd-empty"><p className="animate-pulse">Loading team\.\.\.<\/p><\/div><\/td><\/tr>[\s\n]*: /g,
  
  // Broadcasts
  /\{loadingBroadcasts \? <div className="sd-empty"><p className="animate-pulse">Loading\.\.\.<\/p><\/div>[\s\n]*: \(/g,
  
  // Settings
  /\{loadingSettings \? <div className="sd-flat"><div className="sd-empty"><p className="animate-pulse">Loading settings\.\.\.<\/p><\/div><\/div>[\s\n]*: \(/g,
  
  // Integrations
  /\{isIntegrationLoading \? <div className="sd-flat"><div className="sd-empty"><p className="animate-pulse">Loading integrations\.\.\.<\/p><\/div><\/div>[\s\n]*: \(\<\>/g,
  
  // SSO
  /\{loadingSso \? <div className="sd-flat"><div className="sd-empty"><p className="animate-pulse">Loading SSO data\.\.\.<\/p><\/div><\/div>[\s\n]*: \(\<\>/g,
  
  // HR
  /\{isHrLoading \? <div className="sd-empty"><p className="animate-pulse">Aggregating data\.\.\.<\/p><\/div>[\s\n]*: \(/g,
  
  // Reports
  /\{isReportLoading \? <div className="sd-empty"><p className="animate-pulse">Running query\.\.\.<\/p><\/div>[\s\n]*:/g,
  
  // Logs
  /\{loadingTeamLogs \? <div className="animate-pulse" style=\{\{textAlign:'center',padding:20\}\}>Loading logs\.\.\.<\/div>[\s\n]*: \(/g
];

let prevContent = content;

// Analytics (multi-line exact match)
const analyticsBlock = `{loadingAnalytics && (
                                    <div style={{textAlign:'center',padding:40,color:'#94a3b8',fontSize:13}}>
                                        <div style={{width:32,height:32,border:'3px solid #e2e8f0',borderTopColor:'#4f46e5',borderRadius:'50%',animation:'spin 1s linear infinite',margin:'0 auto 12px'}}/>
                                        Loading live analytics data...
                                    </div>
                                )}`;
content = content.replace(analyticsBlock, '');

// Billing (multi-line exact match)
const billingBlock = `{loadingBilling && (
                                                    <div className="sd-empty" style={{padding:40}}>
                                                        <p className="animate-pulse" style={{margin:0}}>Loading billing records...</p>
                                                    </div>
                                                )}`;
content = content.replace(billingBlock, '');

// Process regexes
content = content.replace(regexes[0], '');
content = content.replace(regexes[1], '(');
content = content.replace(regexes[2], '(');
content = content.replace(regexes[3], '');
content = content.replace(regexes[4], '');
content = content.replace(regexes[5], '(');
content = content.replace(regexes[6], '(');
content = content.replace(regexes[7], '(<>');
content = content.replace(regexes[8], '(<>');
content = content.replace(regexes[9], '(');
content = content.replace(regexes[10], '');
content = content.replace(regexes[11], '(');

if (content !== prevContent) {
  fs.writeFileSync(file, content);
  console.log('Successfully replaced all loading blocks.');
} else {
  console.log('No matches found.');
}
