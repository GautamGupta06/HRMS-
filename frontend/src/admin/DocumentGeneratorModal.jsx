import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import SignatureModal from './SignatureModal';

const API_BASE = '/api';

export default function DocumentGeneratorModal({ employee, onClose }) {
    const [isLoading, setIsLoading] = useState(false);
    const [loadingDocType, setLoadingDocType] = useState(null);
    const [adminProfile, setAdminProfile] = useState(null);
    const [showSignatureModal, setShowSignatureModal] = useState(false);
    const [pendingDocType, setPendingDocType] = useState(null);
    const token = localStorage.getItem('authToken');

    useEffect(() => {
        const fetchAdminProfile = async () => {
            try {
                const res = await fetch(`${API_BASE}/auth/admin-profile`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    setAdminProfile(data);
                }
            } catch (err) {
                console.error('Failed to fetch admin profile', err);
            }
        };
        fetchAdminProfile();
    }, [token]);

    const hasSignature = adminProfile && adminProfile.signature;

    async function handleGenerate(type) {
 
        if (!hasSignature) {

        if (!hasSignature && type !== 'ID Card') {
 
            setPendingDocType(type);
            setShowSignatureModal(true);
            return;
        }
        await generatePdf(type);
    }

    async function generatePdf(type) {
        setIsLoading(true);
        setLoadingDocType(type);
        try {
            const res = await fetch(`${API_BASE}/employees/generate-document`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ empId: employee._id, docType: type })
            });

            if (!res.ok) {
                const errText = await res.text();
                throw new Error(errText || 'Failed to generate document');
            }

            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${type.replace(/\s+/g, '_')}_${employee.empId}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);

            toast.success(`${type} downloaded successfully!`);
        } catch (err) {
            toast.error(err.message || 'Failed to generate document.');
        } finally {
            setIsLoading(false);
            setLoadingDocType(null);
            setPendingDocType(null);
        }
    }

    const handleSignatureSave = (signatureData) => {
        // Update local adminProfile state with new signature
        setAdminProfile(prev => prev ? { ...prev, signature: signatureData } : { signature: signatureData });
        setShowSignatureModal(false);
        if (pendingDocType) {
            generatePdf(pendingDocType);
        }
    };

    const handleReSign = () => {
        setPendingDocType(null);
        setShowSignatureModal(true);
    };

    const docTypes = [
        {
            type: 'ID Card',
            icon: '🪪',
            label: 'ID Card',
            desc: 'Credit-card format employee identity card with photo, department, and contact info.',
            color: '#6366f1'
        },
        {
            type: 'Offer Letter',
            icon: '📄',
            label: 'Offer Letter',
            desc: 'Formal offer of employment with role, department, joining date, company logo and CEO signature.',
            color: '#e63946'
        },
        {
            type: 'Experience Letter',
            icon: '📜',
            label: 'Experience Letter',
            desc: '"To Whom It May Concern" certificate confirming tenure, role, and professional contribution.',
            color: '#059669'
        },
        {
            type: 'Relieving Letter',
            icon: '🚪',
            label: 'Relieving Letter',
            desc: 'Formal acceptance of resignation with last working day and clearance confirmation.',
            color: '#d97706'
        },
    ];

    return (
        <>
            <div style={{
                position: 'fixed', inset: 0, zIndex: 1200,
                background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(6px)',
                display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '16px'
            }}>
                <div style={{
                    background: 'white', borderRadius: '20px', boxShadow: '0 25px 60px rgba(0,0,0,0.25)',
                    display: 'flex', flexDirection: 'column', width: '100%', maxWidth: '640px',
                    overflow: 'hidden', maxHeight: '90vh', overflowY: 'auto'
                }}>
                    {/* Header */}
                    <div style={{
                        padding: '20px 24px', borderBottom: '1px solid #e2e8f0',
                        background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                    }}>
                        <div>
                            <h3 style={{ margin: 0, fontWeight: 900, fontSize: '18px', color: '#0f172a' }}>
                                📑 Document Generator
                            </h3>
                            <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#64748b' }}>
                                Generating for: <strong style={{ color: '#6366f1' }}>{employee.name}</strong> ({employee.empId})
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            style={{
                                width: '36px', height: '36px', borderRadius: '50%', border: '1px solid #e2e8f0',
                                background: 'white', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px',
                                color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}
                        >✕</button>
                    </div>

                    {/* Company Info Banner */}
                    {adminProfile && (
                        <div style={{
                            padding: '12px 24px', background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)',
                            display: 'flex', alignItems: 'center', gap: '14px'
                        }}>
                            {/* Company Logo */}
                            <div style={{
                                width: '48px', height: '48px', borderRadius: '10px', overflow: 'hidden',
                                background: 'rgba(255,255,255,0.15)', border: '2px solid rgba(255,255,255,0.3)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                            }}>
                                {adminProfile.companyLogo && adminProfile.companyLogo.startsWith('data:image') ? (
                                    <img src={adminProfile.companyLogo} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                    <span style={{ fontSize: '20px', fontWeight: 900, color: 'white' }}>
                                        {(adminProfile.companyName || 'C').charAt(0).toUpperCase()}
                                    </span>
                                )}
                            </div>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: '14px', fontWeight: 800, color: 'white' }}>
                                    {adminProfile.companyName || 'Company Name'}
                                </div>
                                <div style={{ fontSize: '11px', color: '#a5b4fc', marginTop: '2px' }}>
                                    Authorized by: <strong style={{ color: '#c7d2fe' }}>{adminProfile.name || 'CEO'}</strong>
                                    {adminProfile.registrationNumber && ` • CIN: ${adminProfile.registrationNumber}`}
                                </div>
                            </div>
                            {/* Signature Status */}
                            <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                {hasSignature ? (
                                    <div>
                                        <div style={{
                                            background: '#dcfce7', color: '#166534', padding: '4px 10px',
                                            borderRadius: '20px', fontSize: '11px', fontWeight: 700, marginBottom: '4px'
                                        }}>
                                            ✅ Signature Saved
                                        </div>
                                        <button
                                            onClick={handleReSign}
                                            style={{
                                                background: 'none', border: '1px solid rgba(255,255,255,0.3)',
                                                color: '#c7d2fe', fontSize: '10px', cursor: 'pointer',
                                                borderRadius: '12px', padding: '3px 10px'
                                            }}
                                        >
                                            Update Signature
                                        </button>
                                    </div>
                                ) : (
                                    <div>
                                        <div style={{
                                            background: '#fef2f2', color: '#991b1b', padding: '4px 10px',
                                            borderRadius: '20px', fontSize: '11px', fontWeight: 700, marginBottom: '4px'
                                        }}>
                                            ⚠️ No Signature
                                        </div>
                                        <button
                                            onClick={handleReSign}
                                            style={{
                                                background: '#e63946', border: 'none', color: 'white',
                                                fontSize: '10px', cursor: 'pointer',
                                                borderRadius: '12px', padding: '3px 10px', fontWeight: 700
                                            }}
                                        >
                                            Add Signature
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Document Cards */}
                    <div style={{ padding: '24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        {docTypes.map(({ type, icon, label, desc, color }) => {
                            const isThisLoading = loadingDocType === type;
                            return (
                                <div key={type} style={{
                                    border: `1px solid #e2e8f0`, borderRadius: '14px', padding: '18px',
                                    display: 'flex', flexDirection: 'column', transition: 'all 0.2s',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                                }}>
                                    <div style={{ fontSize: '32px', marginBottom: '10px' }}>{icon}</div>
                                    <h4 style={{ margin: '0 0 6px', fontWeight: 800, fontSize: '14px', color: '#0f172a' }}>
                                        {label}
                                    </h4>
                                    <p style={{ margin: '0 0 16px', fontSize: '11px', color: '#64748b', flex: 1, lineHeight: 1.6 }}>
                                        {desc}
                                    </p>
                                    {!hasSignature && type !== 'ID Card' && (
                                        <p style={{ fontSize: '10px', color: '#dc2626', marginBottom: '8px', fontWeight: 600 }}>
                                            ⚠️ Signature required
                                        </p>
                                    )}
                                    <button
                                        disabled={isLoading}
                                        onClick={() => handleGenerate(type)}
                                        style={{
                                            background: isThisLoading ? '#94a3b8' : color,
                                            color: 'white', border: 'none', padding: '9px 16px',
                                            borderRadius: '10px', fontSize: '12px', fontWeight: 700,
                                            cursor: isLoading ? 'wait' : 'pointer', transition: 'all 0.2s',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                                        }}
                                    >
                                        {isThisLoading ? (
                                            <>
                                                <span style={{ display: 'inline-block', width: '12px', height: '12px', border: '2px solid rgba(255,255,255,0.4)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                                                Generating...
                                            </>
                                        ) : (
                                            `⬇ Download ${label}`
                                        )}
                                    </button>
                                </div>
                            );
                        })}
                    </div>

                    {/* Footer */}
                    <div style={{ padding: '12px 24px 20px', textAlign: 'center' }}>
                        <p style={{ margin: 0, fontSize: '10px', color: '#94a3b8' }}>
                            PDFs are generated server-side using your company's logo, CEO name, and saved digital signature from the database.
                        </p>
                    </div>
                </div>
            </div>

            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

            {showSignatureModal && (
                <SignatureModal
                    adminName={adminProfile?.name}
                    onClose={() => { setShowSignatureModal(false); setPendingDocType(null); }}
                    onSave={handleSignatureSave}
                />
            )}
        </>
    );
}}
