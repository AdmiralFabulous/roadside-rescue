import { supabase } from './supabase';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';

export interface UserProfile {
    id: string;
    email: string;
    name: string;
    phone?: string;
    avatar_url?: string;
    verified: boolean;
    reputation: number;
    helps_given: number;
    helps_received: number;
}

// Sign up with email and password
export const signUp = async (email: string, password: string, name: string) => {
    console.log('[signUp] Starting with:', { email, name });

    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: { name }
        }
    });

    if (error) {
        console.error('[signUp] Auth error:', error);
        throw new Error(error.message || 'Signup failed');
    }

    console.log('[signUp] Auth success:', {
        userId: data.user?.id,
        confirmationSent: !!data.user?.confirmation_sent_at
    });

    // Profile is created automatically by database trigger (on_auth_user_created)
    // Update name if trigger didn't capture it from user metadata
    if (data.user) {
        try {
            const { error: updateError } = await supabase
                .from('profiles')
                .update({ name })
                .eq('id', data.user.id);

            if (updateError) {
                console.warn('[signUp] Profile name update failed (non-critical):', updateError.message);
            }
        } catch (profileError: any) {
            console.warn('[signUp] Profile update exception (non-critical):', profileError?.message);
        }
    }

    return data;
};

// Sign in with email and password
export const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
    });

    if (error) throw error;
    return data;
};

// Sign out
export const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
};

// Get current user
export const getCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
};

// Get current session
export const getSession = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session;
};

// Get user profile
export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
    const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

    if (error) return null;
    return data;
};

// Update user profile
export const updateProfile = async (userId: string, updates: Partial<UserProfile>) => {
    const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId);

    if (error) throw error;
};

// Upload profile photo
export const uploadProfilePhoto = async (userId: string, uri: string) => {
    const fileName = `avatars/${userId}-${Date.now()}.jpg`;

    // Read the file as base64
    const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64
    });

    const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, decode(base64), {
            contentType: 'image/jpeg',
            upsert: true
        });

    if (uploadError) throw uploadError;

    // Get public URL
    const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

    // Update profile
    await updateProfile(userId, { avatar_url: data.publicUrl });

    return data.publicUrl;
};

// Pick image from gallery
export const pickProfileImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8
    });

    if (!result.canceled && result.assets[0]) {
        return result.assets[0].uri;
    }
    return null;
};

// Find nearby users
export const findNearbyUsers = async (latitude: number, longitude: number, radiusMeters: number = 160934) => {
    // For now, fetch all users - TODO: Add geolocation to profiles table
    const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('verified', true)
        .order('reputation', { ascending: false })
        .limit(50);

    if (error) throw error;
    return data || [];
};

// Listen to auth state changes
export const onAuthStateChange = (callback: (session: any) => void) => {
    return supabase.auth.onAuthStateChange((_event, session) => {
        callback(session);
    });
};

// Helper to decode base64
function decode(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}
