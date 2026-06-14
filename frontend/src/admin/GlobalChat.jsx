import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { io } from 'socket.io-client';

// Use the dev server origin and proxy `/socket.io` to the backend.
// This avoids hardcoding localhost and works with the Vite proxy (ws enabled).
const socket = io(window.location.origin, {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    autoConnect: true
});

const parseJwt = (token) => {
    try {
        return JSON.parse(atob(token.split('.')[1]));
    } catch (e) {
        return null;
    }
};

export default function GlobalChat() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const token = localStorage.getItem('authToken');
    const decoded = token ? parseJwt(token) : null;
    const currentUserId = decoded ? decoded.id : null;

    async function fetchMessages() {
        try {
            const res = await fetch('/api/messages/global', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setMessages(data);
            }
        } catch (err) {
            console.error('Chat error:', err);
        }
    };

    useEffect(() => {
        const handleNewMessage = (msg) => {
            setMessages(prev => {
                // Prevent duplicate messages if already in state
                if (prev.some(m => m._id === msg._id)) return prev;
                return [...prev, msg];
            });
        };
        socket.on('receiveMessage', handleNewMessage);
        return () => socket.off('receiveMessage', handleNewMessage);
    }, []);

    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages]);

    async function handleSend(e) {
        e.preventDefault();
        if (!input.trim()) return;
        setIsLoading(true);
        try {
            const res = await fetch('/api/messages/global', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ content: input })
            });
            if (res.ok) {
                const savedMsg = await res.json();
                socket.emit('sendMessage', savedMsg);
                setInput('');
            } else {
                toast.error('Failed to send message');
            }
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleToggleChat = async () => {
        const nextOpen = !isOpen;
        setIsOpen(nextOpen);

        if (nextOpen) {
            await fetchMessages();
        }
    };

    return (
        <>
            {/* Chat Toggle Button */}
            <button 
                onClick={handleToggleChat}
                className="fixed bottom-6 right-6 w-14 h-14 bg-rose-600 rounded-full flex items-center justify-center text-white text-2xl shadow-xl hover:bg-rose-700 transition-transform hover:scale-105 z-[9998]"
            >
                {isOpen ? '✖' : '💬'}
            </button>

            {/* Chat Window */}
            {isOpen && (
                <div className="fixed bottom-24 right-6 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col z-[9998] h-125">
                    <div className="bg-rose-600 text-white p-4 font-bold flex justify-between items-center">
                        <span>Global Chat</span>
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
                            <span className="text-xs text-rose-200 font-normal">Live</span>
                        </div>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
                        {messages.length === 0 ? (
                            <p className="text-center text-slate-400 text-sm mt-10">No messages yet. Start the conversation!</p>
                        ) : (
                             messages.map(msg => {
                                const msgSenderId = msg.sender?._id || msg.sender;
                                const isSelf = msgSenderId === currentUserId;
                                // Resolve display name: admin has .name, employee has .name
                                const senderName = msg.sender?.name || msg.sender?.companyName || 'Unknown';
                                // Role badge label
                                const roleBadge = isSelf ? 'You' :
                                    msg.senderModel === 'Admin' ? '👑 Admin' :
                                    msg.senderModel === 'Employee' ? '👤' : '';
                                return (
                                    <div key={msg._id} className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                                        <span className="text-[10px] font-bold text-slate-400 ml-1 mb-1 flex items-center gap-1">
                                            {senderName}
                                            {roleBadge && (
                                                <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-black ${
                                                    msg.senderModel === 'Admin' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'
                                                }`}>{roleBadge}</span>
                                            )}
                                        </span>
                                        <div className={`px-4 py-2 rounded-2xl max-w-[85%] text-sm ${isSelf ? 'bg-rose-600 text-white rounded-tr-sm' : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-sm'}`}>
                                            {msg.content}
                                        </div>
                                    </div>
                                )
                            })
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-100 flex gap-2">
                        <input 
                            type="text" 
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Type a message..."
                            className="flex-1 rounded-xl bg-slate-100 px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-rose-200"
                        />
                        <button type="submit" disabled={isLoading} className="bg-rose-600 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-rose-700">
                            Send
                        </button>
                    </form>
                </div>
            )}
        </>
    );
}
