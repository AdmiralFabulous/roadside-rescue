import { supabase } from './supabase';

interface ConnectivityLog {
    networkType: string;
    ssid?: string | null;
    latitude: number;
    longitude: number;
    signalStrength?: number;
}

export const logConnectivity = async (log: ConnectivityLog) => {
    if (!log.latitude || !log.longitude) {
        console.warn('Cannot log connectivity without location');
        return;
    }

    const { data, error } = await supabase.from('connectivity_logs').insert({
        network_type: log.networkType,
        signal_strength_dbm: log.signalStrength,
        location: `POINT(${log.longitude} ${log.latitude})`,
        carrier_name: log.ssid || 'Unknown' // Simplified for MVP
    });

    if (error) throw error;
    return data;
};
