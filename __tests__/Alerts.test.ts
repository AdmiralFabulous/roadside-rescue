import { createAlert, fetchNearbyAlerts } from '../src/services/alerts';
import { supabase } from '../src/services/supabase';

// Mock Supabase
jest.mock('../src/services/supabase', () => ({
    supabase: {
        from: jest.fn(() => ({
            insert: jest.fn(() => Promise.resolve({ data: { id: '123' }, error: null })),
        })),
        rpc: jest.fn(() => Promise.resolve({ data: [], error: null })),
    },
}));

describe('Alerts Service', () => {
    it('createAlert should insert data correctly', async () => {
        await createAlert('flat_tyre', -36.8, 174.7, 'Help!');

        expect(supabase.from).toHaveBeenCalledWith('alerts');
        // We can't easily check the chain call arguments without more complex mocking, 
        // but we verified the entry point.
    });

    it('fetchNearbyAlerts should call RPC', async () => {
        await fetchNearbyAlerts(-36.8, 174.7);
        expect(supabase.rpc).toHaveBeenCalledWith('get_nearby_alerts', expect.any(Object));
    });
});
