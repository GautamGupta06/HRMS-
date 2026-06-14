import { useState, useEffect } from 'react';
import EmployeeSidebar from '@/components/EmployeeSidebar';
// ✅ IMPORT TOASTIFY HOOKS NATIVELY
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function EmployeeProfile() {
  const [employee, setEmployee] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  // Core Form Fields State
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [role, setRole] = useState("");
  const [department, setDepartment] = useState("");
  const [previousCompany, setPreviousCompany] = useState("");
  const [previousRole, setPreviousRole] = useState("");
  const [yearsOfExperience, setYearsOfExperience] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactRelation, setEmergencyContactRelation] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [skills, setSkills] = useState("");
  const [education, setEducation] = useState("");
  const [profilePhoto, setProfilePhoto] = useState("");

  // Verification & UI Staging States
  const [isPhoneVerified, setIsPhoneVerified] = useState(true);
  const [isVerifyingPhone, setIsVerifyingPhone] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Auto Country-Code Formatter Engine
  const formatPhoneNumber = (value) => {
    const digits = value.replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length <= 10) return digits;
    return digits.slice(0, 10);
  };

  // 📝 GET: FETCH PROFILE DATA NATIVELY FROM DB ON MOUNT
  async function fetchEmployeeProfileData() {
    setIsLoading(true);
    const token = localStorage.getItem('authToken');

    try {
      const res = await fetch('/api/employees/profile', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || "Failed to parse system data ledger.");

      // Bind data straight into our functional view nodes
      setEmployee(data);
      setPhone(data.phone || "");
      setAddress(data.address || "");
      setRole(data.role || "");
      setDepartment(data.department || "");
      setPreviousCompany(data.previousCompany || "");
      setPreviousRole(data.previousRole || "");
      setYearsOfExperience(data.yearsOfExperience || "");
      setBankName(data.bankName || "");
      setAccountNumber(data.accountNumber || "");
      setEmergencyContactName(data.emergencyContactName || "");
      setEmergencyContactRelation(data.emergencyContactRelation || "");
      setEmergencyContactPhone(data.emergencyContactPhone || "");
      setSkills(Array.isArray(data.skills) ? data.skills.join(", ") : data.skills || "");
      setEducation(Array.isArray(data.education) ? data.education.map(e => `${e.degree || ''} | ${e.institution || ''} | ${e.year || ''}`).join("\n") : data.education || "");
      setProfilePhoto(data.profilePhoto || "");

      setIsPhoneVerified(true);
    } catch (err) {
      toast.error(`❌ Sync Failure: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployeeProfileData();
  }, []);

  const handlePhoneChange = (e) => {
    const formattedValue = formatPhoneNumber(e.target.value);
    setPhone(formattedValue);
    setIsPhoneVerified(formattedValue === employee?.phone);
  };

  const handleTriggerVerification = () => {
    setIsVerifyingPhone(true);
    toast.info("✉️ Verification code dispatched to your mobile terminal! (Use '1234' for testing)");
  };

  const handleVerifyOtp = () => {
    if (otpCode === "1234") {
      toast.success("🎯 Mobile signature challenge verified successfully!");
      setIsPhoneVerified(true);
      setIsVerifyingPhone(false);
      setOtpCode("");
    } else {
      toast.error("⚠️ Invalid verification code. Security challenge failed.");
    }
  };

  // 🚀 PUT: COMMIT METADATA UPDATES CLEARLY INTO MONGO DATA FIELDS
  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!isPhoneVerified) {
      toast.warning("🔧 Verification Lock Active: Complete mobile authentication before committing changes.");
      return;
    }

    setIsLoading(true);
    const token = localStorage.getItem('authToken');

    const updatedPayload = {
      phone,
      address,
      role,
      department,
      previousCompany,
      previousRole,
      yearsOfExperience,
      bankName,
      accountNumber,
      emergencyContactName,
      emergencyContactRelation,
      emergencyContactPhone,
      skills,
      education,
      profilePhoto
    };

    try {
      const res = await fetch('/api/employees/profile', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updatedPayload)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || "Could not write updates.");

      toast.success("🎉 Profile records successfully updated in the database cluster!");
      setIsEditing(false);
      fetchEmployeeProfileData(); // Reload document context cleanly
    } catch (err) {
      toast.error(`❌ Update Error: ${err.message}`);
      setIsLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setIsVerifyingPhone(false);
    setOtpCode("");
    if (employee) {
      setPhone(employee.phone || "");
      setAddress(employee.address || "");
      setRole(employee.role || "");
      setDepartment(employee.department || "");
      setPreviousCompany(employee.previousCompany || "");
      setPreviousRole(employee.previousRole || "");
      setYearsOfExperience(employee.yearsOfExperience || "");
      setBankName(employee.bankName || "");
      setAccountNumber(employee.accountNumber || "");
      setEmergencyContactName(employee.emergencyContactName || "");
      setEmergencyContactRelation(employee.emergencyContactRelation || "");
      setEmergencyContactPhone(employee.emergencyContactPhone || "");
      setSkills(Array.isArray(employee.skills) ? employee.skills.join(", ") : employee.skills || "");
      setEducation(Array.isArray(employee.education) ? employee.education.map(e => `${e.degree || ''} | ${e.institution || ''} | ${e.year || ''}`).join("\n") : employee.education || "");
      setProfilePhoto(employee.profilePhoto || "");
      setIsPhoneVerified(true);
    }
  };

  const handleProfilePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePhoto(reader.result);
        toast.info("📸 Profile photo staged! Save profile to apply changes.");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDownloadIdCard = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch('/api/employees/generate-document', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ empId: employee._id, docType: 'ID Card' })
      });
      if (!res.ok) {
        let errMsg = "Could not download ID Card.";
        try {
          const errData = await res.json();
          if (errData && errData.message) {
            errMsg = errData.message;
          }
        } catch (_) {}
        throw new Error(errMsg);
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ID_Card_${employee.empId}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success("🪪 ID Card downloaded successfully!");
    } catch (err) {
      toast.error(err.message.startsWith('❌') ? err.message : `❌ ${err.message}`);
    }
  };

  // 📄 Document Upload Handler
  const handleDocumentUpload = async (e, docId) => {
    const file = e.target.files[0];
    if (!file) return;
    
    if (file.type !== 'application/pdf') {
        toast.error("Only PDF files are allowed.");
        return;
    }

    const token = localStorage.getItem('authToken');
    const formData = new FormData();
    formData.append(docId, file);

    try {
      const response = await fetch('/api/employees/profile/documents', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        toast.success(`${docId === 'panCard' ? 'PAN' : 'Aadhaar'} Document updated successfully!`);
        fetchEmployeeProfileData();
      } else {
        const error = await response.json();
        toast.error(error.message || "Failed to upload document");
      }
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Upload failed due to network error.");
    }
  };

  // 🌐 Helper to open uploaded file locations natively in a fresh window shell
  const handleViewDocument = (filename) => {
    if (!filename) {
      toast.error("⚠️ Document resource unavailable or missing for this worker profile.");
      return;
    }
    const baseUrl = 'http://localhost:5000'; // Fallback to local API server if API_URL isn't perfectly parsing
    window.open(`${baseUrl}/uploads/${filename}`, '_blank');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white font-sans text-xs font-black uppercase tracking-widest text-neutral-400 animate-pulse">
        Syncing with Mongoose Employee Database Cluster Nodes...
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white font-sans text-xs font-black uppercase tracking-widest text-orange-500">
        ⚠️ Profile could not be resolved. Please log in again.
      </div>
    );
  }

  // 📦 Build structural arrays dynamically directly from current document values
  const documentLedger = [
    {
      id: "resume",
      canUpload: false,
      filename: employee.resume,
      displayTitle: employee.resume ? employee.resume.split('-').slice(2).join('-') : "Missing File Asset",
      label: "Professional CV / Resume Document Asset"
    },
    {
      id: "panCard",
      canUpload: true,
      filename: employee.panCard,
      displayTitle: employee.panCard ? employee.panCard.split('-').slice(2).join('-') : "Missing File Asset",
      label: "PAN Card Compliance Identity File"
    },
    {
      id: "aadhaarCard",
      canUpload: true,
      filename: employee.aadhaarCard,
      displayTitle: employee.aadhaarCard ? employee.aadhaarCard.split('-').slice(2).join('-') : "Missing File Asset",
      label: "Identity Verification Registry Data (Aadhaar)"
    }
  ];

  const getMissingItems = () => {
    if (!employee) return [];
    const missing = [];
    if (!employee.accountNumber) missing.push("Salary Account");
    if (!employee.emergencyContactName || !employee.emergencyContactRelation || !employee.emergencyContactPhone) {
      missing.push("Emergency Contact");
    }
    if (!employee.skills || employee.skills.length === 0) missing.push("Skills & Qualifications");
    if (!employee.education || employee.education.length === 0) missing.push("Education History");
    if (!employee.profilePhoto) missing.push("Profile Photo");
    return missing;
  };

  const missingItemsList = getMissingItems();

  return (
    <div className="min-h-screen flex bg-white font-sans text-gray-900 selection:bg-orange-500 selection:text-white">
      <ToastContainer position="top-right" autoClose={4000} theme="light" />

      <EmployeeSidebar activeModule="profile" />

      <div className="flex-1 p-5 md:p-8 overflow-y-auto bg-white scrollbar-thin scrollbar-thumb-black md:ml-64">
        
        {/* Consolidated Missing Profile Details Warning Block */}
        {employee && missingItemsList.length > 0 && (
          <div className="max-w-4xl mx-auto mb-8 bg-neutral-950 border border-black text-white px-6 py-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl shadow-black/5 animate-fadeIn">
            <div>
              <h4 className="text-xs font-black uppercase tracking-widest text-orange-500 mb-1">Action Required: Profile Details Incomplete</h4>
              <p className="text-[11px] font-bold tracking-wide text-neutral-300">
                Please update your profile details. Missing elements: {missingItemsList.join(', ')}.
              </p>
            </div>
            <button 
              onClick={() => setIsEditing(true)} 
              className="bg-gradient-to-r from-orange-500 to-orange-600 hover:opacity-95 text-white text-[9px] font-black uppercase tracking-widest px-5 py-3 rounded-xl transition-all duration-300 transform active:scale-95 shadow-md shrink-0 self-start sm:self-center"
            >
              Update Now
            </button>
          </div>
        )}

        <div className="max-w-4xl mx-auto space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

             {/* Left Column: Avatar Summary Display Node Card */}
            <div className="md:col-span-1 bg-white rounded-3xl p-6 border border-neutral-200/80 transition-all duration-300 transform hover:scale-[1.01] hover:shadow-md flex flex-col items-center text-center h-fit">
              <div className="relative group w-28 h-28 rounded-full bg-gradient-to-br from-neutral-900 to-black flex items-center justify-center text-white text-3xl font-black shadow-lg overflow-hidden mb-5 uppercase select-none border-4 border-white ring-2 ring-neutral-200">
                {profilePhoto ? (
                  <img src={profilePhoto} alt={employee.name} className="w-full h-full object-cover" />
                ) : employee.profilePhoto ? (
                  <img src={employee.profilePhoto} alt={employee.name} className="w-full h-full object-cover" />
                ) : (
                  <span>{employee.name ? employee.name.charAt(0) : "?"}</span>
                )}
              </div>
              
              {isEditing && (
                <div className="mb-4">
                  <label className="text-[9px] font-black uppercase tracking-widest bg-neutral-100 hover:bg-neutral-200 text-black px-3.5 py-2 rounded-xl cursor-pointer border border-neutral-300 transition-all">
                    Choose Photo
                    <input type="file" accept="image/*" onChange={handleProfilePhotoChange} className="hidden" />
                  </label>
                </div>
              )}

              <h2 className="text-xl font-black text-black tracking-tight leading-tight">{employee.name}</h2>
              <p className="text-[9px] font-black text-white mt-2 uppercase tracking-widest bg-black border border-black px-3 py-1 rounded-md mb-2 capitalize">
                {employee.role}
              </p>

              <button
                type="button"
                onClick={handleDownloadIdCard}
                className="w-full mt-3 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:opacity-95 text-white text-[9px] font-black uppercase tracking-widest transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
              >
                🪪 Download ID Card
              </button>

              <div className="w-full border-t border-neutral-100 my-4" />
              <div className="w-full text-left space-y-4">
                <div>
                  <span className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Employee ID</span>
                  <span className="text-xs font-mono font-black text-black bg-neutral-50 px-2.5 py-1 rounded border border-neutral-200 block w-fit tracking-wide">{employee.empId}</span>
                </div>
                <div>
                  <span className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Joining Date</span>
                  <span className="text-xs font-black text-neutral-800 tracking-tight">
                    {employee.createdAt ? new Date(employee.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : "—"}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Corporate Email</span>
                  <span className="text-xs font-bold text-neutral-800 font-mono break-all tracking-tight">{employee.email}</span>
                </div>
              </div>
            </div>

            {/* Right Column: Profile Content Inputs Workspace */}
            <div className="md:col-span-2 space-y-6">
              
              {/* Profile details Block */}
              <div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-sm transition-all duration-300 hover:border-neutral-300">
                <div className="flex justify-between items-center mb-6 pb-3 border-b border-neutral-100">
                  <h3 className="text-xs font-black text-black uppercase tracking-widest">Profile Details</h3>
                  <button
                    onClick={isEditing ? handleCancelEdit : () => setIsEditing(true)}
                    className={`text-[9px] font-black uppercase tracking-widest px-4 py-2.5 rounded-xl transition-all duration-300 transform active:scale-95 border ${
                      isEditing 
                        ? 'bg-neutral-100 text-neutral-500 border-neutral-200' 
                        : 'bg-white text-black border-neutral-300 hover:border-black'
                    }`}
                  >
                    {isEditing ? "Cancel" : "Edit Profile"}
                  </button>
                </div>

                {!isEditing ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[
                        { label: 'Current Role Designation', value: employee.role },
                        { label: 'Assigned Department', value: employee.department },
                        { label: 'Primary Contact Number', value: employee.phone ? `+91 ${employee.phone.slice(0, 5)} ${employee.phone.slice(5, 10)}` : "—" },
                        { label: 'Residential Address Location', value: employee.address || "—" },
                        { label: 'Salary Bank Name', value: employee.bankName || "—", alert: !employee.accountNumber },
                        { label: 'Salary A/C Number', value: employee.accountNumber || "—", alert: !employee.accountNumber },
                      ].map((item, idx) => (
                        <div key={idx} className={`p-4 rounded-2xl border transition-all duration-300 ${item.alert ? 'bg-neutral-50 border-orange-500/30' : 'bg-neutral-50/60 border-neutral-100'}`}>
                          <span className={`block text-[9px] font-black uppercase tracking-widest mb-1 ${item.alert ? 'text-orange-500' : 'text-gray-400'}`}>{item.label}</span>
                          <span className={`text-sm font-black tracking-tight capitalize ${item.alert ? 'text-black' : 'text-neutral-900'}`}>{item.value}</span>
                        </div>
                      ))}
                    </div>

                    {/* Emergency Contact Card */}
                    <div className="bg-neutral-50 p-5 rounded-2xl border border-neutral-200">
                      <h4 className="text-[9px] font-black text-orange-500 uppercase tracking-widest mb-4">Emergency Contact</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                        <div>
                          <span className="block text-[9px] text-gray-400 font-black uppercase mb-1">Name</span>
                          <span className="font-black text-black tracking-tight">{employee.emergencyContactName || "—"}</span>
                        </div>
                        <div>
                          <span className="block text-[9px] text-gray-400 font-black uppercase mb-1">Relation</span>
                          <span className="font-black text-black tracking-tight">{employee.emergencyContactRelation || "—"}</span>
                        </div>
                        <div>
                          <span className="block text-[9px] text-gray-400 font-black uppercase mb-1">Phone</span>
                          <span className="font-black text-black tracking-tight">{employee.emergencyContactPhone || "—"}</span>
                        </div>
                      </div>
                    </div>

                    {/* Skills & Qualifications */}
                    <div className="bg-neutral-50 p-5 rounded-2xl border border-neutral-200">
                      <h4 className="text-[9px] font-black text-orange-500 uppercase tracking-widest mb-4">Skills & Qualifications</h4>
                      <div className="flex flex-wrap gap-2">
                        {employee.skills && employee.skills.length > 0 ? (
                          employee.skills.map((skill, i) => (
                            <span key={i} className="px-3 py-1.5 bg-black text-white text-[9px] font-black uppercase tracking-widest rounded-lg border border-black shadow-sm">
                              {skill}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-gray-400 italic">No skills catalogued.</span>
                        )}
                      </div>
                    </div>

                    {/* Education & Experience History */}
                    <div className="bg-neutral-50 p-5 rounded-2xl border border-neutral-200">
                      <h4 className="text-[9px] font-black text-orange-500 uppercase tracking-widest mb-4">Education History</h4>
                      <div className="space-y-4">
                        {employee.education && employee.education.length > 0 ? (
                          employee.education.map((edu, i) => (
                            <div key={i} className="flex justify-between items-center pb-2 border-b border-neutral-200/50 last:border-b-0 last:pb-0">
                              <div>
                                <span className="block text-[11px] font-black text-black">{edu.degree}</span>
                                <span className="block text-[9px] font-bold text-gray-400 uppercase tracking-wider">{edu.institution}</span>
                              </div>
                              <span className="text-[10px] font-mono font-black text-orange-600 bg-orange-50 px-2.5 py-1 rounded-lg border border-orange-100">{edu.year}</span>
                            </div>
                          ))
                        ) : (
                          <span className="text-xs text-gray-400 italic">No education records catalogued.</span>
                        )}
                      </div>
                    </div>

                    {/* Past Experience Summary Card */}
                    <div className="bg-neutral-50 p-5 rounded-2xl border border-neutral-200">
                      <h4 className="text-[9px] font-black text-orange-500 uppercase tracking-widest mb-4">Past Experience Summary</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                        <div>
                          <span className="block text-[9px] text-gray-400 font-black uppercase mb-1">Corporate Company</span>
                          <span className="font-black text-black tracking-tight">{employee.previousCompany || "—"}</span>
                        </div>
                        <div>
                          <span className="block text-[9px] text-gray-400 font-black uppercase mb-1">Role Designation</span>
                          <span className="font-black text-black tracking-tight">{employee.previousRole || "—"}</span>
                        </div>
                        <div>
                          <span className="block text-[9px] text-gray-400 font-black uppercase mb-1">Track Tenure</span>
                          <span className="font-black text-black tracking-tight">{employee.yearsOfExperience || "—"}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSaveProfile} className="space-y-5" autoComplete="off">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Role</label>
                        <input type="text" value={role} onChange={(e) => setRole(e.target.value)} disabled={isVerifyingPhone} className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold text-black disabled:opacity-60" />
                      </div>
                      <div>
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Department</label>
                        <input type="text" value={department} onChange={(e) => setDepartment(e.target.value)} disabled={isVerifyingPhone} className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold text-black disabled:opacity-60" />
                      </div>

                      {/* Emergency Contact Info */}
                      <div>
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Emergency Contact Name</label>
                        <input type="text" value={emergencyContactName} onChange={(e) => setEmergencyContactName(e.target.value)} disabled={isVerifyingPhone} className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold text-black disabled:opacity-60" />
                      </div>
                      <div>
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Emergency Contact Relation</label>
                        <input type="text" value={emergencyContactRelation} onChange={(e) => setEmergencyContactRelation(e.target.value)} disabled={isVerifyingPhone} className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold text-black disabled:opacity-60" />
                      </div>
                      <div>
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Emergency Contact Phone</label>
                        <input type="text" value={emergencyContactPhone} onChange={(e) => setEmergencyContactPhone(e.target.value)} disabled={isVerifyingPhone} className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold text-black disabled:opacity-60" />
                      </div>

                      {/* Skills */}
                      <div>
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Skills (Comma Separated)</label>
                        <input type="text" value={skills} onChange={(e) => setSkills(e.target.value)} disabled={isVerifyingPhone} placeholder="e.g. React, Node, MongoDB" className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold text-black disabled:opacity-60" />
                      </div>

                      {/* Education */}
                      <div className="sm:col-span-2">
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Education History (degree | institution | year - one per line)</label>
                        <textarea rows={4} value={education} onChange={(e) => setEducation(e.target.value)} disabled={isVerifyingPhone} placeholder="e.g. B.Tech | IIT | 2024&#10;HSC | CBSE | 2020" className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold text-black disabled:opacity-60 resize-none" />
                      </div>

                      {/* PHONE RE-VERIFICATION BLOCK NODE */}
                      <div>
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Phone</label>
                        <div className="relative flex items-center">
                          <input
                            type="text"
                            maxLength={10}
                            placeholder="10-digit mobile number"
                            value={phone}
                            onChange={handlePhoneChange}
                            disabled={isVerifyingPhone}
                            className="w-full pl-4 pr-20 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold text-black disabled:opacity-60"
                          />
                          <div className="absolute right-3 flex items-center">
                            {isPhoneVerified ? (
                              <div className="flex items-center justify-center w-6 h-6 rounded-full bg-neutral-950 text-orange-500" title="Verified">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                  <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                                </svg>
                              </div>
                            ) : (
                              !isVerifyingPhone && phone.length === 10 && (
                                <button
                                  type="button"
                                  onClick={handleTriggerVerification}
                                  className="text-[9px] font-black uppercase tracking-wider bg-orange-500 hover:bg-orange-600 text-white px-2.5 py-1.5 rounded-md transition-all duration-300 transform active:scale-95 shadow-sm"
                                >
                                  Verify
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Address</label>
                        <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} disabled={isVerifyingPhone} className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold text-black disabled:opacity-60" />
                        
                        <div className="mt-4">
                            <label className="flex items-center gap-2 text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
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

                      {/* EXPERIENCE SPECIFICS */}
                      <div>
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Previous Company</label>
                        <input type="text" value={previousCompany} onChange={(e) => setPreviousCompany(e.target.value)} disabled={isVerifyingPhone} className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold text-black disabled:opacity-60" />
                      </div>
                      <div>
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Previous Role Designation</label>
                        <input type="text" value={previousRole} onChange={(e) => setPreviousRole(e.target.value)} disabled={isVerifyingPhone} className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold text-black disabled:opacity-60" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Years of Experience</label>
                        <input type="text" value={yearsOfExperience} onChange={(e) => setYearsOfExperience(e.target.value)} disabled={isVerifyingPhone} className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold text-black disabled:opacity-60" />
                      </div>
                    </div>

                    {/* Financial Details Node */}
                    <div className="mt-6 pt-6 border-t border-neutral-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Bank Name</label>
                        <input type="text" placeholder="e.g. HDFC Bank" value={bankName} onChange={(e) => { setBankName(e.target.value); if (!employee.bankName) setIsPhoneVerified(false); }} disabled={isVerifyingPhone || !!employee.accountNumber} className={`w-full px-4 py-3 text-sm rounded-xl border transition-all font-bold outline-none disabled:opacity-60 ${!employee.accountNumber && !bankName ? 'border-orange-500/40 bg-neutral-50 text-black focus:ring-2 focus:ring-orange-500' : 'border-neutral-200 bg-neutral-50 text-black focus:bg-white focus:ring-2 focus:ring-black'}`} />
                      </div>
                      <div>
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Salary A/C Number</label>
                        <input type="text" placeholder="Account Number" value={accountNumber} onChange={(e) => { setAccountNumber(e.target.value); if (!employee.accountNumber) setIsPhoneVerified(false); }} disabled={isVerifyingPhone || !!employee.accountNumber} className={`w-full px-4 py-3 text-sm rounded-xl border transition-all font-bold outline-none disabled:opacity-60 ${!employee.accountNumber && !accountNumber ? 'border-orange-500/40 bg-neutral-50 text-black focus:ring-2 focus:ring-orange-500' : 'border-neutral-200 bg-neutral-50 text-black focus:bg-white focus:ring-2 focus:ring-black'}`} />
                        {!!employee.accountNumber && <p className="text-[9px] text-gray-400 mt-2 font-bold uppercase tracking-wider italic">* Contact HR to update locked financial details.</p>}
                      </div>
                    </div>

                    {/* Inline OTP Field Drawer */}
                    {isVerifyingPhone && (
                      <div className="mt-4 p-5 bg-neutral-50 border border-neutral-200 rounded-2xl space-y-3 animate-fadeIn">
                        <div className="flex flex-col">
                          <label className="block text-[9px] font-black text-black uppercase tracking-widest mb-2">Enter 4-Digit Verification Code</label>
                          <div className="flex gap-3">
                            <input type="text" maxLength="4" placeholder="••••" value={otpCode} onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))} className="w-32 px-4 py-3 text-center text-sm tracking-widest rounded-xl border border-neutral-200 bg-white focus:ring-2 focus:ring-orange-500 outline-none transition-all font-mono font-black text-black" />
                            <button type="button" onClick={handleVerifyOtp} className="bg-black hover:bg-neutral-900 text-white text-[9px] font-black uppercase tracking-widest px-6 rounded-xl transition-all duration-300 transform active:scale-95 shadow-md">Verify Code</button>
                          </div>
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={!isPhoneVerified}
                      className={`w-full font-black text-[9px] uppercase tracking-widest py-4 rounded-xl transition-all duration-300 transform active:scale-[0.99] shadow-lg ${
                        isPhoneVerified 
                          ? 'bg-gradient-to-r from-neutral-900 to-black text-white hover:shadow-black/10' 
                          : 'bg-neutral-100 text-neutral-400 cursor-not-allowed shadow-none'
                      }`}
                    >
                      Update Profile Info
                    </button>
                  </form>
                )}
              </div>

              {/* Secure Attached Documents Layout Block */}
              <div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-sm transition-all duration-300 hover:border-neutral-300">
                <h3 className="text-xs font-black text-black uppercase tracking-widest mb-2">Attached Documents Ledger</h3>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-6">Verify or dispatch cloud compliance attachments</p>
                
                <div className="divide-y divide-neutral-100 border border-neutral-100 rounded-2xl overflow-hidden bg-neutral-50/30">
                  {documentLedger.map((doc, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 transition-all duration-200 hover:bg-neutral-50">
                      
                      {/* Left: Metadata Labels */}
                      <div className="space-y-1 max-w-full sm:max-w-[60%]">
                        <span className="block text-[9px] font-black text-gray-400 uppercase tracking-widest">{doc.label}</span>
                        <span className={`block text-xs font-mono font-black truncate tracking-tight ${doc.filename ? 'text-black' : 'text-orange-500/80'}`} title={doc.displayTitle}>
                          {doc.displayTitle}
                        </span>
                      </div>

                      {/* Right: Unified Operational Actions Container */}
                      <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                        
                        {/* Interactive Verification Badges based on File State */}
                        <div>
                          {doc.filename ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[9px] font-black bg-black text-white uppercase tracking-wider border border-black shadow-sm">
                              ✓ Verified Asset
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[9px] font-black bg-white text-orange-500 uppercase tracking-wider border border-orange-500/20 shadow-sm">
                              ⚠ Awaiting Record
                            </span>
                          )}
                        </div>

                        {/* Clean Single Action Target Field Selector */}
                        <div>
                          {doc.filename ? (
                            <button
                              type="button"
                              onClick={() => handleViewDocument(doc.filename)}
                              className="text-[9px] font-black border border-neutral-200 bg-white hover:border-black text-black px-5 py-2.5 rounded-xl transition-all duration-300 uppercase tracking-widest shadow-sm active:scale-95 cursor-pointer"
                            >
                              View
                            </button>
                          ) : doc.canUpload ? (
                            <>
                              <button
                                type="button"
                                onClick={() => document.getElementById(`upload-${doc.id}`).click()}
                                className="text-[9px] font-black border border-orange-500 bg-gradient-to-r from-orange-500 to-orange-600 hover:opacity-95 text-white px-5 py-2.5 rounded-xl transition-all duration-300 uppercase tracking-widest shadow-sm active:scale-95 cursor-pointer"
                              >
                                Upload
                              </button>
                              <input 
                                type="file" 
                                id={`upload-${doc.id}`} 
                                className="hidden" 
                                accept="application/pdf"
                                onChange={(e) => handleDocumentUpload(e, doc.id)}
                              />
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled
                              className="text-[9px] font-black border border-neutral-200 bg-neutral-100 text-neutral-400 px-5 py-2.5 rounded-xl uppercase tracking-widest cursor-not-allowed"
                            >
                              Locked
                            </button>
                          )}
                        </div>

                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}