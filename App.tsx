
import React, { useState, useEffect, useCallback } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import VehicleManager from './components/VehicleManager';
import BookingManager from './components/BookingManager';
import { db } from './services/db';
import { supabase, isConfigured } from './services/supabase';
import { AppState, Vehicle, Booking } from './types';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    vehicles: [],
    bookings: [],
    isAdmin: false
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Memoized fetch to prevent unnecessary recreation
  const fetchData = useCallback(async () => {
    try {
      const [vehicles, bookings] = await Promise.all([
        db.getVehicles(),
        db.getBookings()
      ]);
      setState(prev => ({ ...prev, vehicles, bookings }));
    } catch (error: any) {
      console.error('Data fetch error:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isConfigured) {
      setIsLoading(false);
      return;
    }

    let vehicleSub: any;
    let bookingSub: any;

    if (supabase) {
      // Check initial session
      supabase.auth.getSession().then(({ data: { session } }) => {
        const isAdmin = !!session;
        setState(prev => ({ ...prev, isAdmin }));
        if (session) {
          fetchData();
          // Initialize Real-time Subscriptions
          vehicleSub = db.subscribeToChanges('vehicles', fetchData);
          bookingSub = db.subscribeToChanges('bookings', fetchData);
        } else {
          setIsLoading(false);
        }
      });

      // Listen for auth changes
      const { data: { subscription: authListener } } = supabase.auth.onAuthStateChange((_event, session) => {
        const isAdmin = !!session;
        setState(prev => ({ ...prev, isAdmin }));
        
        if (session) {
          fetchData();
          // Ensure subscriptions are active upon login
          if (!vehicleSub) vehicleSub = db.subscribeToChanges('vehicles', fetchData);
          if (!bookingSub) bookingSub = db.subscribeToChanges('bookings', fetchData);
        } else {
          // Cleanup subscriptions on logout
          if (vehicleSub) vehicleSub.unsubscribe();
          if (bookingSub) bookingSub.unsubscribe();
          setIsLoading(false);
        }
      });

      return () => {
        authListener.unsubscribe();
        if (vehicleSub) vehicleSub.unsubscribe();
        if (bookingSub) bookingSub.unsubscribe();
      };
    }
  }, [fetchData]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfigured || !supabase) return;
    
    setLoginError(null);
    setIsActionLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginForm.email,
        password: loginForm.password,
      });
      if (error) throw error;
      // Success is handled by authListener
    } catch (err: any) {
      setLoginError(err.message === 'Invalid login credentials' 
        ? "Access Denied: Invalid credentials." 
        : err.message || "Secure gateway rejected request.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    setState(prev => ({ ...prev, isAdmin: false, vehicles: [], bookings: [] }));
    setActiveTab('dashboard');
  };

  const handleAddBooking = async (b: Omit<Booking, 'id' | 'created_at'>) => {
    try {
      await db.addBooking(b);
      // Data will refresh via Real-time subscription, but we fetch manually for safety
      await fetchData(); 
    } catch (err: any) {
      const msg = err.message || 'Error creating booking';
      if (msg.toLowerCase().includes('overlap') || msg.toLowerCase().includes('conflict')) {
        throw new Error('UNIT CONFLICT: This vehicle is busy on these dates.');
      }
      throw err;
    }
  };

  // Added missing handleCompleteBooking function to update booking status and refresh data
  const handleCompleteBooking = async (id: string) => {
    try {
      await db.completeBooking(id);
      await fetchData();
    } catch (err: any) {
      console.error('Error completing booking:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-14 h-14 border-[6px] border-slate-900 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!state.isAdmin) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-[3.5rem] shadow-[0_40px_80px_-15px_rgba(0,0,0,0.15)] overflow-hidden border border-white">
          <div className="bg-slate-900 p-12 text-white text-center relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl"></div>
            <div className="w-20 h-20 bg-indigo-600 rounded-[2.2rem] flex items-center justify-center mx-auto mb-8 shadow-2xl border border-indigo-400/30">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            </div>
            <h1 className="text-4xl font-black tracking-tighter mb-2 italic">DriveAdmin</h1>
            <p className="text-indigo-400 text-[10px] font-black tracking-[0.4em] uppercase">
              Restricted Gateway
            </p>
          </div>
          
          <form onSubmit={handleAuth} className="p-10 space-y-8 bg-white">
            <div className="text-center space-y-1 mb-2">
              <h2 className="text-lg font-black text-slate-900 leading-none">Authentication Required</h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Login with authorized credentials</p>
            </div>

            {loginError && (
              <div className="bg-rose-50 text-rose-600 text-[10px] font-black uppercase p-5 rounded-3xl text-center border border-rose-100 animate-shake">
                {loginError}
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-4">Portal ID</label>
                <input required type="email" placeholder="admin@enterprise.com" className="w-full bg-slate-50 border border-slate-100 p-7 rounded-[2rem] text-lg font-bold focus:ring-8 focus:ring-indigo-500/5 outline-none transition-all placeholder:text-slate-300" value={loginForm.email} onChange={e => setLoginForm({...loginForm, email: e.target.value})} />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-4">Secure Passkey</label>
                <input required type="password" placeholder="••••••••" className="w-full bg-slate-50 border border-slate-100 p-7 rounded-[2rem] text-lg font-bold focus:ring-8 focus:ring-indigo-500/5 outline-none transition-all placeholder:text-slate-300" value={loginForm.password} onChange={e => setLoginForm({...loginForm, password: e.target.value})} />
              </div>
            </div>

            <button type="submit" disabled={isActionLoading} className="w-full bg-slate-900 text-white py-7 rounded-[2.5rem] font-black text-base tracking-widest uppercase shadow-2xl active:scale-95 transition-all flex items-center justify-center">
              {isActionLoading ? (
                <div className="w-5 h-5 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : 'Authorize Entry'}
            </button>
            
            <p className="text-center text-[9px] font-bold text-slate-300 uppercase tracking-widest leading-relaxed">
              Private access only. Contact your system <br/> administrator for credentials.
            </p>
          </form>
        </div>
      </div>
    );
  }

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab} onLogout={handleLogout}>
      {activeTab === 'dashboard' && <Dashboard vehicles={state.vehicles} bookings={state.bookings} onNavigate={setActiveTab} />}
      {activeTab === 'vehicles' && <VehicleManager vehicles={state.vehicles} bookings={state.bookings} onAdd={async v => { await db.addVehicle(v); await fetchData(); }} onUpdate={async v => { await db.updateVehicle(v); await fetchData(); }} />}
      {activeTab === 'bookings' && <BookingManager bookings={state.bookings} vehicles={state.vehicles} onAdd={handleAddBooking} onComplete={handleCompleteBooking} onUpdate={async b => { await db.updateBooking(b); await fetchData(); }} />}
    </Layout>
  );
};

export default App;
