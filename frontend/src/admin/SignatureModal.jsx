import React, { useRef, useState } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import { toast } from 'react-toastify';

export default function SignatureModal({ onClose, onSave, adminName }) {
    const sigCanvas = useRef({});
    const [isSaving, setIsSaving] = useState(false);
    const [isEmpty, setIsEmpty] = useState(true);

    const clear = () => {
        sigCanvas.current.clear();
        setIsEmpty(true);
    };

    const handleEnd = () => {
        setIsEmpty(sigCanvas.current.isEmpty());
    };

    const save = async () => {
        if (sigCanvas.current.isEmpty()) {
            toast.error('Please provide a signature before saving.');
            return;
        }

        const dataURL = sigCanvas.current.getTrimmedCanvas().toDataURL('image/png');
        setIsSaving(true);

        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch('/api/auth/admin-signature', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ signature: dataURL })
            });

            if (!res.ok) throw new Error('Failed to save signature to database.');

            toast.success('✅ Signature saved successfully!');
            onSave(dataURL);
        } catch (err) {
            toast.error(err.message || 'Failed to save signature.');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 1300,
            background: 'rgba(15,23,42,0.75)', backdropFilter: 'blur(8px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '16px'
        }}>
            <div style={{
                background: 'white', borderRadius: '20px',
                boxShadow: '0 32px 80px rgba(0,0,0,0.35)',
                width: '100%', maxWidth: '500px', overflow: 'hidden'
            }}>
                {/* Header */}
                <div style={{
                    padding: '20px 24px',
                    background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                }}>
                    <div>
                        <h3 style={{ margin: 0, fontWeight: 900, fontSize: '17px', color: 'white' }}>
                            ✍️ CEO / Director Signature
                        </h3>
                        {adminName && (
                            <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#a5b4fc' }}>
                                Signing as: <strong style={{ color: '#c7d2fe' }}>{adminName}</strong>
                            </p>
                        )}
                    </div>
                    <button
                        onClick={onClose}
                        style={{
                            width: '32px', height: '32px', borderRadius: '50%',
                            border: '1px solid rgba(255,255,255,0.25)', background: 'rgba(255,255,255,0.1)',
                            color: 'white', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}
                    >✕</button>
                </div>

                {/* Body */}
                <div style={{ padding: '24px' }}>
                    <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#475569', lineHeight: 1.6 }}>
                        Draw your signature below using your mouse or touch. This will be embedded on all official documents
                        (Offer Letters, Experience Letters, Relieving Letters) and saved securely in the database.
                    </p>

                    {/* Canvas */}
                    <div style={{
                        border: `2px dashed ${isEmpty ? '#cbd5e1' : '#6366f1'}`,
                        borderRadius: '14px', overflow: 'hidden',
                        background: '#f8fafc', position: 'relative',
                        transition: 'border-color 0.2s'
                    }}>
                        <SignatureCanvas
                            ref={sigCanvas}
                            penColor='#0f172a'
                            onEnd={handleEnd}
                            canvasProps={{
                                width: 452,
                                height: 180,
                                style: { width: '100%', height: '180px', display: 'block' }
                            }}
                        />
                        {isEmpty && (
                            <div style={{
                                position: 'absolute', inset: 0,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                pointerEvents: 'none'
                            }}>
                                <p style={{ color: '#94a3b8', fontSize: '13px', fontStyle: 'italic', margin: 0 }}>
                                    ✍️ Sign here…
                                </p>
                            </div>
                        )}
                    </div>

                    <div style={{
                        marginTop: '10px', padding: '8px 12px',
                        background: '#fef9c3', borderRadius: '8px',
                        fontSize: '11px', color: '#854d0e'
                    }}>
                        💡 <strong>Tip:</strong> Use a smooth stroke for best results. Your signature will appear on the bottom-right of all generated PDFs.
                    </div>
                </div>

                {/* Footer */}
                <div style={{
                    padding: '16px 24px', borderTop: '1px solid #e2e8f0',
                    background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                }}>
                    <button
                        onClick={clear}
                        style={{
                            padding: '9px 20px', fontSize: '13px', fontWeight: 700,
                            background: 'white', border: '1px solid #e2e8f0',
                            color: '#64748b', borderRadius: '10px', cursor: 'pointer'
                        }}
                    >
                        🗑 Clear
                    </button>
                    <button
                        onClick={save}
                        disabled={isSaving || isEmpty}
                        style={{
                            padding: '9px 24px', fontSize: '13px', fontWeight: 700,
                            background: isSaving || isEmpty ? '#c7d2fe' : '#6366f1',
                            color: 'white', border: 'none', borderRadius: '10px',
                            cursor: isSaving || isEmpty ? 'not-allowed' : 'pointer',
                            transition: 'all 0.2s'
                        }}
                    >
                        {isSaving ? '⏳ Saving...' : '💾 Save Signature'}
                    </button>
                </div>
            </div>
        </div>
    );
}
