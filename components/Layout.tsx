
import React from 'react';

interface LayoutProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  children: React.ReactNode;
  onLogout: () => void;
}

const Icons = {
  Dashboard: ({ active }: { active: boolean }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="9" x="3" y="3" rx="1.5"/><rect width="7" height="5" x="14" y="3" rx="1.5"/><rect width="7" height="9" x="14" y="12" rx="1.5"/><rect width="7" height="5" x="3" y="16" rx="1.5"/></svg>
  ),
  Vehicles: ({ active }: { active: boolean }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>
  ),
  Bookings: ({ active }: { active: boolean }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
  )
};

const Layout: React.FC<LayoutProps> = ({ activeTab, setActiveTab, children, onLogout }) => {
  const navItems = [
    { id: 'dashboard', label: 'Home', icon: Icons.Dashboard },
    { id: 'vehicles', label: 'Units', icon: Icons.Vehicles },
    { id: 'bookings', label: 'Registry', icon: Icons.Bookings },
  ];

  return (
    <div className="flex flex-col min-h-screen max-w-5xl mx-auto bg-slate-50 shadow-2xl font-sans">
      <header className="bg-white/80 backdrop-blur-xl border-b border-slate-200/50 p-6 flex justify-between items-center shrink-0 sticky top-0 z-[50]">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 gradient-indigo rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg shadow-indigo-100 transition-transform active:scale-90">D</div>
          <div>
            <h1 className="font-black text-2xl tracking-tight text-slate-900 leading-none italic">DriveAdmin</h1>
            <div className="flex items-center space-x-2 mt-1.5">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Console Active</span>
            </div>
          </div>
        </div>
        <button 
          onClick={onLogout}
          className="w-11 h-11 flex items-center justify-center bg-slate-100 text-slate-500 rounded-full hover:bg-rose-50 hover:text-rose-600 transition-all active:scale-90"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        </button>
      </header>

      {/* Animation wrapper moved inside to avoid fixed positioning issues on children */}
      <main className="flex-1 p-6 pb-36 w-full opacity-0 animate-[fadeIn_0.3s_ease-out_forwards]">
        {children}
      </main>

      <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[92%] max-w-sm glass border border-white/40 flex justify-between p-2 shadow-[0_30px_60px_rgba(0,0,0,0.15)] z-[100] rounded-[3rem]">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-1 items-center justify-center py-4 px-4 rounded-[2.5rem] transition-all duration-300 ${
                isActive 
                ? 'bg-slate-900 text-white shadow-xl scale-105' 
                : 'text-slate-400 hover:bg-white/50'
              }`}
            >
              <Icon active={isActive} />
              <span className={`text-[9px] font-black uppercase tracking-widest ml-2 ${isActive ? 'block' : 'hidden'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default Layout;
