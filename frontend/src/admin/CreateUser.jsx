import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar';
// ✅ IMPORT TOASTIFY HOOKS
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function AdminCreateUser() {
    const navigate = useNavigate();
    // Core Form Fields State
    const [name, setName] = useState('');
    const [gender, setGender] = useState('Male');
    const [dob, setDob] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [addressLat, setAddressLat] = useState(null);
    const [addressLng, setAddressLng] = useState(null);
    const [isAddressVerified, setIsAddressVerified] = useState(false);
    const [addressSuggestions, setAddressSuggestions] = useState([]);
    const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);
    const [showAddressDropdown, setShowAddressDropdown] = useState(false);
    const addressWrapperRef = useRef(null);
    const [previousCompany, setPreviousCompany] = useState('');
    const [previousRole, setPreviousRole] = useState('');
    const [yearsOfExperience, setYearsOfExperience] = useState('');
    const [positionLevel, setPositionLevel] = useState('Member');
    const [employmentType, setEmploymentType] = useState('Full-time');
    
    // Probation Management State Layers
    const [probationPeriodValue, setProbationPeriodValue] = useState('');
    const [probationPeriodUnit, setProbationPeriodUnit] = useState('Months');

    // 📁 Document Upload State Layers
    const [resumeFile, setResumeFile] = useState(null);
    const [panFile, setPanFile] = useState(null);
    const [aadhaarFile, setAadhaarFile] = useState(null);

    // Dynamic Role Management State Layers
    const [roles, setRoles] = useState(['employee', 'hr']);
    const [selectedRole, setSelectedRole] = useState('employee');
    const [newRoleTitle, setNewRoleTitle] = useState('');
    const [isCreatingCustomRole, setIsCreatingCustomRole] = useState(false);
    
    // Dynamic Designation Management State Layers
    const [designations, setDesignations] = useState([]);
    const [newDesignationTitle, setNewDesignationTitle] = useState('');
    const [isCreatingCustomDesignation, setIsCreatingCustomDesignation] = useState(false);

    // Dynamic Department Management State Layers
    const [departments, setDepartments] = useState([]);
    const [selectedDepartment, setSelectedDepartment] = useState('');

    // Dynamic Leader Assignment Handling State Layers
    const [teamLeaders, setTeamLeaders] = useState([]);
    const [selectedLeader, setSelectedLeader] = useState('');

    // Dynamic Shift Assignment Handling State Layers
    const [shifts, setShifts] = useState([]);
    const [selectedShift, setSelectedShift] = useState('');

    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    // Close dropdown if clicked outside
    useEffect(() => {
        function handleClickOutside(event) {
            if (addressWrapperRef.current && !addressWrapperRef.current.contains(event.target)) {
                setShowAddressDropdown(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Initial Synchronization Pipeline Hooks
    useEffect(() => {
        async function fetchSystemConfigPools() {
            const token = localStorage.getItem('authToken');

            // Fetch Departments
            try {
                const res = await fetch('/api/departments', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.length > 0) setDepartments(data.map(d => d.name || d));
                }
            } catch (err) { console.error(err); }

            // Fetch Roles (system access roles: employee, hr + custom)
            try {
                const res = await fetch('/api/roles', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    const combined = ['employee', 'hr', ...data.map(r => r.title || r)];
                    setRoles([...new Set(combined.map(r => typeof r === 'string' ? r.toLowerCase() : r))]);
                }
            } catch (err) { console.error(err); }

            // Fetch Designations (position levels created in Dashboard)
            try {
                const res = await fetch('/api/designations', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    const combined = data.map(d => d.title || d);
                    setDesignations([...new Set(combined)]);
                }
            } catch (err) { console.error(err); }

            // Team Leaders fetched dynamically when dept changes (see useEffect below)


            // Fetch Shifts
            try {
                const res = await fetch('/api/shifts', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.length > 0) setShifts(data);
                }
            } catch (err) { console.error(err); }
        };
        fetchSystemConfigPools();
    }, []);

    // Selection Matrix Defaults
    useEffect(() => {
        if (departments.length > 0 && !selectedDepartment) setSelectedDepartment(departments[0]);
        if (roles.length > 0 && !selectedRole) setSelectedRole(roles[0]);
        if (designations.length > 0 && !designations.includes(positionLevel)) {
            setPositionLevel(designations[0]);
        } else if (designations.length === 0) {
            setPositionLevel('');
        }
        if (shifts.length > 0 && !selectedShift) setSelectedShift(shifts[0]._id);
    }, [departments, roles, designations, shifts]);

    // Re-fetch team leaders whenever the selected department changes
    useEffect(() => {
        if (!selectedDepartment) {
            setTeamLeaders([]);
            setSelectedLeader('');
            return;
        }
        const token = localStorage.getItem('authToken');
        fetch(`/api/employees/team-leaders?department=${encodeURIComponent(selectedDepartment)}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        })
            .then(res => res.ok ? res.json() : [])
            .then(data => {
                setTeamLeaders(data);
                // Reset leader selection if current leader is no longer in the list
                if (data.length > 0 && selectedLeader) {
                    const stillValid = data.some(l => l._id === selectedLeader);
                    if (!stillValid) setSelectedLeader('');
                } else if (data.length === 0) {
                    setSelectedLeader('');
                }
            })
            .catch(err => console.error('Team leader fetch error:', err));
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedDepartment]);



    async function handleDeleteRole(targetRole) {
        if (targetRole === 'employee' || targetRole === 'hr') {
            toast.warning("Core system parameters cannot be deleted.");
            return;
        }
        if (!confirm(`Are you sure you want to remove the role "${targetRole}"?`)) return;
        try {
            const token = localStorage.getItem('authToken');
            await fetch('/api/roles', {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: targetRole })
            });
            const updated = roles.filter(r => r !== targetRole);
            setRoles(updated);
            if (selectedRole === targetRole) setSelectedRole(updated[0] || 'employee');
            toast.info(`Role "${targetRole}" removed.`);
        } catch (err) { console.error(err); }
    };



    let fetchTimeout;
    const handleAddressChange = (e) => {
        const val = e.target.value;
        setAddress(val);
        setIsAddressVerified(false);
        setAddressLat(null);
        setAddressLng(null);
        if (!val.trim()) {
            setAddressSuggestions([]);
            setShowAddressDropdown(false);
            return;
        }
        setShowAddressDropdown(true);
        setIsFetchingSuggestions(true);
        clearTimeout(fetchTimeout);
        fetchTimeout = setTimeout(async () => {
            try {
                const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(val)}&limit=5`);
                const data = await res.json();
                setAddressSuggestions(data);
            } catch (err) {
                console.error(err);
            } finally {
                setIsFetchingSuggestions(false);
            }
        }, 500);
    };

    const handleSelectAddress = (suggestion) => {
        setAddress(suggestion.display_name);
        setAddressLat(suggestion.lat);
        setAddressLng(suggestion.lon);
        setIsAddressVerified(true);
        setShowAddressDropdown(false);
        setAddressSuggestions([]);
    };

    const handleDropCurrentLocation = () => {
        if (!navigator.geolocation) {
            alert('Geolocation is not supported by your browser');
            return;
        }
        navigator.geolocation.getCurrentPosition(async (pos) => {
            const { latitude, longitude } = pos.coords;
            try {
                const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
                const data = await res.json();
                if (data && data.display_name) {
                    setAddress(data.display_name);
                    setAddressLat(latitude);
                    setAddressLng(longitude);
                    setIsAddressVerified(true);
                    setShowAddressDropdown(false);
                    setAddressSuggestions([]);
                }
            } catch (err) {
                console.error(err);
                alert('Could not resolve current location address');
            }
        }, () => {
            alert('Unable to retrieve your location');
        });
    };

    async function handleCreateUser(e) {
        e.preventDefault();
        setIsLoading(true);

        let activeRoleStr = selectedRole;
        let activeDepartmentStr = selectedDepartment;
        const token = localStorage.getItem('authToken');

        if (isCreatingCustomRole) {
            if (!newRoleTitle.trim()) {
                toast.error('Please specify a valid custom role title.');
                setIsLoading(false);
                return;
            }
            activeRoleStr = newRoleTitle.trim().toLowerCase();
            try {
                await fetch('/api/roles', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ title: activeRoleStr })
                });
            } catch (err) { console.error(err); }
        }

        let activePositionStr = positionLevel;

        // 🔧„ MUTATION STRATEGY: Construct Multipart FormData rather than standard raw JSON objects
        const formData = new FormData();
        formData.append('name', name);
        formData.append('gender', gender);
        formData.append('dob', dob);
        formData.append('email', email);
        formData.append('password', password);
        formData.append('role', activeRoleStr);
        formData.append('positionLevel', activePositionStr);
        formData.append('employmentType', employmentType);
        formData.append('department', activeDepartmentStr);
        formData.append('phone', phone);
        formData.append('address', address);
        if (addressLat) formData.append('addressLat', addressLat);
        if (addressLng) formData.append('addressLng', addressLng);
        formData.append('previousCompany', previousCompany || 'None');
        formData.append('previousRole', previousRole || 'None');
        formData.append('yearsOfExperience', yearsOfExperience || '0 Years');
        formData.append('assignedLeader', selectedLeader || '');
        if (selectedShift) formData.append('shift', selectedShift);

        // Automatically calculate Probation End Date and Join Date
        if (probationPeriodValue && probationPeriodUnit) {
            const val = parseInt(probationPeriodValue, 10) || 0;
            let daysToAdd = 0;
            if (probationPeriodUnit === 'Days') daysToAdd = val;
            else if (probationPeriodUnit === 'Weeks') daysToAdd = val * 7;
            else if (probationPeriodUnit === 'Months') daysToAdd = val * 30;

            const today = new Date();
            const probEnd = new Date(today.getTime() + (daysToAdd * 24 * 60 * 60 * 1000));
            // Setting joinDate as next day after probation
            const joinD = new Date(probEnd.getTime() + (24 * 60 * 60 * 1000));

            formData.append('probationEndDate', probEnd.toISOString());
            formData.append('joinDate', joinD.toISOString());
        } else {
            const today = new Date();
            formData.append('probationEndDate', today.toISOString());
            const joinD = new Date(today.getTime() + (24 * 60 * 60 * 1000));
            formData.append('joinDate', joinD.toISOString());
        }

        // Append explicit documents safely if pinned by field change actions
        if (resumeFile) formData.append('resume', resumeFile);
        if (panFile) formData.append('panCard', panFile);
        if (aadhaarFile) formData.append('aadhaarCard', aadhaarFile);

        try {
            const res = await fetch('/api/employees/create-employee', {
                method: 'POST',
                // ⚠️ CRITICAL: Remove 'Content-Type' header when passing FormData; the browser sets it automatically with the boundary token!
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });
            const data = await res.json();

            if (!res.ok) throw new Error(data.message || 'Failed to onboard account');

            toast.success(`🎉 Profile created successfully! Assigned ID: ${data.empId}`, {
                position: "top-right",
                autoClose: 4000,
                theme: "light",
            });

            // Reset text states
            setName(''); setDob(''); setEmail(''); setPassword(''); setPhone(''); setAddress(''); setPreviousCompany(''); setPreviousRole(''); setYearsOfExperience(''); setNewRoleTitle(''); setNewDesignationTitle(''); setSelectedLeader(''); setPositionLevel(designations[0] || 'Member'); setEmploymentType('Full-time'); setProbationPeriodValue(''); setProbationPeriodUnit('Months');
            setIsCreatingCustomRole(false);

            // Reset files input elements context 
            setResumeFile(null); setPanFile(null); setAadhaarFile(null);
            document.querySelectorAll('input[type="file"]').forEach(input => input.value = '');


            if (isCreatingCustomRole && !roles.includes(activeRoleStr)) {
                setRoles(prev => [...prev, activeRoleStr]);
                setSelectedRole(activeRoleStr);
            }

            const updatedLeadersRes = await fetch('/api/employees/team-leaders', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (updatedLeadersRes.ok) {
                const updatedLeadersData = await updatedLeadersRes.json();
                setTeamLeaders(updatedLeadersData);
            }

        } catch (err) {
            toast.error(`⚠️ ${err.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex bg-white font-sans">
            <ToastContainer />
            <AdminSidebar activeModule="onboard" />

            <main className="flex-1 p-4 md:p-8 overflow-y-auto">
                <div className="max-w-3xl mx-auto space-y-8">

                    <div className="border-b border-neutral-100 pb-6">
                        <h1 className="text-3xl font-black text-black tracking-tight uppercase">Onboard New Personnel</h1>
                        <p className="text-sm text-neutral-500 mt-1">Register user system accounts into the runtime index</p>
                    </div>

                    <form onSubmit={handleCreateUser} autoComplete="none" className="bg-white rounded-3xl border border-neutral-200 p-6 space-y-8 shadow-sm">

                        {/* Group 1: Core Identity Parameters */}
                        <div>
                            <h3 className="text-[10px] font-black text-orange-600 uppercase tracking-widest mb-4">1. System Identity Info</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Generated Employee ID</label>
                                    <input
                                        type="text"
                                        placeholder="— Auto-Generated on Commit —"
                                        disabled
                                        className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 font-mono text-neutral-400 italic cursor-not-allowed select-none font-bold"
                                    />
                                </div>

                                <div className="bg-neutral-50/50 border border-neutral-100 rounded-2xl p-4 space-y-3">
                                    <div className="flex justify-between items-center">
                                        <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest">System Access Role</label>
                                        <button type="button" onClick={() => setIsCreatingCustomRole(!isCreatingCustomRole)} className="text-[9px] font-black uppercase tracking-wider text-orange-500 bg-orange-50 px-2.5 py-1 rounded-md">
                                            {isCreatingCustomRole ? "View Options" : "+ Add New Role"}
                                        </button>
                                    </div>

                                    {isCreatingCustomRole ? (
                                        <input type="text" required value={newRoleTitle} onChange={(e) => setNewRoleTitle(e.target.value)} placeholder="e.g. Sales man" className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold" />
                                    ) : (
                                        <div className="flex gap-2">
                                            <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold text-black capitalize">
                                                {roles.map((r, i) => <option key={i} value={r}>{r}</option>)}
                                            </select>
                                            {selectedRole !== 'employee' && selectedRole !== 'hr' && (
                                                <button type="button" onClick={() => handleDeleteRole(selectedRole)} className="px-3 bg-rose-50 text-rose-600 rounded-xl border border-rose-100 font-bold hover:bg-rose-100 transition-all" title="Remove Role">✖</button>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="bg-neutral-50/50 border border-neutral-100 rounded-2xl p-4 space-y-3">
                                    <div className="flex justify-between items-center">
                                        <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest">Staff Position Level</label>
                                        <button type="button" onClick={() => navigate('/admin/Dashboard#designations')} className="text-[9px] font-black uppercase tracking-wider text-orange-500 bg-orange-50 px-2.5 py-1 rounded-md">
                                            + Add New Designation
                                        </button>
                                    </div>

                                    <div className="flex gap-2">
                                        <select
                                            value={positionLevel}
                                            onChange={(e) => setPositionLevel(e.target.value)}
                                            className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold text-black capitalize"
                                        >
                                            {designations.length === 0 && <option value="" disabled>No designations created</option>}
                                            {designations.map((level) => (
                                                <option key={level} value={level}>{level}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="bg-neutral-50/50 border border-neutral-100 rounded-2xl p-4 space-y-3">
                                    <div className="flex justify-between items-center">
                                        <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest">Employment Type</label>
                                    </div>
                                    <select
                                        value={employmentType}
                                        onChange={(e) => setEmploymentType(e.target.value)}
                                        className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold text-black capitalize"
                                    >
                                        <option value="Full-time">Full-time</option>
                                        <option value="Part-time">Part-time</option>
                                        <option value="Contract">Contract</option>
                                        <option value="Intern">Intern</option>
                                    </select>
                                </div>

                                <div className="sm:col-span-2 bg-neutral-50/50 border border-neutral-100 rounded-2xl p-4 space-y-3">
                                    <div className="flex justify-between items-center">
                                        <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest">
                                            Probation Duration (Under Review Period)
                                        </label>
                                    </div>
                                    <div className="flex gap-2">
                                        <input
                                            type="number"
                                            min="0"
                                            placeholder="e.g. 3"
                                            value={probationPeriodValue}
                                            onChange={(e) => setProbationPeriodValue(e.target.value)}
                                            className="w-1/2 px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold text-black"
                                        />
                                        <select
                                            value={probationPeriodUnit}
                                            onChange={(e) => setProbationPeriodUnit(e.target.value)}
                                            className="w-1/2 px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold text-black"
                                        >
                                            <option value="Days">Days</option>
                                            <option value="Weeks">Weeks</option>
                                            <option value="Months">Months</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="sm:col-span-2 bg-neutral-50/30 border border-neutral-100 rounded-2xl p-4">
                                    <div className="flex justify-between items-baseline mb-2">
                                        <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest">
                                            Assign Reporting Team Leader
                                            {selectedDepartment && <span className="ml-1 text-orange-500">({selectedDepartment} dept)</span>}
                                        </label>
                                        <span className="text-[9px] text-neutral-400 lowercase font-medium italic">optional (defaults to null / unassigned)</span>
                                    </div>
                                    <select
                                        value={selectedLeader}
                                        onChange={(e) => setSelectedLeader(e.target.value)}
                                        className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-white focus:ring-2 focus:ring-orange-500 outline-none transition-all font-bold text-black"
                                    >
                                        <option value="">— Unassigned (None) —</option>
                                        {teamLeaders.length === 0 && selectedDepartment && (
                                            <option disabled value="">No Team Leads found in {selectedDepartment} dept</option>
                                        )}
                                        {teamLeaders.map((leader) => (
                                            <option key={leader._id} value={leader._id}>
                                                {leader.name} ({leader.empId}) — {leader.positionLevel || leader.role?.toUpperCase()}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Group 2: Personal Profile Variables */}
                        <div className="border-t border-neutral-100 pt-6">
                            <h3 className="text-[10px] font-black text-orange-600 uppercase tracking-widest mb-4">2. Profile Personal Specifics</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                                <div>
                                    <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Full Legal Name</label>
                                    <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Yash" required autoComplete="new-user-name" className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold" />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Date of Birth</label>
                                    <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} required autoComplete="off" className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold text-black" />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Gender Option</label>
                                    <select value={gender} onChange={(e) => setGender(e.target.value)} className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold text-black">
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Group 3: Contact Details */}
                        <div className="border-t border-neutral-100 pt-6">
                            <h3 className="text-[10px] font-black text-orange-600 uppercase tracking-widest mb-4">3. Contact & Department Info</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Corporate Email</label>
                                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="yash.dev@company.com" required autoComplete="new-user-email" className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold" />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Secure Account Password</label>
                                    <div className="relative">
                                        <input 
                                            type={showPassword ? "text" : "password"} 
                                            value={password} 
                                            onChange={(e) => setPassword(e.target.value)} 
                                            placeholder="••••••••" 
                                            required 
                                            autoComplete="new-password" 
                                            className="w-full px-4 py-3 pr-10 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold" 
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                                        >
                                            {showPassword ? (
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                                                </svg>
                                            ) : (
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                </svg>
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <div className="sm:col-span-2 bg-neutral-50/50 border border-neutral-100 rounded-2xl p-4 space-y-3">
                                    <div className="flex justify-between items-center">
                                        <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest">
                                            Assigned Department Wing
                                        </label>
                                    </div>
                                    <div className="flex gap-2">
                                        <select value={selectedDepartment} onChange={(e) => setSelectedDepartment(e.target.value)} required className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold text-black">
                                            {departments.length === 0 && <option value="" disabled>No departments created yet</option>}
                                            {departments.map((dept, idx) => <option key={idx} value={dept}>{dept}</option>)}
                                        </select>
                                    </div>
                                </div>
                                
                                <div>
                                    <div className="flex justify-between items-center">
                                        <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest">
                                            Work Shift
                                        </label>
                                    </div>
                                    <div className="flex gap-2">
                                        <select value={selectedShift} onChange={(e) => setSelectedShift(e.target.value)} required className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold text-black">
                                            {shifts.length === 0 && <option value="" disabled>No shifts available</option>}
                                            {shifts.map((shift) => <option key={shift._id} value={shift._id}>{shift.name} ({shift.startTime} - {shift.endTime})</option>)}
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Active Mobile Number</label>
                                    <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 (555) 019-2834" autoComplete="tel" className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold" />
                                </div>
                                <div className="sm:col-span-2" ref={addressWrapperRef}>
                                    <div className="flex items-center justify-between mb-2">
                                        <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest">Residential Address Location</label>
                                        <button 
                                            type="button" 
                                            onClick={handleDropCurrentLocation}
                                            className="text-[9px] font-bold text-rose-600 hover:text-rose-700 uppercase tracking-widest flex items-center gap-1 bg-rose-50 px-2 py-1 rounded"
                                        >
                                            📍 Drop Current Location
                                        </button>
                                    </div>
                                    <div className="relative">
                                        <input 
                                            type="text" 
                                            value={address} 
                                            onChange={handleAddressChange} 
                                            placeholder="123 Tech Avenue, Silicon Valley, CA" 
                                            autoComplete="off" 
                                            className={`w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold ${isAddressVerified ? 'pr-10 bg-emerald-50 text-emerald-800' : ''}`}
                                        />
                                        {isAddressVerified && (
                                            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center">
                                                <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs font-black">
                                                    ✓
                                                </div>
                                            </div>
                                        )}
                                        
                                        {isAddressVerified ? (
                                            <div className="mt-2 flex items-center gap-2">
                                                <span className="text-[10px] font-bold text-emerald-600">✓ Verified by Map</span>
                                            </div>
                                        ) : address.trim() && !showAddressDropdown ? (
                                            <div className="mt-2 flex items-center gap-2">
                                                <span className="text-[10px] font-bold text-neutral-400">Custom Address</span>
                                            </div>
                                        ) : null}

                                        {showAddressDropdown && address.trim() && (
                                            <div className="absolute z-[100] w-full mt-1 bg-white border border-neutral-200 rounded-xl shadow-2xl max-h-60 overflow-y-auto">
                                                {isFetchingSuggestions ? (
                                                    <div className="p-4 text-xs text-neutral-500 text-center">Searching...</div>
                                                ) : addressSuggestions.length > 0 ? (
                                                    <ul className="py-2">
                                                        {addressSuggestions.map((suggestion, idx) => (
                                                            <li 
                                                                key={idx} 
                                                                onClick={() => handleSelectAddress(suggestion)}
                                                                className="px-4 py-3 hover:bg-orange-50 cursor-pointer border-b border-neutral-50 last:border-0 transition-colors flex items-start gap-3 group"
                                                            >
                                                                <span className="text-xl opacity-50 group-hover:opacity-100 group-hover:text-orange-500 transition-all mt-0.5">📍</span>
                                                                <div>
                                                                    <p className="text-sm font-bold text-black leading-tight group-hover:text-orange-700">{suggestion.display_name.split(',')[0]}</p>
                                                                    <p className="text-[10px] font-semibold text-neutral-400 mt-1 line-clamp-1 group-hover:text-orange-500">{suggestion.display_name}</p>
                                                                </div>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                ) : (
                                                    <div className="p-4 text-xs text-neutral-500 text-center">No exact matches found</div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="mt-4">
                                        <label className="flex items-center gap-2 text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">
                                            <span>🗺️ Live Map Preview</span>
                                        </label>
                                        <div className="rounded-xl overflow-hidden border border-neutral-200 bg-neutral-50 shadow-sm">
                                            <iframe
                                                title="Google Maps Preview"
                                                width="100%"
                                                height="200"
                                                style={{border:0, display:'block'}}
                                                loading="lazy"
                                                allowFullScreen
                                                src={`https://maps.google.com/maps?q=${encodeURIComponent(address || 'India')}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                                            ></iframe>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Group 4: Background Info */}
                        <div className="border-t border-neutral-100 pt-6">
                            <h3 className="text-[10px] font-black text-orange-600 uppercase tracking-widest mb-4">4. Professional Industry Background</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                                <div>
                                    <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Previous Corporate Employer</label>
                                    <input type="text" value={previousCompany} onChange={(e) => setPreviousCompany(e.target.value)} placeholder="e.g. PixelCraft Studios" autoComplete="off" className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold" />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Previous Corporate Role</label>
                                    <input type="text" value={previousRole} onChange={(e) => setPreviousRole(e.target.value)} placeholder="e.g. UI Developer" autoComplete="off" className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold" />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Cumulative Track Duration</label>
                                    <input type="text" value={yearsOfExperience} onChange={(e) => setYearsOfExperience(e.target.value)} placeholder="e.g. 2.5 Years" autoComplete="off" className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none font-bold" />
                                </div>
                            </div>
                        </div>

                        {/* ➕ Group 5: Document Upload Vault Layout */}
                        <div className="border-t border-neutral-100 pt-6">
                            <h3 className="text-[10px] font-black text-orange-600 uppercase tracking-widest mb-4">5. Employee Verification Documents (PDF Only)</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                {/* Resume Picker */}
                                <div className="border-2 border-dashed border-neutral-200 rounded-2xl p-4 flex flex-col items-center justify-center bg-neutral-50 hover:bg-white transition-all group">
                                    <label className="cursor-pointer text-center w-full">
                                        <span className="block text-xl mb-1">📄</span>
                                        <span className="block text-[10px] font-black text-neutral-500 uppercase tracking-wide group-hover:text-orange-500">Upload Resume</span>
                                        <input
                                            type="file"
                                            accept=".pdf"
                                            onChange={(e) => setResumeFile(e.target.files[0])}
                                            className="hidden"
                                        />
                                    </label>
                                    {resumeFile && (
                                        <p className="mt-2 text-[10px] bg-orange-50 text-orange-600 px-2 py-0.5 rounded-md font-mono truncate max-w-full font-bold">
                                            ✓ {resumeFile.name}
                                        </p>
                                    )}
                                </div>

                                {/* PAN Card Picker */}
                                <div className="border-2 border-dashed border-neutral-200 rounded-2xl p-4 flex flex-col items-center justify-center bg-neutral-50 hover:bg-white transition-all group">
                                    <label className="cursor-pointer text-center w-full">
                                        <span className="block text-xl mb-1">💳</span>
                                        <span className="block text-[10px] font-black text-neutral-500 uppercase tracking-wide group-hover:text-orange-500">Upload PAN Card</span>
                                        <input
                                            type="file"
                                            accept=".pdf"
                                            onChange={(e) => setPanFile(e.target.files[0])}
                                            className="hidden"
                                        />
                                    </label>
                                    {panFile && (
                                        <p className="mt-2 text-[10px] bg-orange-50 text-orange-600 px-2 py-0.5 rounded-md font-mono truncate max-w-full font-bold">
                                            ✓ {panFile.name}
                                        </p>
                                    )}
                                </div>

                                {/* Aadhaar Card Picker */}
                                <div className="border-2 border-dashed border-neutral-200 rounded-2xl p-4 flex flex-col items-center justify-center bg-neutral-50 hover:bg-white transition-all group">
                                    <label className="cursor-pointer text-center w-full">
                                        <span className="block text-xl mb-1">🆔</span>
                                        <span className="block text-[10px] font-black text-neutral-500 uppercase tracking-wide group-hover:text-orange-500">Upload Aadhaar Card</span>
                                        <input
                                            type="file"
                                            accept=".pdf"
                                            onChange={(e) => setAadhaarFile(e.target.files[0])}
                                            className="hidden"
                                        />
                                    </label>
                                    {aadhaarFile && (
                                        <p className="mt-2 text-[10px] bg-orange-50 text-orange-600 px-2 py-0.5 rounded-md font-mono truncate max-w-full font-bold">
                                            ✓ {aadhaarFile.name}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <button type="submit" disabled={isLoading} className="w-full bg-black text-white font-black text-[10px] uppercase tracking-widest py-4 rounded-xl hover:bg-black transition-all shadow-md shadow-neutral-200 disabled:opacity-50">
                            {isLoading ? "Writing Profile Ledger..." : "Commit Profile to Database"}
                        </button>
                    </form>
                </div>
            </main>
        </div>
    );
}