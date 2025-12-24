import { supabase } from './supabase';

export const createAlert = async (type: string, latitude: number, longitude: number, description?: string) => {
    // Mock requester_id for now or get from auth
    const requester_id = 'mock-user-id';

    const { data, error } = await supabase.from('alerts').insert({
        requester_id,
        type,
        location: `POINT(${longitude} ${latitude})`,
        description,
        status: 'open'
    });

    if (error) throw error;
    return data;
};

export const fetchNearbyAlerts = async (lat: number, long: number, radius: number = 160934) => {
    const { data, error } = await supabase.rpc('get_nearby_alerts', {
        user_lat: lat,
        user_long: long,
        radius_meters: radius
    });

    if (error) throw error;
    return data;
};
