
import React, { useState, useMemo } from 'react';
import { Booking, Vehicle, BookingStatus, VehicleStatus } from '../types';

interface BookingManagerProps {
  bookings: Booking[];
  vehicles: Vehicle[];
  onAdd: (b: Omit<Booking, 'id' | 'created_at'>) => Promise<void>;
  onComplete: (id: string) => void;
  onUpdate: (b: Booking) => Promise<void>;
}

type BookingStep = 'dates' | 'vehicle' | 'customer' | 'review';

const Icons = {
  Phone: () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>,
  Check: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>,
  X: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>,
  Car: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>,
  ChevronLeft: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>,
  ChevronRight: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>,
  Alert: () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  Edit: () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
};

const BookingManager: React.FC<BookingManagerProps> = ({ bookings, vehicles, onAdd, onComplete, onUpdate }) => {
  const [showModal, setShowModal] = useState<'add' | 'edit' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState<BookingStep>('dates');
  const [formData, setFormData] = useState({ vehicle_id: '', customer_name: '', phone: '', start_datetime: '', end_datetime: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [viewDate, setViewDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(new Date().getDate());

  const activeBookings = bookings
    .filter(b => b.status === BookingStatus.ACTIVE)
    .sort((a, b) => new Date(a.start_datetime).getTime() - new Date(b.start_datetime).getTime());

  const isVehicleBusy = (vehicleId: string) => {
    if (!formData.start_datetime || !formData.end_datetime) return false;
    const requestedStart = new Date(formData.start_datetime).getTime();
    const requestedEnd = new Date(formData.end_datetime).getTime();

    return activeBookings.some(b => {
      // Exclude the booking we are currently editing from the conflict check
      if (editingId && b.id === editingId) return false;
      if (b.vehicle_id !== vehicleId) return false;
      
      const existingStart = new Date(b.start_datetime).getTime();
      const existingEnd = new Date(b.end_datetime).getTime();
      // Overlap logic: (StartA < EndB) && (EndA > StartB)
      return requestedStart < existingEnd && requestedEnd > existingStart;
    });
  };

  const handleMonthChange = (offset: number) => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + offset, 1));
    setSelectedDay(null);
  };

  const calendarDays = useMemo(() => {
    const month = viewDate.getMonth();
    const year = viewDate.getFullYear();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= totalDays; i++) days.push(i);
    return days;
  }, [viewDate]);

  const filteredBookings = useMemo(() => {
    if (!selectedDay) return activeBookings;
    const dateStr = new Date(viewDate.getFullYear(), viewDate.getMonth(), selectedDay).toLocaleDateString('en-CA');
    return activeBookings.filter(b => {
      const start = new Date(b.start_datetime).toLocaleDateString('en-CA');
      const end = new Date(b.end_datetime).toLocaleDateString('en-CA');
      return dateStr >= start && dateStr <= end;
    });
  }, [selectedDay, activeBookings, viewDate]);

  const openAddModal = () => {
    setError('');
    setEditingId(null);
    setFormData({ vehicle_id: '', customer_name: '', phone: '', start_datetime: '', end_datetime: '' });
    setCurrentStep('dates');
    setShowModal('add');
  };

  const openEditModal = (b: Booking) => {
    setError('');
    setEditingId(b.id);
    setFormData({
      vehicle_id: b.vehicle_id,
      customer_name: b.customer_name,
      phone: b.phone,
      start_datetime: new Date(b.start_datetime).toLocaleDateString('en-CA'),
      end_datetime: new Date(b.end_datetime).toLocaleDateString('en-CA')
    });
    setCurrentStep('dates');
    setShowModal('edit');
  };

  const handleNext = () => {
    if (currentStep === 'dates') {
      if (!formData.start_datetime || !formData.end_datetime) return setError('Selection required');
      if (new Date(formData.end_datetime) <= new Date(formData.start_datetime)) return setError('Return must be after Pickup');
    }
    if (currentStep === 'vehicle' && !formData.vehicle_id) return setError('Select a unit');
    if (currentStep === 'customer' && (!formData.customer_name || !formData.phone)) return setError('Details required');
    setError('');
    const steps: BookingStep[] = ['dates', 'vehicle', 'customer', 'review'];
    setCurrentStep(steps[steps.indexOf(currentStep) + 1]);
  };

  const handleConfirm = async () => {
    setError('');
    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        start_datetime: new Date(formData.start_datetime).toISOString(),
        end_datetime: new Date(formData.end_datetime).toISOString(),
        status: BookingStatus.ACTIVE
      };

      if (showModal === 'edit' && editingId) {
        await onUpdate({ ...payload, id: editingId, created_at: bookings.find(b => b.id === editingId)?.created_at || new Date().toISOString() });
      } else {
        await onAdd(payload);
      }
      
      setShowModal(null);
      setEditingId(null);
      setFormData({ vehicle_id: '', customer_name: '', phone: '', start_datetime: '', end_datetime: '' });
      setCurrentStep('dates');
    } catch (err: any) {
      setError(err.message || 'Conflict detected. Select other dates.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 pb-32">
      {/* Calendar Section */}
      <div className="bg-white rounded-[2rem] sm:rounded-[3rem] p-6 sm:p-8 shadow-sm border border-slate-100 overflow-hidden">
        <div className="flex justify-between items-center mb-6 sm:mb-8">
          <div>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tighter uppercase italic leading-none mb-1">
              {viewDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
            </h3>
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Fleet Schedule</p>
          </div>
          <div className="flex space-x-1 sm:space-x-2">
            <button onClick={() => handleMonthChange(-1)} className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-50 text-slate-400 hover:text-slate-900 transition-colors"><Icons.ChevronLeft /></button>
            <button onClick={() => handleMonthChange(1)} className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-50 text-slate-400 hover:text-slate-900 transition-colors"><Icons.ChevronRight /></button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-px sm:gap-1 mb-2">
          {['S','M','T','W','T','F','S'].map(d => (
            <div key={d} className="text-center text-[8px] sm:text-[9px] font-black text-slate-300 py-1.5 uppercase">{d}</div>
          ))}
          {calendarDays.map((day, idx) => {
            const isToday = day === new Date().getDate() && viewDate.getMonth() === new Date().getMonth();
            const isSelected = day === selectedDay;
            const hasActivity = day ? activeBookings.some(b => {
               const ds = new Date(viewDate.getFullYear(), viewDate.getMonth(), day).toLocaleDateString('en-CA');
               return ds >= new Date(b.start_datetime).toLocaleDateString('en-CA') && ds <= new Date(b.end_datetime).toLocaleDateString('en-CA');
            }) : false;

            return (
              <div key={idx} className="aspect-square relative">
                {day && (
                  <button
                    onClick={() => setSelectedDay(day)}
                    className={`w-full h-full flex flex-col items-center justify-center rounded-xl sm:rounded-2xl text-[10px] sm:text-[11px] font-black transition-all ${
                      isSelected ? 'bg-slate-900 text-white shadow-xl scale-110 z-10' : 
                      isToday ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {day}
                    {hasActivity && !isSelected && <div className="w-1 h-1 bg-rose-400 rounded-full mt-0.5 sm:mt-1"></div>}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-between items-end px-2">
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tighter italic shrink-0 leading-none">
          {selectedDay ? `${selectedDay} Registry` : 'All Trips'}
        </h2>
        <button onClick={openAddModal} className="gradient-indigo text-white px-6 sm:px-8 py-3.5 sm:py-4 rounded-full sm:rounded-[2rem] text-[9px] sm:text-[10px] font-black uppercase tracking-widest shadow-2xl transition-transform active:scale-95">Book</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {filteredBookings.length === 0 ? (
          <div className="col-span-full py-16 text-center bg-slate-100/50 rounded-[2.5rem] border border-dashed border-slate-200">
            <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest">No activities</p>
          </div>
        ) : (
          filteredBookings.map(b => (
            <div key={b.id} className="bg-white rounded-[2.5rem] sm:rounded-[3rem] p-6 sm:p-8 border border-slate-100 shadow-sm hover:shadow-xl transition-all group relative overflow-hidden">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tighter leading-none mb-1.5">{b.customer_name}</h3>
                  <div className="flex items-center text-indigo-600 font-black text-xs sm:text-sm"><Icons.Phone /><span className="ml-2">{b.phone}</span></div>
                </div>
                <div className="flex flex-col items-end space-y-2">
                  <div className="bg-slate-900 text-white px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg shadow-slate-100">
                    {vehicles.find(v => v.id === b.vehicle_id)?.vehicle_no || 'UNIT'}
                  </div>
                  <button 
                    onClick={(e) => { e.stopPropagation(); openEditModal(b); }} 
                    className="w-9 h-9 flex items-center justify-center bg-slate-50 text-slate-400 rounded-xl hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                  >
                    <Icons.Edit />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:gap-6 pt-6 border-t border-slate-50">
                <div>
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">Pickup</span>
                  <span className="text-base sm:text-lg font-black text-slate-700">{new Date(b.start_datetime).toLocaleDateString()}</span>
                </div>
                <div>
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">Return</span>
                  <span className="text-base sm:text-lg font-black text-slate-700">{new Date(b.end_datetime).toLocaleDateString()}</span>
                </div>
              </div>
              <button onClick={() => onComplete(b.id)} className="w-full mt-6 bg-emerald-50 text-emerald-600 py-4.5 sm:py-6 rounded-2xl sm:rounded-[2rem] text-[10px] font-black uppercase tracking-widest transition-all active:scale-95">Complete Trip</button>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-md flex items-center justify-center z-[9999] p-4">
          <div className="bg-white w-full max-w-lg rounded-[2.5rem] sm:rounded-[3.5rem] overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.3)] animate-modal flex flex-col max-h-[85dvh] border border-slate-100">
             <div className="bg-slate-900 p-8 sm:p-10 pb-12 relative overflow-hidden shrink-0">
               <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/20 rounded-full blur-3xl"></div>
               <div className="flex justify-between items-center relative z-10">
                 <div>
                   <h3 className="text-white text-2xl sm:text-3xl font-black tracking-tighter uppercase italic leading-none">
                     {showModal === 'edit' ? 'Update Entry' : 'Reservation'}
                   </h3>
                   <p className="text-slate-400 text-[9px] font-black uppercase tracking-[0.2em] mt-2">Check availability engine</p>
                 </div>
                 <button onClick={() => setShowModal(null)} className="w-12 h-12 flex items-center justify-center bg-white/10 rounded-2xl text-white/50 hover:text-white transition-colors"><Icons.X /></button>
               </div>
             </div>

             <div className="p-8 sm:p-10 -mt-10 bg-white rounded-t-[2.5rem] sm:rounded-t-[3.5rem] relative z-20 overflow-y-auto space-y-6 sm:space-y-8 no-scrollbar flex-1">
               {error && (
                 <div className="bg-rose-50 text-rose-600 text-[10px] font-black uppercase p-5 rounded-3xl text-center border border-rose-100 flex items-center justify-center space-x-2">
                   <Icons.Alert />
                   <span>{error}</span>
                 </div>
               )}
               
               {currentStep === 'dates' && (
                 <div className="space-y-6">
                   <div className="space-y-1.5">
                     <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-3">Start Date</label>
                     <input type="date" className="w-full bg-slate-50 border border-slate-100 p-6 sm:p-7 rounded-[1.8rem] sm:rounded-[2.2rem] text-base sm:text-lg font-bold outline-none focus:ring-8 focus:ring-indigo-500/5 transition-all" value={formData.start_datetime} onChange={e => setFormData({...formData, start_datetime: e.target.value})} />
                   </div>
                   <div className="space-y-1.5">
                     <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-3">Return Date</label>
                     <input type="date" className="w-full bg-slate-50 border border-slate-100 p-6 sm:p-7 rounded-[1.8rem] sm:rounded-[2.2rem] text-base sm:text-lg font-bold outline-none focus:ring-8 focus:ring-indigo-500/5 transition-all" value={formData.end_datetime} onChange={e => setFormData({...formData, end_datetime: e.target.value})} />
                   </div>
                 </div>
               )}

               {currentStep === 'vehicle' && (
                 <div className="space-y-3">
                   {vehicles.filter(v => v.status !== VehicleStatus.MAINTENANCE).map(v => {
                     const busy = isVehicleBusy(v.id);
                     return (
                       <button 
                         key={v.id} 
                         disabled={busy}
                         onClick={() => setFormData({...formData, vehicle_id: v.id})} 
                         className={`w-full p-5 sm:p-6 rounded-[1.8rem] sm:rounded-[2.2rem] border-2 transition-all flex items-center justify-between ${
                           formData.vehicle_id === v.id ? 'border-indigo-600 bg-indigo-50 shadow-lg' : 
                           busy ? 'border-slate-100 bg-slate-100/50 opacity-40 grayscale' : 'border-slate-100 bg-slate-50'
                         }`}
                       >
                          <div className="flex items-center space-x-4">
                            <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center ${formData.vehicle_id === v.id ? 'bg-indigo-600 text-white' : 'bg-white text-slate-400 shadow-sm'}`}><Icons.Car /></div>
                            <div className="text-left">
                              <div className="font-black text-base sm:text-lg leading-none mb-1">{v.vehicle_no} {busy && <span className="text-rose-500 text-[9px] ml-1">(BOOKED)</span>}</div>
                              <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{v.name}</div>
                            </div>
                          </div>
                          {formData.vehicle_id === v.id && <Icons.Check />}
                       </button>
                     );
                   })}
                 </div>
               )}

               {currentStep === 'customer' && (
                 <div className="space-y-6">
                   <div className="space-y-1.5">
                     <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-3">Customer Name</label>
                     <input placeholder="Full Identity" className="w-full bg-slate-50 border border-slate-100 p-6 sm:p-7 rounded-[1.8rem] sm:rounded-[2.2rem] text-base sm:text-lg font-bold outline-none transition-all" value={formData.customer_name} onChange={e => setFormData({...formData, customer_name: e.target.value})} />
                   </div>
                   <div className="space-y-1.5">
                     <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-3">Secure Phone</label>
                     <input type="tel" placeholder="+1 234..." className="w-full bg-slate-50 border border-slate-100 p-6 sm:p-7 rounded-[1.8rem] sm:rounded-[2.2rem] text-base sm:text-lg font-bold outline-none transition-all" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                   </div>
                 </div>
               )}

               {currentStep === 'review' && (
                  <div className="space-y-6 bg-slate-50 p-8 rounded-[2rem] border border-slate-100">
                    <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Selected Unit</span>
                      <span className="font-black text-slate-900">{vehicles.find(v => v.id === formData.vehicle_id)?.vehicle_no}</span>
                    </div>
                    <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Identity</span>
                      <span className="font-black text-slate-900">{formData.customer_name}</span>
                    </div>
                    <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Pickup</span>
                      <span className="font-black text-slate-900">{formData.start_datetime}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Return</span>
                      <span className="font-black text-slate-900">{formData.end_datetime}</span>
                    </div>
                  </div>
               )}

               <div className="flex space-x-4 pt-4 shrink-0 pb-8">
                  {currentStep !== 'dates' && <button onClick={() => {
                    const steps: BookingStep[] = ['dates', 'vehicle', 'customer', 'review'];
                    setCurrentStep(steps[steps.indexOf(currentStep) - 1]);
                  }} className="flex-1 text-slate-400 font-black text-[10px] uppercase tracking-widest py-6 sm:py-7">Back</button>}
                  <button 
                    onClick={currentStep === 'review' ? handleConfirm : handleNext} 
                    disabled={isSubmitting}
                    className={`flex-[3] bg-slate-900 text-white py-6 sm:py-7 rounded-[2rem] sm:rounded-[2.5rem] font-black text-sm sm:text-base shadow-2xl uppercase tracking-widest active:scale-95 transition-all ${isSubmitting ? 'opacity-50' : ''}`}
                  >
                    {isSubmitting ? 'Confirming...' : (currentStep === 'review' ? (showModal === 'edit' ? 'Update' : 'Finalize') : 'Continue')}
                  </button>
               </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingManager;
