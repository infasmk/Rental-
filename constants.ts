
import { VehicleCategory, VehicleStatus, BookingStatus } from './types';

export const STATUS_COLORS = {
  [VehicleStatus.AVAILABLE]: 'bg-emerald-500',
  [VehicleStatus.BOOKED]: 'bg-rose-500',
  [VehicleStatus.MAINTENANCE]: 'bg-amber-500',
};

export const BOOKING_STATUS_COLORS = {
  [BookingStatus.ACTIVE]: 'bg-rose-100 text-rose-700 border-rose-200',
  [BookingStatus.COMPLETED]: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  [BookingStatus.CANCELLED]: 'bg-gray-100 text-gray-700 border-gray-200',
};

export const CATEGORIES = Object.values(VehicleCategory);

export const SQL_SETUP_SCRIPT = `-- DriveAdmin Private Fleet Secure Schema
-- INSTRUCTIONS: Run this in your Supabase SQL Editor

-- 0. Enable GIST for overlap checks
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 1. Create tables with strict validation
CREATE TABLE IF NOT EXISTS public.vehicles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_no TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('SUV', 'Sedan', 'Hatchback', 'Other')),
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'booked', 'maintenance')),
    notes TEXT,
    image TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE CASCADE,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    start_datetime TIMESTAMPTZ NOT NULL,
    end_datetime TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT now(),
    -- CRITICAL: Prevent overlapping active bookings for the same vehicle
    CONSTRAINT no_overlap EXCLUDE USING gist (
        vehicle_id WITH =,
        tstzrange(start_datetime, end_datetime) WITH &&
    ) WHERE (status = 'active')
);

CREATE TABLE IF NOT EXISTS public.maintenance_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE CASCADE,
    issue TEXT NOT NULL,
    service_date DATE NOT NULL,
    next_service_due DATE,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Security: Enable Row Level Security (RLS)
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_logs ENABLE ROW LEVEL SECURITY;

-- 3. Restrict all access to Authenticated Admins only
-- We don't use 'public' access. Only pre-created users in Auth dashboard can access data.
DROP POLICY IF EXISTS "Admin Full Access" ON public.vehicles;
CREATE POLICY "Admin Full Access" ON public.vehicles FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Admin Full Access" ON public.bookings;
CREATE POLICY "Admin Full Access" ON public.bookings FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Admin Full Access" ON public.maintenance_logs;
CREATE POLICY "Admin Full Access" ON public.maintenance_logs FOR ALL TO authenticated USING (true);

-- 4. REAL-TIME: Enable publication for instant UI synchronization
-- This is what allows App.tsx to see changes without refreshing
DROP PUBLICATION IF EXISTS supabase_realtime;
CREATE PUBLICATION supabase_realtime FOR TABLE public.vehicles, public.bookings, public.maintenance_logs;

-- Ensure tables have REPLICA IDENTITY FULL for detailed change payloads
ALTER TABLE public.vehicles REPLICA IDENTITY FULL;
ALTER TABLE public.bookings REPLICA IDENTITY FULL;
ALTER TABLE public.maintenance_logs REPLICA IDENTITY FULL;
`;
