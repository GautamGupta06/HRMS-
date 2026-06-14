import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

export default function NotificationBell() {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    // Fetch Notifications when the component mounts and every 10 seconds for real-time updates
    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 10000);

        // Close the dropdown if the user clicks outside of it
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            clearInterval(interval);
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const fetchNotifications = async () => {
        try {
            const token = localStorage.getItem('authToken');
            if (!token) return;

            const res = await fetch('/api/notifications', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (res.ok) {
                const data = await res.json();
                setNotifications(data);
            }
        } catch (err) {
            console.error("Failed to fetch notifications", err);
        }
    };

    const handleToggle = async () => {
        const nextState = !isOpen;
        setIsOpen(nextState);

        if (nextState) {
            // Optimistically clear the unread badges/status in local state
            setNotifications(prev => prev.map(n => ({ ...n, isSeen: true })));
            
            // Mark all as read in the backend database
            try {
                const token = localStorage.getItem('authToken');
                await fetch('/api/notifications/seen-all', {
                    method: 'PUT',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
            } catch (err) {
                console.error("Failed to mark all as read", err);
            }
        }
    };

    const markAsRead = async (id) => {
        setNotifications(prev => prev.map(n => n._id === id ? { ...n, isSeen: true } : n));
        try {
            const token = localStorage.getItem('authToken');
            await fetch(`/api/notifications/${id}/seen`, { 
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}` }
            });
        } catch (err) {
            console.error("Failed to mark read", err);
        }
    };

    const handleNotificationClick = (notif) => {
        markAsRead(notif._id);
        setIsOpen(false);
        if (notif.link) {
            navigate(notif.link);
        }
    };

    const unreadCount = notifications.filter(n => !n.isSeen).length;

    // Determine priority background colors
    const getPriorityStyle = (priority) => {
        if (priority === 'Emergency') return 'border-red-100 bg-red-50 text-red-800';
        if (priority === 'Urgent') return 'border-orange-100 bg-orange-50 text-orange-800';
        return 'border-slate-100 bg-slate-50 text-slate-800';
    };

    return (
        <div className="relative inline-block text-left" ref={dropdownRef}>
            {/* Style for the vibration animation */}
            <style>{`
                @keyframes vibrate {
                    0% { transform: rotate(0deg); }
                    10% { transform: rotate(15deg); }
                    20% { transform: rotate(-15deg); }
                    30% { transform: rotate(10deg); }
                    40% { transform: rotate(-10deg); }
                    50% { transform: rotate(5deg); }
                    60% { transform: rotate(-5deg); }
                    70% { transform: rotate(0deg); }
                    100% { transform: rotate(0deg); }
                }
                .animate-vibrate {
                    animation: vibrate 0.6s cubic-bezier(.36,.07,.19,.97) infinite;
                }
            `}</style>

            {/* The Bell Icon Button */}
            <button 
                onClick={handleToggle}
                className={`relative inline-flex h-12 w-12 items-center justify-center rounded-xl bg-white border shadow-sm transition-all focus:outline-none active:scale-95 shrink-0 ${isOpen ? 'border-black text-black' : 'border-neutral-200 text-black hover:border-black'}`}
                title="Notifications"
                aria-label="Notifications"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className={`w-6 h-6 transition-colors duration-300 ${unreadCount > 0 ? 'animate-vibrate text-black' : 'text-black'}`}
                    aria-hidden="true"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                </svg>

                {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-[9px] font-black text-white shadow-sm animate-bounce border-2 border-white">
                        {unreadCount}
                    </span>
                )}
            </button>

            {/* The Dropdown Panel */}
            {isOpen && (
                <div className="absolute right-0 top-full mt-3 w-80 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xl shadow-neutral-900/10 z-50 animate-in fade-in slide-in-from-top-2">
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-neutral-100">
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-orange-500">Notifications</p>
                            <p className="mt-1 text-xs font-semibold text-neutral-500">Recent system and staff alerts.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                            aria-label="Close notifications"
                        >
                            <span role="img" aria-hidden="true">✖️</span>
                        </button>
                    </div>

                    <div className="mt-3 space-y-2 max-h-75 overflow-y-auto pr-1">
                        {notifications.length === 0 ? (
                            <div className="py-6 text-center text-xs font-semibold text-slate-400">
                                No new notifications
                            </div>
                        ) : (
                            notifications.map(notif => (
                                <div 
                                    key={notif._id} 
                                    onClick={() => handleNotificationClick(notif)}
                                    className={`rounded-xl border p-3 hover:bg-slate-100/50 transition-colors cursor-pointer ${notif.isSeen ? 'border-slate-100 bg-slate-50 text-slate-500' : 'border-orange-100 bg-orange-50 text-orange-950 font-bold'}`}
                                >
                                    <div className="flex justify-between items-start mb-1">
                                        <h4 className="font-bold text-sm flex items-center gap-1.5">
                                            {notif.title}
                                        </h4>
                                        <span className="text-[9px] font-bold text-slate-400 whitespace-nowrap ml-2">
                                            {new Date(notif.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                        {notif.message}
                                    </p>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}