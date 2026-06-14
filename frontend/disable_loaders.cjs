const fs = require('fs');
const file = 'G:/iae-1/hrms/frontend/src/superadmin/SuperAdminDashboard.jsx';
let content = fs.readFileSync(file, 'utf8');

// Replace all instances where loading state is set to true
content = content.replace(/set[A-Za-z]+Loading\(true\);?/g, '');
content = content.replace(/setLoading[A-Za-z]+\(true\);?/g, '');
content = content.replace(/setIs[A-Za-z]+Loading\(true\);?/g, '');

// Also change initial state from true to false for those that start true
content = content.replace(/const \[isInitialLoading, setIsInitialLoading\] = useState\(true\);/, 'const [isInitialLoading, setIsInitialLoading] = useState(false);');
content = content.replace(/const \[loadingCompanies, setLoadingCompanies\] = useState\(true\);/, 'const [loadingCompanies, setLoadingCompanies] = useState(false);');

fs.writeFileSync(file, content);
console.log('Disabled all loading states from triggering.');
