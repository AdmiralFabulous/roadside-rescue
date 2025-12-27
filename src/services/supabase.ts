import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://imuytgmrsdhicqiuqohi.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImltdXl0Z21yc2RoaWNxaXVxb2hpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY2NDAwMzksImV4cCI6MjA4MjIxNjAzOX0.qJ90ZxjA6mi6QkJhlXXprUpQPAzDj_jnpEhs0NdcqCQ';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false // Important for React Native
    }
});
