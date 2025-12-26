
import React, { useState, useRef } from 'react';
import { Vehicle, VehicleStatus, VehicleCategory, Booking, BookingStatus } from '../types';
import { CATEGORIES } from '../constants';

interface VehicleManagerProps {
  vehicles: Vehicle[];
  bookings: Booking[];
  onAdd: (v: Omit<Vehicle, 'id' | 'created_at'>) => void;
  onUpdate: (v: Vehicle) => void;
}

const Icons = {
  Plus: () => <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>,
  Camera: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>,
  Car: () => <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>,
  X: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
};

const VehicleManager: React.FC<VehicleManagerProps> = ({ vehicles, bookings, onAdd, onUpdate }) => {
  const [showModal, setShowModal] = useState<'add' | 'edit' | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | VehicleStatus>('all');
  
  const [formData, setFormData] = useState<Omit<Vehicle, 'id' | 'created_at'>>({
    vehicle_no: '',
    name: '',
    category: VehicleCategory.SEDAN,
    status: VehicleStatus.AVAILABLE,
    notes: '',
    image: ''
  });
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setFormData({ ...formData, image: reader.result as string });
      reader.readAsDataURL(file);
    }
  };

  const openAddModal = () => {
    setFormData({ vehicle_no: '', name: '', category: VehicleCategory.SEDAN, status: VehicleStatus.AVAILABLE, notes: '', image: '' });
    setShowModal('add');
  };

  const openEditModal = (v: Vehicle) => {
    setEditingVehicle(v);
    setFormData({ vehicle_no: v.vehicle_no, name: v.name, category: v.category, status: v.status, notes: v.notes, image: v.image || '' });
    setShowModal('edit');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (showModal === 'add') onAdd(formData);
    else if (showModal === 'edit' && editingVehicle) onUpdate({ ...editingVehicle, ...formData });
    setShowModal(null);
  };

  const filteredVehicles = vehicles.filter(v => filterStatus === 'all' || v.status === filterStatus);

  return (
    <div className="space-y-6 sm:space-y-8 pb-32">
      <div className="flex justify-between items-end px-2">
        <div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tighter italic">Fleet</h2>
          <p className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-widest mt-1">{filteredVehicles.length} Managed</p>
        </div>
        <button onClick={openAddModal} className="gradient-indigo text-white w-14 h-14 sm:w-16 sm:h-16 rounded-[1.8rem] flex items-center justify-center shadow-2xl transition-all active:scale-90">
          <Icons.Plus />
        </button>
      </div>

      <div className="flex space-x-2 overflow-x-auto no-scrollbar pb-2 px-1">
        {['all', VehicleStatus.AVAILABLE, VehicleStatus.BOOKED, VehicleStatus.MAINTENANCE].map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s as any)}
            className={`shrink-0 px-6 sm:px-8 py-3.5 sm:py-4 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest transition-all ${
              filterStatus === s ? 'bg-slate-900 text-white shadow-xl' : 'bg-white text-slate-400 border border-slate-100'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {filteredVehicles.map((v) => (
          <div key={v.id} onClick={() => openEditModal(v)} className="bg-white rounded-[2.5rem] sm:rounded-[3rem] overflow-hidden border border-slate-100 shadow-sm hover:shadow-2xl transition-all cursor-pointer group">
            <div className="aspect-video bg-slate-100 relative overflow-hidden">
              {v.image ? <img src={v.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" /> : <div className="w-full h-full flex items-center justify-center text-slate-300 scale-150"><Icons.Car /></div>}
              <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 bg-white/90 backdrop-blur-md px-3 py-1.5 sm:px-4 sm:py-2 rounded-2xl text-[9px] sm:text-[10px] font-black shadow-xl uppercase tracking-widest">{v.category}</div>
            </div>
            <div className="p-6 sm:p-8 flex items-center justify-between">
              <div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tighter leading-none mb-1">{v.vehicle_no}</h3>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">{v.name}</p>
              </div>
              <div className={`px-4 py-2 sm:px-5 sm:py-3 rounded-2xl text-[9px] sm:text-[10px] font-black uppercase tracking-widest ${v.status === VehicleStatus.AVAILABLE ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                {v.status}
              </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl flex items-center justify-center z-[9999] p-4">
          <div className="bg-white w-full max-w-lg rounded-[2.5rem] sm:rounded-[3.5rem] overflow-hidden shadow-2xl animate-modal flex flex-col max-h-[85dvh] border border-slate-100">
            <div className={`p-8 sm:p-10 pb-12 relative overflow-hidden shrink-0 ${showModal === 'edit' ? 'bg-slate-900' : 'gradient-indigo'}`}>
              <div className="flex justify-between items-center relative z-10">
                <h3 className="font-black text-2xl sm:text-3xl tracking-tighter text-white uppercase italic leading-none">{showModal === 'add' ? 'Add Unit' : 'Unit Profile'}</h3>
                <button onClick={() => setShowModal(null)} className="w-12 h-12 flex items-center justify-center bg-white/10 rounded-2xl text-white/50 hover:text-white transition-colors"><Icons.X /></button>
              </div>
            </div>
            
            <form onSubmit={handleSubmit} className="p-8 sm:p-10 space-y-6 sm:space-y-8 overflow-y-auto -mt-8 bg-white rounded-t-[2.5rem] sm:rounded-t-[3.5rem] relative z-20 no-scrollbar flex-1">
              <div onClick={() => fileInputRef.current?.click()} className="w-full aspect-video bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] sm:rounded-[2.5rem] flex flex-col items-center justify-center cursor-pointer overflow-hidden group transition-all shrink-0">
                {formData.image ? <img src={formData.image} className="w-full h-full object-cover" /> : <div className="text-center text-slate-300"><Icons.Camera /><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Identify Asset</p></div>}
                <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
              </div>

              <div className="grid grid-cols-2 gap-4 sm:gap-5">
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-3">License</label>
                  <input required placeholder="ABC-123" className="w-full bg-slate-50 border border-slate-100 p-6 sm:p-7 rounded-[1.8rem] sm:rounded-[2rem] text-base sm:text-lg font-bold focus:ring-8 focus:ring-indigo-500/5 outline-none transition-all" value={formData.vehicle_no} onChange={e => setFormData({...formData, vehicle_no: e.target.value.toUpperCase()})} />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-3">Class</label>
                  <select className="w-full bg-slate-50 border border-slate-100 p-6 sm:p-7 rounded-[1.8rem] sm:rounded-[2rem] text-base sm:text-lg font-bold outline-none" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value as VehicleCategory})}>
                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-3">Model Description</label>
                <input required placeholder="Tesla Model 3" className="w-full bg-slate-50 border border-slate-100 p-6 sm:p-7 rounded-[1.8rem] sm:rounded-[2rem] text-base sm:text-lg font-bold outline-none" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>

              {showModal === 'edit' && (
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-3">Operational State</label>
                  <div className="grid grid-cols-2 gap-4">
                    {[VehicleStatus.AVAILABLE, VehicleStatus.MAINTENANCE].map(s => (
                      <button key={s} type="button" onClick={() => setFormData({...formData, status: s})} className={`py-5 sm:py-6 rounded-[1.8rem] sm:rounded-[2rem] text-[10px] sm:text-[11px] font-black uppercase tracking-widest border-2 transition-all ${formData.status === s ? 'bg-slate-900 border-slate-900 text-white shadow-lg' : 'bg-slate-50 border-slate-50 text-slate-400'}`}>{s}</button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex space-x-4 pt-4 shrink-0 pb-8">
                 <button type="button" onClick={() => setShowModal(null)} className="flex-1 text-slate-400 font-black text-[10px] uppercase tracking-widest py-6 sm:py-7">Cancel</button>
                 <button type="submit" className="flex-[2] bg-slate-900 text-white py-6 sm:py-7 rounded-[2rem] sm:rounded-[2.5rem] font-black text-sm sm:text-base shadow-2xl uppercase tracking-widest active:scale-95 transition-all">
                   {showModal === 'add' ? 'Confirm Addition' : 'Update Record'}
                 </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VehicleManager;
