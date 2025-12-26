
import React, { useState } from 'react';
import { MaintenanceLog, Vehicle, VehicleStatus } from '../types';

interface MaintenanceManagerProps {
  maintenance: MaintenanceLog[];
  vehicles: Vehicle[];
  onAdd: (m: Omit<MaintenanceLog, 'id' | 'created_at'>) => void;
}

const MaintenanceManager: React.FC<MaintenanceManagerProps> = ({ maintenance, vehicles, onAdd }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    vehicle_id: '',
    issue: '',
    service_date: new Date().toISOString().split('T')[0],
    next_service_due: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      onAdd(formData);
      setShowAdd(false);
      setFormData({ vehicle_id: '', issue: '', service_date: new Date().toISOString().split('T')[0], next_service_due: '' });
    } catch (err: any) {
      setError(err.message);
    }
  };

  const getVehicleInfo = (id: string) => vehicles.find(v => v.id === id);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-black text-gray-800">Service Logs</h2>
        <button 
          onClick={() => { setError(''); setShowAdd(true); }}
          className="bg-amber-500 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-lg shadow-amber-100"
        >
          New Entry
        </button>
      </div>

      <div className="space-y-3">
        {maintenance.length === 0 ? (
          <div className="text-center py-12 text-gray-400 bg-white rounded-2xl border border-dashed border-gray-200">
            No maintenance records found.
          </div>
        ) : (
          maintenance.sort((a,b) => new Date(b.service_date).getTime() - new Date(a.service_date).getTime()).map(m => {
            const v = getVehicleInfo(m.vehicle_id);
            return (
              <div key={m.id} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                <div className="flex justify-between items-start mb-2">
                  <div className="font-black text-gray-900">{v?.vehicle_no}</div>
                  <div className="text-[10px] font-bold text-gray-400 bg-gray-50 px-2 py-1 rounded">
                    {new Date(m.service_date).toLocaleDateString()}
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-3 font-medium leading-relaxed">{m.issue}</p>
                {m.next_service_due && (
                  <div className="text-[10px] font-black text-amber-600 uppercase tracking-wider">
                    Next Due: {new Date(m.next_service_due).toLocaleDateString()}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl">
            <div className="bg-amber-500 p-6 text-white text-center">
              <h3 className="font-black text-xl">Log Maintenance</h3>
              <p className="text-xs text-amber-100 mt-1 uppercase font-bold">Vehicle will be blocked</p>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="bg-rose-50 text-rose-600 text-[11px] p-3 rounded-xl font-bold border border-rose-100">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 ml-1">Vehicle</label>
                <select 
                  required
                  className="w-full bg-gray-50 border border-gray-200 p-3 rounded-2xl text-sm"
                  value={formData.vehicle_id}
                  onChange={e => setFormData({...formData, vehicle_id: e.target.value})}
                >
                  <option value="">-- Choose available car --</option>
                  {vehicles
                    .filter(v => v.status === VehicleStatus.AVAILABLE)
                    .map(v => (
                      <option key={v.id} value={v.id}>{v.vehicle_no}</option>
                    ))}
                </select>
                <p className="text-[9px] text-gray-400 mt-1 ml-1 font-medium">Only available (unbooked) cars appear here.</p>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 ml-1">Issue Details</label>
                <textarea 
                  required
                  className="w-full bg-gray-50 border border-gray-200 p-3 rounded-2xl text-sm min-h-[100px]"
                  placeholder="Describe the issue or service performed..."
                  value={formData.issue}
                  onChange={e => setFormData({...formData, issue: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 ml-1">Service Date</label>
                  <input 
                    required
                    type="date"
                    className="w-full bg-gray-50 border border-gray-200 p-3 rounded-2xl text-xs"
                    value={formData.service_date}
                    onChange={e => setFormData({...formData, service_date: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 ml-1">Next Due</label>
                  <input 
                    type="date"
                    className="w-full bg-gray-50 border border-gray-200 p-3 rounded-2xl text-xs"
                    value={formData.next_service_due}
                    onChange={e => setFormData({...formData, next_service_due: e.target.value})}
                  />
                </div>
              </div>
              <div className="flex space-x-3 pt-4">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 py-4 text-sm font-bold text-gray-400 bg-gray-50 rounded-2xl">Cancel</button>
                <button type="submit" className="flex-1 py-4 text-sm font-bold text-white bg-amber-500 rounded-2xl shadow-lg shadow-amber-100">Log Entry</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaintenanceManager;
