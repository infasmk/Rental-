
import { supabase, isConfigured } from './supabase';
import { Vehicle, Booking, BookingStatus, VehicleStatus } from '../types';

class DatabaseService {
  async getVehicles(): Promise<Vehicle[]> {
    if (!isConfigured || !supabase) return [];
    try {
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as Vehicle[];
    } catch (e) {
      console.warn('DB Fetch Error:', e);
      return [];
    }
  }

  async getBookings(): Promise<Booking[]> {
    if (!isConfigured || !supabase) return [];
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .order('start_datetime', { ascending: true });
      
      if (error) throw error;
      return data as Booking[];
    } catch (e) {
      console.warn('DB Fetch Error:', e);
      return [];
    }
  }

  async addVehicle(v: Omit<Vehicle, 'id' | 'created_at'>) {
    if (!isConfigured || !supabase) throw new Error('Database not configured');
    const { data, error } = await supabase
      .from('vehicles')
      .insert([v])
      .select()
      .single();
    
    if (error) throw error;
    return data as Vehicle;
  }

  async updateVehicle(v: Vehicle) {
    if (!isConfigured || !supabase) throw new Error('Database not configured');
    const { error } = await supabase
      .from('vehicles')
      .update(v)
      .eq('id', v.id);
    
    if (error) throw error;
  }

  async addBooking(b: Omit<Booking, 'id' | 'created_at'>) {
    if (!isConfigured || !supabase) throw new Error('Database not configured');
    const { data, error } = await supabase
      .from('bookings')
      .insert([b])
      .select()
      .single();
    
    if (error) throw error;
    return data as Booking;
  }

  async updateBooking(b: Booking) {
    if (!isConfigured || !supabase) throw new Error('Database not configured');
    const { error } = await supabase
      .from('bookings')
      .update(b)
      .eq('id', b.id);
    
    if (error) throw error;
  }

  async completeBooking(id: string) {
    if (!isConfigured || !supabase) throw new Error('Database not configured');
    const { error } = await supabase
      .from('bookings')
      .update({ status: BookingStatus.COMPLETED })
      .eq('id', id);
    
    if (error) throw error;
  }

  subscribeToChanges(table: string, callback: () => void) {
    if (!isConfigured || !supabase) return { unsubscribe: () => {} };
    
    console.log(`📡 Initializing Secure Broadcast for: ${table}`);
    
    const channel = supabase
      .channel(`db-changes-${table}`)
      .on(
        'postgres_changes', 
        { 
          event: '*', // Listen for INSERT, UPDATE, DELETE
          schema: 'public', 
          table 
        }, 
        (payload) => {
          console.log(`⚡ Real-time Event [${table}]:`, payload.eventType);
          callback();
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log(`✅ ${table} channel active`);
        }
        if (status === 'CHANNEL_ERROR') {
          console.error(`❌ ${table} channel failed. Check RLS/Publication.`);
        }
      });
      
    return channel;
  }
}

export const db = new DatabaseService();
