import { supabase } from './supabase';

// Alert Types
export type AlertType = 'flat_tyre' | 'dead_battery' | 'out_of_petrol' | 'custom' | 'travel_needed' | 'travel_offered';
export type AlertStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';

export interface Alert {
    id: string;
    requester_id: string;
    responder_id?: string;
    type: AlertType;
    status: AlertStatus;
    location: {
        type: string;
        coordinates: [number, number]; // [longitude, latitude]
    };
    description?: string;
    created_at: string;
    updated_at: string;
    distance?: number;
}

// Create a new alert
export const createAlert = async (
    type: AlertType,
    latitude: number,
    longitude: number,
    description?: string
): Promise<Alert | null> => {
    const requester_id = await getCurrentUserId();

    const { data, error } = await supabase.from('alerts').insert({
        requester_id,
        type,
        location: `POINT(${longitude} ${latitude})`,
        description,
        status: 'open'
    }).select().single();

    if (error) throw error;
    return data;
};

// Fetch nearby alerts within radius (default 100 miles = 160934 meters)
export const fetchNearbyAlerts = async (
    lat: number,
    long: number,
    radius: number = 160934
): Promise<Alert[]> => {
    const { data, error } = await supabase.rpc('get_nearby_alerts', {
        user_lat: lat,
        user_long: long,
        radius_meters: radius
    });

    if (error) throw error;
    return data || [];
};

// Accept an alert (become responder)
export const acceptAlert = async (alertId: string): Promise<Alert | null> => {
    const responder_id = await getCurrentUserId();

    const { data, error } = await supabase
        .from('alerts')
        .update({
            responder_id,
            status: 'in_progress',
            updated_at: new Date().toISOString()
        })
        .eq('id', alertId)
        .eq('status', 'open') // Only accept open alerts
        .select()
        .single();

    if (error) throw error;
    return data;
};

// Complete an alert
export const completeAlert = async (alertId: string): Promise<Alert | null> => {
    const { data, error } = await supabase
        .from('alerts')
        .update({
            status: 'completed',
            updated_at: new Date().toISOString()
        })
        .eq('id', alertId)
        .select()
        .single();

    if (error) throw error;
    return data;
};

// Cancel an alert
export const cancelAlert = async (alertId: string): Promise<Alert | null> => {
    const { data, error } = await supabase
        .from('alerts')
        .update({
            status: 'cancelled',
            updated_at: new Date().toISOString()
        })
        .eq('id', alertId)
        .select()
        .single();

    if (error) throw error;
    return data;
};

// Get my active alerts (as requester)
export const getMyAlerts = async (): Promise<Alert[]> => {
    const user_id = await getCurrentUserId();

    const { data, error } = await supabase
        .from('alerts')
        .select('*')
        .eq('requester_id', user_id)
        .in('status', ['open', 'in_progress'])
        .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
};

// Get alerts I'm responding to
export const getMyResponses = async (): Promise<Alert[]> => {
    const user_id = await getCurrentUserId();

    const { data, error } = await supabase
        .from('alerts')
        .select('*')
        .eq('responder_id', user_id)
        .eq('status', 'in_progress')
        .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
};

// Subscribe to real-time alert updates
export const subscribeToAlerts = (
    callback: (payload: any) => void
) => {
    return supabase
        .channel('alerts-channel')
        .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'alerts' },
            callback
        )
        .subscribe();
};

// Helper: Get current user ID (mock for now)
const getCurrentUserId = async (): Promise<string> => {
    const { data: { user } } = await supabase.auth.getUser();
    return user?.id || 'anonymous-' + Math.random().toString(36).substr(2, 9);
};
