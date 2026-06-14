import { useState, useEffect } from 'react';
import EmployeeSidebar from '../components/EmployeeSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// ─── Priority badge config ────────────────────────────────────────────────────
const PRIORITY_CONFIG = {
  Urgent:    { bg: 'bg-orange-50',    text: 'text-orange-600',    border: 'border-orange-200',    dot: 'bg-orange-500'    },
  Important: { bg: 'bg-neutral-950',  text: 'text-white',         border: 'border-black',         dot: 'bg-orange-500'  },
  General:   { bg: 'bg-neutral-50',   text: 'text-neutral-600',   border: 'border-neutral-200',   dot: 'bg-black'   },
};

// ─── Event type config ────────────────────────────────────────────────────────
const EVENT_TYPE_CONFIG = {
  'Team Outing':   { emoji: '🏖️', bg: 'bg-neutral-50',    text: 'text-neutral-700',    border: 'border-neutral-200'    },
  'Celebration':   { emoji: '🎉', bg: 'bg-orange-50',     text: 'text-orange-600',     border: 'border-orange-200'  },
  'Meeting':       { emoji: '📋', bg: 'bg-neutral-950',   text: 'text-white',          border: 'border-black'    },
  'Holiday':       { emoji: '🌴', bg: 'bg-neutral-50',    text: 'text-neutral-600',    border: 'border-neutral-200' },
};

// ─── Avatar gradient colours by index ────────────────────────────────────────
const AVATAR_COLORS = [
  'from-orange-500 to-orange-600',
  'from-neutral-800 to-black',
  'from-neutral-400 to-neutral-500',
  'from-orange-400 to-orange-500',
  'from-black to-neutral-900',
];

function PriorityBadge({ priority }) {
  const cfg = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.General;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {priority}
    </span>
  );
}

function EmptyState({ icon, message }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <span className="text-5xl mb-3 opacity-40">{icon}</span>
      <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">{message}</p>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-3xl border border-neutral-100 p-6 animate-pulse space-y-3">
      <div className="flex justify-between">
        <div className="h-4 w-2/5 bg-neutral-100 rounded-lg" />
        <div className="h-5 w-20 bg-neutral-100 rounded-full" />
      </div>
      <div className="h-3 w-full bg-neutral-100 rounded" />
      <div className="h-3 w-3/4 bg-neutral-100 rounded" />
      <div className="h-3 w-1/3 bg-neutral-100 rounded" />
    </div>
  );
}

// ─── TAB 1: Company Announcements ────────────────────────────────────────────
function AnnouncementsTab() {
  const [announcements, setAnnouncements] = useState([]);
  const [birthdays, setBirthdays] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    Promise.all([
      fetch('/api/announcements', { headers }),
      fetch('/api/dashboard/events', { headers }),
    ])
      .then(async ([annRes, bdRes]) => {
        if (annRes.ok) {
          const d = await annRes.json();
          setAnnouncements(Array.isArray(d) ? d : d.announcements || []);
        } else {
          toast.error('❌ Failed to load announcements.');
        }
        if (bdRes.ok) {
          const d = await bdRes.json();
          setBirthdays(d.birthdaysAndAnniversaries || []);
        }
      })
      .catch(() => toast.error('❌ Network error loading announcements.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      {/* Announcements */}
      <section>
        <div className="flex items-center gap-3 mb-5">
          <span className="text-xl">📢</span>
          <h2 className="text-[11px] font-black text-black uppercase tracking-widest">Company Announcements</h2>
          {!loading && (
            <span className="ml-auto text-[10px] font-black text-orange-500 bg-orange-50 border border-orange-100 px-3 py-1 rounded-full">
              {announcements.length} posts
            </span>
          )}
        </div>

        {loading ? (
          <div className="space-y-4">{[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}</div>
        ) : announcements.length === 0 ? (
          <EmptyState icon="📥" message="No announcements posted yet." />
        ) : (
          <div className="space-y-4">
            {announcements.map((ann) => {
              return (
                <div
                  key={ann._id || ann.id}
                  className={`bg-white rounded-3xl border p-6 shadow-sm hover:shadow-md hover:scale-[1.005] transition-all duration-300 ${
                    ann.priority === 'Urgent' ? 'border-orange-200 bg-orange-50/20' : 'border-neutral-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                    <h3 className="text-sm font-black text-black leading-tight tracking-tight">{ann.title}</h3>
                    <PriorityBadge priority={ann.priority || 'General'} />
                  </div>
                  <p className="text-xs text-neutral-600 font-bold leading-relaxed mb-4">
                    {ann.content || ann.body}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[9px] font-black text-gray-400 uppercase tracking-widest border-t border-neutral-100 pt-3">
                    <span>👤 {ann.postedBy || ann.author || 'HR Team'}</span>
                    <span>
                      📅 {ann.createdAt ? new Date(ann.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Birthday / Anniversary */}
      <section>
        <div className="flex items-center gap-3 mb-5">
          <span className="text-xl">🎂</span>
          <h2 className="text-[11px] font-black text-black uppercase tracking-widest">Birthdays & Anniversaries This Week</h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : birthdays.length === 0 ? (
          <EmptyState icon="🎈" message="No birthdays or anniversaries this week." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {birthdays.map((emp, idx) => {
              const initials = (emp.name || '?').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
              const gradient = AVATAR_COLORS[idx % AVATAR_COLORS.length];
              return (
                <div
                  key={emp._id || emp.id || idx}
                  className="bg-white rounded-3xl border border-neutral-200 p-5 flex items-center gap-4 shadow-sm hover:shadow-md hover:scale-[1.015] transition-all duration-300"
                >
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-black text-sm shadow-md flex-shrink-0`}>
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-black text-black truncate tracking-tight">{emp.name}</p>
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest truncate">{emp.department || emp.role}</p>
                    <span className={`inline-flex items-center gap-1 mt-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border ${
                      emp.type === 'anniversary'
                        ? 'bg-neutral-950 text-white border-black'
                        : 'bg-orange-500 text-white border-orange-500'
                    }`}>
                      {emp.type === 'anniversary' ? '🎉 Anniversary' : '🎂 Birthday'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

// ─── TAB 2: Events & Calendar ─────────────────────────────────────────────────
function EventsTab() {
  const [events, setEvents] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    Promise.all([
      fetch('/api/events', { headers }),
      fetch('/api/attendance/holidays', { headers }),
    ])
      .then(async ([evRes, holRes]) => {
        if (evRes.ok) {
          const d = await evRes.json();
          setEvents(Array.isArray(d) ? d : d.events || []);
        } else {
          toast.error('❌ Failed to load events.');
        }
        if (holRes.ok) {
          const d = await holRes.json();
          setHolidays(Array.isArray(d) ? d : d.holidays || []);
        }
      })
      .catch(() => toast.error('❌ Network error loading events.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      {/* Upcoming Events */}
      <section>
        <div className="flex items-center gap-3 mb-5">
          <span className="text-xl">📅</span>
          <h2 className="text-[11px] font-black text-black uppercase tracking-widest">Upcoming Events</h2>
          {!loading && (
            <span className="ml-auto text-[10px] font-black text-white bg-black border border-black px-3 py-1 rounded-full">
              {events.length} events
            </span>
          )}
        </div>

        {loading ? (
          <div className="space-y-4">{[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}</div>
        ) : events.length === 0 ? (
          <EmptyState icon="📥" message="No upcoming events scheduled." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {events.map((ev) => {
              const typeCfg = EVENT_TYPE_CONFIG[ev.type] || { emoji: '📌', bg: 'bg-neutral-50', text: 'text-neutral-700', border: 'border-neutral-200' };
              return (
                <div
                  key={ev._id || ev.id}
                  className="bg-white rounded-3xl border border-neutral-200 p-6 shadow-sm hover:shadow-md hover:scale-[1.015] transition-all duration-300 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{typeCfg.emoji}</span>
                      <h3 className="text-sm font-black text-black leading-tight tracking-tight">{ev.title}</h3>
                    </div>
                    <span className={`shrink-0 inline-flex items-center px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-widest border ${typeCfg.bg} ${typeCfg.text} ${typeCfg.border}`}>
                      {ev.type}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[9px] font-black text-gray-400 uppercase tracking-widest">
                    <span>📅 {ev.date ? new Date(ev.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'TBD'}</span>
                    {ev.time && <span>⏰ {ev.time}</span>}
                    {ev.location && <span className="col-span-2">📍 {ev.location}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Upcoming Holidays */}
      <section>
        <div className="flex items-center gap-3 mb-5">
          <span className="text-xl">🌴</span>
          <h2 className="text-[11px] font-black text-black uppercase tracking-widest">Upcoming Holidays</h2>
        </div>

        {loading ? (
          <div className="space-y-3">{[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}</div>
        ) : holidays.length === 0 ? (
          <EmptyState icon="📅" message="No holidays listed." />
        ) : (
          <div className="bg-white rounded-3xl border border-neutral-200 shadow-sm overflow-hidden p-1">
            <table className="w-full text-left text-[10px] uppercase tracking-wider">
              <thead>
                <tr className="border-b border-neutral-100 bg-neutral-50 text-gray-400 font-black tracking-widest">
                  <th className="px-6 py-4 rounded-tl-2xl">Holiday</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4 rounded-tr-2xl">Day</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {holidays.map((hol, idx) => {
                  const d = hol.date ? new Date(hol.date) : null;
                  return (
                    <tr key={hol._id || idx} className="hover:bg-neutral-50/40 transition-colors">
                      <td className="px-6 py-4 font-black text-black normal-case text-xs">{hol.name || hol.title}</td>
                      <td className="px-6 py-4 font-black text-neutral-600 font-mono">
                        {d ? d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                      </td>
                      <td className="px-6 py-4 font-black text-gray-400">
                        {d ? d.toLocaleDateString('en-IN', { weekday: 'long' }) : ''}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

// ─── TAB 3: Team Directory ────────────────────────────────────────────────────
function DirectoryTab() {
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    fetch('/api/employees/directory', {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load employee directory.');
        const d = await res.json();
        setEmployees(Array.isArray(d) ? d : d.employees || []);
      })
      .catch((err) => toast.error(`❌ ${err.message}`))
      .finally(() => setLoading(false));
  }, []);

  const filtered = employees.filter((emp) => {
    const q = search.toLowerCase();
    return (
      (emp.name || '').toLowerCase().includes(q) ||
      (emp.role || emp.position || '').toLowerCase().includes(q) ||
      (emp.department || '').toLowerCase().includes(q) ||
      (emp.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="relative">
        <span className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
        <input
          type="text"
          placeholder="Search by name, role, department or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-12 pr-10 py-4 text-xs font-black rounded-2xl border border-neutral-200 bg-neutral-50 text-black placeholder-gray-400 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all shadow-sm"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black text-lg font-black transition-colors"
          >
            ×
          </button>
        )}
      </div>

      {/* Result count */}
      {!loading && (
        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest pl-1">
          {filtered.length} teammate{filtered.length !== 1 ? 's' : ''} {search ? 'found' : 'in directory'}
        </p>
      )}

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon="🔍" message={search ? 'No teammates match your search.' : 'Directory is empty.'} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((emp, idx) => {
            const initials = (emp.name || '?').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
            const gradient = AVATAR_COLORS[idx % AVATAR_COLORS.length];
            return (
              <div
                key={emp._id || emp.id || idx}
                className="bg-white rounded-3xl border border-neutral-200 p-6 shadow-sm hover:shadow-md hover:scale-[1.015] transition-all duration-300 flex items-center gap-4 group"
              >
                {emp.profilePhoto ? (
                  <img
                    src={emp.profilePhoto}
                    alt={emp.name}
                    className="w-14 h-14 rounded-2xl object-cover flex-shrink-0 shadow-md group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-black text-base shadow-md flex-shrink-0 group-hover:scale-105 transition-transform`}>
                    {initials}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-black truncate tracking-tight">{emp.name}</p>
                  <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest truncate mt-0.5">{emp.role || emp.position}</p>
                  <p className="text-[9px] font-black text-orange-500 uppercase tracking-widest truncate mt-0.5">{emp.department}</p>
                  {emp.email && (
                    <a
                      href={`mailto:${emp.email}`}
                      className="block text-[9px] font-bold text-gray-400 hover:text-orange-500 truncate mt-1 transition-colors normal-case tracking-wider"
                    >
                      {emp.email}
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── TAB 4: Internal Chat Room ────────────────────────────────────────────────
function ChatTab() {
  const [activeChannel, setActiveChannel] = useState('HR Helpdesk');
  const [messages, setMessages] = useState({
    'HR Helpdesk': [
      { sender: 'HR Helpdesk', text: "Hello! Welcome to the HR Helpdesk. How can we assist you with leaves or payroll today?", time: "09:00 AM", isSystem: false }
    ],
    'IT Support': [
      { sender: 'IT Support', text: "IT Support terminal online. Please log asset damages or new requests in the Assets portal.", time: "09:05 AM", isSystem: false }
    ],
    'Workspace Admin': [
      { sender: 'Workspace Admin', text: "Admin console active. Verify your identity profiles and bank details to prevent payroll blocks.", time: "09:10 AM", isSystem: false }
    ],
    'General Channel': [
      { sender: 'System', text: "Welcome to the general channel! Keep communications professional.", time: "09:00 AM", isSystem: true }
    ]
  });
  const [inputText, setInputText] = useState('');
  const [typing, setTyping] = useState(false);

  const channels = [
    { name: 'HR Helpdesk', icon: '💁‍♀️', status: 'Online', desc: 'Queries regarding leaves, salary & profile' },
    { name: 'IT Support', icon: '💻', status: 'Online', desc: 'Hardware issues & asset allocation requests' },
    { name: 'Workspace Admin', icon: '🛡️', status: 'Online', desc: 'General account issues & verifications' },
    { name: 'General Channel', icon: '💬', status: 'Public', desc: 'Company-wide team discussions' }
  ];

  const handleSend = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg = { sender: 'You', text: inputText.trim(), time: timeString, isSystem: false };

    setMessages(prev => ({
      ...prev,
      [activeChannel]: [...prev[activeChannel], userMsg]
    }));

    const sentText = inputText;
    setInputText('');
    setTyping(true);

    setTimeout(() => {
      setTyping(false);
      let replyText = "Understood. We have logged your query and will update you shortly.";
      
      if (activeChannel === 'HR Helpdesk') {
        if (sentText.toLowerCase().includes('leave') || sentText.toLowerCase().includes('holiday')) {
          replyText = "Leave approval cycles are processed within 24 hours. You can track balances in the Leaves tab.";
        } else if (sentText.toLowerCase().includes('salary') || sentText.toLowerCase().includes('pay') || sentText.toLowerCase().includes('pf')) {
          replyText = "Salary credits happen on the 1st of each month. Download your monthly payslips in the Payroll section.";
        } else {
          replyText = "Thanks for contacting HR. We are reviewing your workspace profile and details.";
        }
      } else if (activeChannel === 'IT Support') {
        replyText = "Understood. If your issue is urgent, please file a request in the Assets portal or tag your damage report.";
      } else if (activeChannel === 'Workspace Admin') {
        replyText = "Security rules require active multi-factor verification. Make sure your phone verification is complete.";
      } else if (activeChannel === 'General Channel') {
        replyText = "Hi! Thanks for checking in. Let's make this project high-quality and dynamic!";
      }

      const replyMsg = { sender: activeChannel, text: replyText, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), isSystem: false };
      
      setMessages(prev => ({
        ...prev,
        [activeChannel]: [...prev[activeChannel], replyMsg]
      }));
    }, 1500);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 bg-white border border-neutral-200 rounded-3xl overflow-hidden min-h-[500px] shadow-sm">
      {/* Channels Sidebar */}
      <div className="md:col-span-1 border-r border-neutral-200 bg-neutral-50/50 p-4 space-y-4">
        <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-2">Recipients / Rooms</h3>
        <div className="space-y-1">
          {channels.map(ch => (
            <button
              key={ch.name}
              type="button"
              onClick={() => setActiveChannel(ch.name)}
              className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center gap-3 ${
                activeChannel === ch.name
                  ? 'bg-neutral-950 text-white border-black shadow-md'
                  : 'bg-white text-neutral-800 border-neutral-200/60 hover:border-black'
              }`}
            >
              <span className="text-xl">{ch.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-black truncate">{ch.name}</span>
                  <span className={`w-1.5 h-1.5 rounded-full ${ch.status === 'Online' ? 'bg-orange-500' : 'bg-neutral-300'}`} />
                </div>
                <p className={`text-[8px] font-bold truncate mt-0.5 ${activeChannel === ch.name ? 'text-neutral-400' : 'text-gray-400'}`}>{ch.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="md:col-span-3 flex flex-col justify-between h-[550px] bg-white">
        {/* Chat Header */}
        <div className="p-4 border-b border-neutral-200/80 bg-neutral-50/20 flex justify-between items-center">
          <div>
            <h4 className="text-xs font-black text-black uppercase tracking-wider">{activeChannel}</h4>
            <span className="text-[8px] font-black text-orange-500 uppercase tracking-widest">Active Chat session</span>
          </div>
          {typing && (
            <span className="text-[8px] font-black uppercase text-neutral-400 tracking-widest animate-pulse">Typing reply...</span>
          )}
        </div>

        {/* Messages Body */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4 scrollbar-thin scrollbar-thumb-black bg-neutral-50/30">
          {messages[activeChannel].map((msg, i) => {
            if (msg.isSystem) {
              return (
                <div key={i} className="text-center">
                  <span className="inline-block px-3 py-1 rounded bg-neutral-200 border border-neutral-300 text-[8px] font-black uppercase tracking-widest text-neutral-500 shadow-sm">
                    {msg.text}
                  </span>
                </div>
              );
            }

            const isMe = msg.sender === 'You';
            return (
              <div key={i} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-fadeIn`}>
                <div className={`max-w-[70%] p-4 rounded-2xl border shadow-sm ${
                  isMe
                    ? 'bg-gradient-to-br from-neutral-900 to-black text-white border-black rounded-tr-none'
                    : 'bg-white text-neutral-800 border-neutral-200 rounded-tl-none'
                }`}>
                  <div className="flex justify-between items-center gap-4 mb-1 text-[8px] font-black uppercase tracking-widest">
                    <span className={isMe ? 'text-orange-500' : 'text-neutral-500'}>{msg.sender}</span>
                    <span className="text-[7px] text-neutral-400 font-mono font-bold">{msg.time}</span>
                  </div>
                  <p className="text-xs font-bold leading-relaxed">{msg.text}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Message Input Footer */}
        <form onSubmit={handleSend} className="p-4 border-t border-neutral-200/80 bg-white flex gap-3">
          <input
            type="text"
            placeholder="Type your message here..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="flex-1 px-4 py-3.5 text-xs font-bold rounded-2xl border border-neutral-200 bg-neutral-50 text-black placeholder-gray-400 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all shadow-sm"
          />
          <button
            type="submit"
            className="px-6 py-3.5 bg-neutral-950 hover:bg-neutral-900 border border-black text-white text-[9px] font-black uppercase tracking-widest rounded-2xl transition-all active:scale-95 shadow-md flex items-center justify-center gap-1"
          >
            Send ➔
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
const TABS = [
  { id: 'announcements', label: 'Announcements', icon: '📢' },
  { id: 'events',        label: 'Events & Calendar', icon: '📅' },
  { id: 'directory',     label: 'Team Directory',    icon: '👥' },
  { id: 'chat',          label: 'Internal Chat Room',icon: '💬' },
];

export default function AnnouncementsPage() {
  const [activeTab, setActiveTab] = useState('announcements');

  return (
    <div className="min-h-screen flex bg-white font-sans text-gray-900 selection:bg-orange-500 selection:text-white">
      <ToastContainer position="top-right" autoClose={4000} theme="light" />

      {/* Sidebar */}
      <EmployeeSidebar activeModule="announcements" />

      {/* Main */}
      <main className="flex-1 md:ml-64 p-5 md:p-8 overflow-y-auto bg-white scrollbar-thin scrollbar-thumb-black">

        {/* Page Header */}
        <div className="border-b border-neutral-100 pb-6 mb-8">
          <h1 className="text-3xl font-black text-black tracking-tight uppercase">Communications Hub</h1>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mt-1">Stay updated with announcements, events, and your team directory.</p>
        </div>

        {/* Tab Pills */}
        <div className="flex gap-3 mb-8 flex-wrap">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all duration-300 transform active:scale-95 border shadow-sm ${
                activeTab === tab.id
                  ? 'bg-black text-white border-black shadow-black/10'
                  : 'bg-white text-gray-400 border-neutral-200 hover:border-black hover:text-black'
              }`}
            >
              <span className="text-sm">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'announcements' && <AnnouncementsTab />}
        {activeTab === 'events'        && <EventsTab />}
        {activeTab === 'directory'     && <DirectoryTab />}
        {activeTab === 'chat'          && <ChatTab />}

      </main>
    </div>
  );
}