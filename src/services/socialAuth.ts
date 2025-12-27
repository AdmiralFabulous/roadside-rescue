import * as AuthSession from 'expo-auth-session';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from './supabase';
import { Platform } from 'react-native';

// Complete any pending auth sessions
WebBrowser.maybeCompleteAuthSession();

// Get the redirect URI for OAuth
export const getRedirectUri = () => {
    return AuthSession.makeRedirectUri({
        scheme: 'roadsiderescue',
        path: 'auth/callback'
    });
};

// Generic OAuth sign in using Supabase
const signInWithOAuth = async (provider: 'google' | 'facebook' | 'twitter' | 'apple') => {
    const redirectUri = getRedirectUri();

    const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
            redirectTo: redirectUri,
            skipBrowserRedirect: true
        }
    });

    if (error) throw error;

    if (data?.url) {
        const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUri);

        if (result.type === 'success' && result.url) {
            const params = new URLSearchParams(result.url.split('#')[1]);
            const accessToken = params.get('access_token');
            const refreshToken = params.get('refresh_token');

            if (accessToken) {
                const { error: sessionError } = await supabase.auth.setSession({
                    access_token: accessToken,
                    refresh_token: refreshToken || ''
                });

                if (sessionError) throw sessionError;
                return true;
            }
        }
    }

    return false;
};

// Google Sign In
export const signInWithGoogle = async () => signInWithOAuth('google');

// Facebook Sign In
export const signInWithFacebook = async () => signInWithOAuth('facebook');

// Twitter/X Sign In
export const signInWithTwitter = async () => signInWithOAuth('twitter');

// Apple Sign In (iOS native or web fallback)
export const signInWithApple = async () => {
    if (Platform.OS === 'ios') {
        try {
            const credential = await AppleAuthentication.signInAsync({
                requestedScopes: [
                    AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
                    AppleAuthentication.AppleAuthenticationScope.EMAIL
                ]
            });

            if (credential.identityToken) {
                const { data, error } = await supabase.auth.signInWithIdToken({
                    provider: 'apple',
                    token: credential.identityToken
                });

                if (error) throw error;
                return data;
            }

            throw new Error('No identity token received');
        } catch (e: any) {
            if (e.code === 'ERR_CANCELED') {
                return null;
            }
            throw e;
        }
    } else {
        return signInWithOAuth('apple');
    }
};

// Check if Apple Sign In is available
export const isAppleSignInAvailable = async () => {
    if (Platform.OS !== 'ios') return true;
    return await AppleAuthentication.isAvailableAsync();
};

// Sign in with email magic link
export const signInWithMagicLink = async (email: string) => {
    const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: getRedirectUri() }
    });
    if (error) throw error;
    return true;
};

// Sign in with phone - send OTP
export const signInWithPhone = async (phone: string) => {
    const { error } = await supabase.auth.signInWithOtp({ phone });
    if (error) throw error;
    return true;
};

// Verify phone OTP
export const verifyPhoneOtp = async (phone: string, token: string) => {
    const { data, error } = await supabase.auth.verifyOtp({
        phone,
        token,
        type: 'sms'
    });
    if (error) throw error;
    return data;
};
