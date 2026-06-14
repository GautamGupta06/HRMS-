const fs=require('fs'); 
const path='G:/iae-1/hrms/frontend/src/superadmin/SuperAdminDashboard.jsx'; 
let c=fs.readFileSync(path,'utf8'); 
c=c.replace(/\balert\(/g, 'toast('); 
if(!c.includes('react-toastify')){ 
    c="import { toast, ToastContainer } from 'react-toastify';\nimport 'react-toastify/dist/ReactToastify.css';\n"+c; 
    c=c.replace('return (\n        <>', 'return (\n        <>\n        <ToastContainer position="top-right" autoClose={4000} theme="light" />'); 
} 
fs.writeFileSync(path,c);
