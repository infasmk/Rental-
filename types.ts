
export enum VehicleStatus {
  AVAILABLE = 'available',
  BOOKED = 'booked',
  MAINTENANCE = 'maintenance'
}

export enum BookingStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export enum VehicleCategory {
  SUV = 'SUV',
  SEDAN = 'Sedan',
  HATCHBACK = 'Hatchback',
  OTHER = 'Other'
}

export interface Vehicle {
  id: string;
  vehicle_no: string;
  name: string;
  category: VehicleCategory;
  status: VehicleStatus;
  notes: string;
  image?: string; // Base64 string for vehicle photo
  created_at: string;
}

export interface Booking {
  id: string;
  vehicle_id: string;
  customer_name: string;
  phone: string;
  start_datetime: string;
  end_datetime: string;
  status: BookingStatus;
  created_at: string;
}

// Added MaintenanceLog interface to support vehicle service tracking
export interface MaintenanceLog {
  id: string;
  vehicle_id: string;
  issue: string;
  service_date: string;
  next_service_due?: string;
  created_at: string;
}

export type AppState = {
  vehicles: Vehicle[];
  bookings: Booking[];
  isAdmin: boolean;
};
