import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import SuperAdminSidebar from './SuperAdminSidebar';

const PlanManagement = () => {
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        priceMonthly: 0,
        priceYearly: 0,
        maxEmployees: 50,
        maxHrUsers: 3,
        maxDepartments: 10,
        storageLimitGB: 10,
        isPopular: false,
        isRecommended: false,
        yearlyDiscountPercent: 20,
        modules: {
            globalChat: false,
            announcement: false,
            asset: false,
            recruitment: false,
            compliance: false,
            training: false,
            projects: false,
            documents: false,
            expense: false,
            performance: false
        }
    });

    const fetchPlans = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get('http://localhost:5000/api/superadmin/plans', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (response.data.success) {
                setPlans(response.data.plans);
            }
        } catch (error) {
            console.error('Error fetching plans:', error);
            toast.error('Failed to load subscription plans');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPlans();
    }, []);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleModuleChange = (moduleName) => {
        setFormData(prev => ({
            ...prev,
            modules: {
                ...prev.modules,
                [moduleName]: !prev.modules[moduleName]
            }
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem('token');
            if (editMode) {
                await axios.put(`http://localhost:5000/api/superadmin/plans/${formData._id}`, formData, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                toast.success('Plan updated successfully!');
            } else {
                await axios.post('http://localhost:5000/api/superadmin/plans', formData, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                toast.success('Plan created successfully!');
            }
            setShowModal(false);
            fetchPlans();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error saving plan');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this subscription plan?')) return;
        try {
            const token = localStorage.getItem('token');
            await axios.delete(`http://localhost:5000/api/superadmin/plans/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Plan deleted successfully!');
            fetchPlans();
        } catch (error) {
            toast.error('Failed to delete plan');
        }
    };

    const openCreateModal = () => {
        setEditMode(false);
        setFormData({
            name: '', priceMonthly: 0, priceYearly: 0, maxEmployees: 50, maxHrUsers: 3, maxDepartments: 10, storageLimitGB: 10, isPopular: false, isRecommended: false, yearlyDiscountPercent: 20,
            modules: { globalChat: false, announcement: false, asset: false, recruitment: false, compliance: false, training: false, projects: false, documents: false, expense: false, performance: false }
        });
        setShowModal(true);
    };

    const openEditModal = (plan) => {
        setEditMode(true);
        setFormData({ ...plan });
        setShowModal(true);
    };

    return (
        <div className="flex min-h-screen bg-slate-50 font-sans">
            <SuperAdminSidebar />
            <div className="flex-1 p-10" style={{ marginLeft: 256 }}>
                <ToastContainer position="top-right" autoClose={3000} />
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-3xl font-black text-slate-800 tracking-tight">Subscription Plans</h1>
                        <p className="text-slate-500 mt-1 font-medium">Manage pricing tiers and module access</p>
                    </div>
                    <button onClick={openCreateModal} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-full font-bold text-sm shadow-sm transition-all">
                        + Create New Plan
                    </button>
                </div>

                {loading ? (
                    <div className="text-center py-20 text-slate-500">Loading plans...</div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {plans.map(plan => (
                            <div key={plan._id} className={`bg-white rounded-3xl p-6 border-2 transition-all hover:shadow-xl ${plan.isPopular ? 'border-indigo-500 shadow-md relative' : 'border-slate-100 shadow-sm'}`}>
                                {plan.isPopular && <div className="absolute top-0 right-0 bg-indigo-500 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-bl-xl rounded-tr-xl">Most Popular</div>}
                                {plan.isRecommended && <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-bl-xl rounded-tr-xl">Recommended</div>}
                                
                                <h3 className="text-xl font-bold text-slate-800">{plan.name}</h3>
                                <div className="mt-4 flex items-baseline gap-2">
                                    <span className="text-4xl font-black text-slate-900">₹{plan.priceMonthly}</span>
                                    <span className="text-sm font-semibold text-slate-400">/mo</span>
                                </div>
                                <div className="mt-1 text-sm font-medium text-emerald-600">₹{plan.priceYearly}/yr (Save {plan.yearlyDiscountPercent}%)</div>
                                
                                <div className="mt-6 space-y-3 border-t border-slate-100 pt-6">
                                    <div className="flex justify-between text-sm"><span className="text-slate-500">Employees</span><span className="font-bold text-slate-700">{plan.maxEmployees}</span></div>
                                    <div className="flex justify-between text-sm"><span className="text-slate-500">HR Users</span><span className="font-bold text-slate-700">{plan.maxHrUsers}</span></div>
                                    <div className="flex justify-between text-sm"><span className="text-slate-500">Storage</span><span className="font-bold text-slate-700">{plan.storageLimitGB} GB</span></div>
                                </div>

                                <div className="mt-6 flex gap-2">
                                    <button onClick={() => openEditModal(plan)} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 rounded-xl text-sm font-bold transition-colors">Edit</button>
                                    <button onClick={() => handleDelete(plan._id)} className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 py-2 rounded-xl text-sm font-bold transition-colors">Delete</button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {showModal && (
                    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
                        <div className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden my-8">
                            <div className="bg-slate-50 p-6 border-b border-slate-100 flex justify-between items-center">
                                <h2 className="text-xl font-bold text-slate-800">{editMode ? 'Edit Plan' : 'Create New Plan'}</h2>
                                <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
                            </div>
                            <form onSubmit={handleSubmit} className="p-6 space-y-6">
                                <div className="grid grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Plan Name</label>
                                        <input type="text" name="name" value={formData.name} onChange={handleChange} required className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none" />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Monthly (₹)</label>
                                            <input type="number" name="priceMonthly" value={formData.priceMonthly} onChange={handleChange} required className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Yearly (₹)</label>
                                            <input type="number" name="priceYearly" value={formData.priceYearly} onChange={handleChange} required className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none" />
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-4 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Max Employees</label>
                                        <input type="number" name="maxEmployees" value={formData.maxEmployees} onChange={handleChange} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">HR Users</label>
                                        <input type="number" name="maxHrUsers" value={formData.maxHrUsers} onChange={handleChange} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Departments</label>
                                        <input type="number" name="maxDepartments" value={formData.maxDepartments} onChange={handleChange} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Storage (GB)</label>
                                        <input type="number" name="storageLimitGB" value={formData.storageLimitGB} onChange={handleChange} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none" />
                                    </div>
                                </div>

                                <div className="border-t border-slate-100 pt-6">
                                    <h3 className="text-sm font-bold text-slate-800 mb-4">Module Access</h3>
                                    <div className="grid grid-cols-3 gap-3">
                                        {Object.keys(formData.modules).map(mod => (
                                            <label key={mod} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors">
                                                <input type="checkbox" checked={formData.modules[mod]} onChange={() => handleModuleChange(mod)} className="w-4 h-4 text-indigo-600 rounded" />
                                                <span className="text-sm font-semibold text-slate-700 capitalize">{mod}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>

                                <div className="border-t border-slate-100 pt-6 flex justify-end gap-3">
                                    <button type="button" onClick={() => setShowModal(false)} className="px-6 py-3 text-sm font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition-colors">Cancel</button>
                                    <button type="submit" className="px-8 py-3 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-md">
                                        {editMode ? 'Save Changes' : 'Create Plan'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default PlanManagement;
