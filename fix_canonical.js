const fs = require('fs');
const path = require('path');

function replaceInFile(filePath, replacements) {
    const fullPath = path.join('frontend/src', filePath);
    if (!fs.existsSync(fullPath)) return;
    
    let content = fs.readFileSync(fullPath, 'utf-8');
    let original = content;
    
    for (const [search, replace] of replacements) {
        // use global replace if search is a regex or string
        if (typeof search === 'string') {
            content = content.split(search).join(replace);
        } else {
            content = content.replace(search, replace);
        }
    }
    
    if (content !== original) {
        fs.writeFileSync(fullPath, content);
        console.log(`Updated ${filePath}`);
    }
}

// 1. SuperAdminDashboard.jsx
replaceInFile('superadmin/SuperAdminDashboard.jsx', [
    ['react-hooks/rules-of-hooks, ', ''],
    ['// eslint-disable-next-line react-hooks/exhaustive-deps\n', ''],
    ['/* eslint-disable react-hooks/exhaustive-deps */', '']
]);

// 2. Dashboard.jsx
replaceInFile('admin/Dashboard.jsx', [
    ['z-[100]', 'z-100'],
    ['min-w-[160px]', 'min-w-40'],
    ['max-w-[200px]', 'max-w-50'],
    ['min-h-[500px]', 'min-h-125']
]);

// 3. Profile.jsx
replaceInFile('admin/Profile.jsx', [
    ['rounded-[2rem]', 'rounded-4xl']
]);

// 4. AdminSidebar.jsx
replaceInFile('components/AdminSidebar.jsx', [
    ['z-[9999]', 'z-9999'],
    ['rounded-[2rem]', 'rounded-4xl'],
    ['gap-[2px]', 'gap-0.5']
]);

// 5. SignupPlanSelect.jsx
replaceInFile('components/SignupPlanSelect.jsx', [ // Assuming it's in components
    ['rounded-[2rem]', 'rounded-4xl']
]);
replaceInFile('admin/SignupPlanSelect.jsx', [ // Or maybe in admin
    ['rounded-[2rem]', 'rounded-4xl']
]);
replaceInFile('SignupPlanSelect.jsx', [ // Or maybe in src
    ['rounded-[2rem]', 'rounded-4xl']
]);

console.log('Fixes applied.');
