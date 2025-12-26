
import React, { useState, useEffect, useMemo } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Vehicle, Booking, VehicleStatus, BookingStatus } from '../types';

interface DashboardProps {
  vehicles: Vehicle[];
  bookings: Booking[];
  onNavigate: (tab: string) => void;
}

const Icons = {
  Plus: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>,
  Calendar: () => <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  Check: () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>,
  Brain: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .52 8.105 4 4 0 0 0 7.994-.007 4 4 0 0 0 .504-8.104 4 4 0 0 0-2.526-5.764A3 3 0 0 0 12 5Z"/><path d="M9 13a4.5 4.5 0 0 0 3-4"/><path d="M15 13a4.5 4.5 0 0 1-3-4"/></svg>,
  X: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>,
  Phone: () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>,
  Car: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>,
  ChevronRight: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
};

const Dashboard: React.FC<DashboardProps> = ({ vehicles, bookings, onNavigate }) => {
  const [insight, setInsight] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'pickups' | 'returns' | null>(null);

  const stats = useMemo(() => {
    const bookedCount = vehicles.filter(v => v.status === VehicleStatus.BOOKED).length;
    const maintenanceCount = vehicles.filter(v => v.status === VehicleStatus.MAINTENANCE).length;
    const availableCount = vehicles.length - bookedCount - maintenanceCount;
    return { available: availableCount, booked: bookedCount, maintenance: maintenanceCount };
  }, [vehicles]);

  const todayStr = new Date().toLocaleDateString('en-CA');
  const activeBookings = bookings.filter(b => b.status === BookingStatus.ACTIVE);
  const pickupsTodayList = activeBookings.filter(b => new Date(b.start_datetime).toLocaleDateString('en-CA') === todayStr);
  const returnsTodayList = activeBookings.filter(b => new Date(b.end_datetime).toLocaleDateString('en-CA') === todayStr);

  const generateFleetInsight = async () => {
    if (isAnalyzing || !process.env.API_KEY || vehicles.length === 0) return;
    setIsAnalyzing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Fleet: ${stats.available} Available, ${stats.booked} Active. Suggest 1 professional management tip (max 12 words).`,
        config: { systemInstruction: "Expert fleet consultant." }
      });
      
      const resultText = response.text;
      if (typeof resultText === 'string') {
        setInsight(resultText.trim() || "Operations stable.");
      } else {
        setInsight("Dashboard synchronized.");
      }
    } catch (err) {
      setInsight("Ready for operations.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    generateFleetInsight();
  }, [vehicles.length]);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* AI Panel */}
      <div className="gradient-indigo rounded-[2.5rem] sm:rounded-[3rem] p-8 sm:p-10 text-white shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform"><Icons.Brain /></div>
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-9 h-9 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-md"><Icons.Brain /></div>
          <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.3em] opacity-80">Intelligence Console</span>
        </div>
        <div className="min-h-[3rem] flex items-center">
          {isAnalyzing ? <div className="animate-pulse flex space-x-2"><div className="w-1.5 h-1.5 bg-white rounded-full"></div><div className="w-1.5 h-1.5 bg-white rounded-full"></div></div> : <p className="text-lg sm:text-xl font-black italic tracking-tight leading-tight">{insight || "Syncing data..."}</p>}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white rounded-[2.5rem] sm:rounded-[3rem] p-8 shadow-sm border border-slate-100 relative overflow-hidden group hover:shadow-xl transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center transition-transform group-hover:rotate-6"><Icons.Check /></div>
            <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Available</span>
          </div>
          <div className="text-5xl sm:text-6xl font-black text-slate-900 tracking-tighter">{stats.available}</div>
          <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest mt-2">In Yard</p>
        </div>
        <div className="bg-white rounded-[2.5rem] sm:rounded-[3rem] p-8 shadow-sm border border-slate-100 relative overflow-hidden group hover:shadow-xl transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center transition-transform group-hover:rotate-6"><Icons.Car /></div>
            <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Active</span>
          </div>
          <div className="text-5xl sm:text-6xl font-black text-slate-900 tracking-tighter">{stats.booked}</div>
          <p className="text-[9px] font-black text-rose-500 uppercase tracking-widest mt-2">On Trip</p>
        </div>
      </div>

      {/* Daily Operations Panel */}
      <div className="bg-white rounded-[2.5rem] sm:rounded-[3.5rem] p-6 sm:p-8 border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-6 sm:mb-8 px-2">
          <h3 className="text-[10px] sm:text-sm font-black text-slate-400 uppercase tracking-[0.3em]">Ops Pipeline</h3>
          <div className="bg-slate-50 px-3 py-1.5 rounded-xl text-[8px] sm:text-[9px] font-black text-slate-400 uppercase">{todayStr}</div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <button 
            onClick={() => pickupsTodayList.length > 0 && setActiveCategory('pickups')}
            className={`p-6 sm:p-8 rounded-[2rem] sm:rounded-[2.5rem] bg-slate-900 text-white shadow-2xl transition-all active:scale-95 text-left group ${pickupsTodayList.length === 0 ? 'opacity-40 grayscale pointer-events-none' : 'hover:bg-slate-800'}`}
          >
            <div className="text-[9px] font-black uppercase tracking-[0.2em] opacity-50 mb-3 sm:mb-4">Pickups Today</div>
            <div className="flex items-end justify-between">
              <span className="text-4xl sm:text-5xl font-black">{pickupsTodayList.length}</span>
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-white/10 flex items-center justify-center group-hover:translate-x-1 transition-transform"><Icons.ChevronRight /></div>
            </div>
          </button>
          <button 
            onClick={() => returnsTodayList.length > 0 && setActiveCategory('returns')}
            className={`p-6 sm:p-8 rounded-[2rem] sm:rounded-[2.5rem] bg-white border border-slate-100 shadow-xl transition-all active:scale-95 text-left group ${returnsTodayList.length === 0 ? 'opacity-40 grayscale pointer-events-none' : 'hover:border-indigo-200'}`}
          >
            <div className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 mb-3 sm:mb-4">Returns Today</div>
            <div className="flex items-end justify-between">
              <span className="text-4xl sm:text-5xl font-black text-slate-900">{returnsTodayList.length}</span>
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-slate-100 flex items-center justify-center group-hover:translate-x-1 transition-transform"><Icons.ChevronRight /></div>
            </div>
          </button>
        </div>
      </div>

      {activeCategory && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl flex items-center justify-center z-[9999] p-4">
          <div className="bg-white w-full max-w-lg rounded-[2.5rem] sm:rounded-[3.5rem] overflow-hidden shadow-2xl animate-modal max-h-[85dvh] flex flex-col border border-slate-100">
            <div className="p-8 sm:p-10 border-b border-slate-100 flex justify-between items-center bg-white shrink-0">
              <div>
                <h3 className="font-black text-2xl sm:text-3xl tracking-tighter text-slate-900 italic leading-none">
                  {activeCategory === 'pickups' ? 'Today\'s Starts' : 'Today\'s Ends'}
                </h3>
                <p className="text-[9px] font-black text-indigo-500 uppercase tracking-widest mt-1.5">Console View</p>
              </div>
              <button onClick={() => setActiveCategory(null)} className="w-12 h-12 flex items-center justify-center bg-slate-100 text-slate-400 rounded-2xl hover:bg-slate-200 transition-colors"><Icons.X /></button>
            </div>
            <div className="p-6 sm:p-10 overflow-y-auto space-y-4 sm:space-y-6 flex-1 no-scrollbar">
              {(activeCategory === 'pickups' ? pickupsTodayList : returnsTodayList).map(b => (
                <div key={b.id} className="bg-slate-50/80 p-6 sm:p-8 rounded-[2rem] border border-white shadow-sm">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className="font-black text-xl sm:text-2xl text-slate-900 tracking-tighter mb-1.5">{b.customer_name}</h4>
                      <div className="flex items-center text-indigo-600 font-bold text-xs sm:text-sm"><Icons.Phone /><span className="ml-2">{b.phone}</span></div>
                    </div>
                    <div className="bg-slate-900 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-md">
                      {vehicles.find(v => v.id === b.vehicle_id)?.vehicle_no || 'UNIT'}
                    </div>
                  </div>
                  <button 
                    onClick={() => { setActiveCategory(null); onNavigate('bookings'); }}
                    className="w-full bg-white border border-slate-200 py-3.5 rounded-2xl text-[9px] font-black uppercase tracking-widest transition-all active:scale-95 shadow-sm mt-2"
                  >
                    Open Registry
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
