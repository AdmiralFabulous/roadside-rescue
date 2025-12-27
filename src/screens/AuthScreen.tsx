import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    KeyboardAvoidingView,
    Platform,
    Alert,
    ActivityIndicator,
    ScrollView,
    Modal,
    Image
} from 'react-native';
import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    User,
    ArrowRight,
    Phone,
    X,
    Smartphone
} from 'lucide-react-native';
import { theme } from '../theme';
import { signIn, signUp } from '../services/auth';
import {
    signInWithGoogle,
    signInWithApple,
    signInWithFacebook,
    signInWithTwitter,
    isAppleSignInAvailable,
    signInWithMagicLink,
    signInWithPhone,
    verifyPhoneOtp
} from '../services/socialAuth';

export const AuthScreen = ({ navigation }: any) => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [socialLoading, setSocialLoading] = useState<string | null>(null);
    const [appleAvailable, setAppleAvailable] = useState(false);

    // Phone auth state
    const [phoneModalVisible, setPhoneModalVisible] = useState(false);
    const [phoneNumber, setPhoneNumber] = useState('');
    const [otpCode, setOtpCode] = useState('');
    const [otpSent, setOtpSent] = useState(false);
    const [phoneLoading, setPhoneLoading] = useState(false);

    useEffect(() => {
        checkAppleAuth();
    }, []);

    const checkAppleAuth = async () => {
        const available = await isAppleSignInAvailable();
        setAppleAvailable(available);
    };

    const handleAuth = async () => {
        if (!email || !password || (!isLogin && !name)) {
            Alert.alert('Missing Fields', 'Please fill in all required fields');
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            Alert.alert('Invalid Email', 'Please enter a valid email address');
            return;
        }

        if (password.length < 6) {
            Alert.alert('Weak Password', 'Password must be at least 6 characters');
            return;
        }

        setLoading(true);
        try {
            if (isLogin) {
                const result = await signIn(email, password);
                console.log('Sign in result:', result);
                navigation.replace('Map');
            } else {
                console.log('Attempting signup with:', { email, name });
                const result = await signUp(email, password, name);
                console.log('Sign up result:', result);

                if (result?.user) {
                    Alert.alert(
                        'Account Created! 🎉',
                        'Check your email to verify your account, then you can log in.',
                        [{ text: 'OK', onPress: () => setIsLogin(true) }]
                    );
                } else {
                    Alert.alert('Signup Issue', 'Account may have been created. Try logging in.');
                }
            }
        } catch (error: any) {
            console.error('Auth error:', error);
            let message = 'An unexpected error occurred';

            if (error?.message) {
                message = error.message;
            } else if (error?.error_description) {
                message = error.error_description;
            } else if (typeof error === 'string') {
                message = error;
            }

            // User-friendly messages for common errors
            if (message.includes('User already registered')) {
                message = 'This email is already registered. Try signing in instead.';
            } else if (message.includes('Invalid email')) {
                message = 'Please enter a valid email address.';
            } else if (message.includes('Network') || message.includes('network') || message.includes('fetch')) {
                message = 'Network error. Please check your internet connection and try again.';
            } else if (message.includes('Invalid login credentials')) {
                message = 'Incorrect email or password. Please try again.';
            }

            Alert.alert('Authentication Failed', message);
        } finally {
            setLoading(false);
        }
    };

    const handleSocialAuth = async (provider: 'google' | 'facebook' | 'twitter' | 'apple') => {
        setSocialLoading(provider);
        try {
            let success = false;
            switch (provider) {
                case 'google':
                    success = await signInWithGoogle();
                    break;
                case 'facebook':
                    success = await signInWithFacebook();
                    break;
                case 'twitter':
                    success = await signInWithTwitter();
                    break;
                case 'apple':
                    const result = await signInWithApple();
                    success = !!result;
                    break;
            }
            if (success) {
                navigation.replace('Map');
            }
        } catch (error: any) {
            if (!error.message?.includes('cancelled') && !error.message?.includes('canceled')) {
                Alert.alert('Sign In Failed', error.message || `Could not sign in with ${provider}`);
            }
        } finally {
            setSocialLoading(null);
        }
    };

    const handleMagicLink = async () => {
        if (!email) {
            Alert.alert('Email Required', 'Please enter your email first');
            return;
        }

        setSocialLoading('magic');
        try {
            await signInWithMagicLink(email);
            Alert.alert('📧 Check Your Email', 'We sent you a magic login link!');
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Could not send magic link');
        } finally {
            setSocialLoading(null);
        }
    };

    const handleSendOtp = async () => {
        if (!phoneNumber || phoneNumber.length < 8) {
            Alert.alert('Invalid Phone', 'Please enter a valid phone number with country code');
            return;
        }

        setPhoneLoading(true);
        try {
            await signInWithPhone(phoneNumber);
            setOtpSent(true);
            Alert.alert('📱 OTP Sent', 'Check your phone for the verification code');
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Could not send OTP');
        } finally {
            setPhoneLoading(false);
        }
    };

    const handleVerifyOtp = async () => {
        if (!otpCode || otpCode.length !== 6) {
            Alert.alert('Invalid Code', 'Please enter the 6-digit code');
            return;
        }

        setPhoneLoading(true);
        try {
            await verifyPhoneOtp(phoneNumber, otpCode);
            setPhoneModalVisible(false);
            navigation.replace('Map');
        } catch (error: any) {
            Alert.alert('Verification Failed', error.message || 'Invalid code, please try again');
        } finally {
            setPhoneLoading(false);
        }
    };

    const SocialButton = ({ onPress, icon, label, bgColor, textColor = '#fff', loading: isLoading }: any) => (
        <TouchableOpacity
            style={[styles.socialBtn, { backgroundColor: bgColor }]}
            onPress={onPress}
            disabled={socialLoading !== null}
        >
            {isLoading ? (
                <ActivityIndicator color={textColor} size="small" />
            ) : (
                <>
                    {icon}
                    <Text style={[styles.socialBtnText, { color: textColor }]}>{label}</Text>
                </>
            )}
        </TouchableOpacity>
    );

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                {/* Logo & Header */}
                <View style={styles.header}>
                    <Image
                        source={require('../../assets/icon.png')}
                        style={styles.logo}
                        resizeMode="contain"
                    />
                    <Text style={styles.appName}>Roadside Rescue</Text>
                    <Text style={styles.tagline}>Help when you need it most</Text>
                </View>

                {/* Auth Toggle */}
                <View style={styles.toggleContainer}>
                    <TouchableOpacity
                        style={[styles.toggleBtn, isLogin && styles.toggleBtnActive]}
                        onPress={() => setIsLogin(true)}
                    >
                        <Text style={[styles.toggleText, isLogin && styles.toggleTextActive]}>
                            Sign In
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.toggleBtn, !isLogin && styles.toggleBtnActive]}
                        onPress={() => setIsLogin(false)}
                    >
                        <Text style={[styles.toggleText, !isLogin && styles.toggleTextActive]}>
                            Sign Up
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* Social Login Section */}
                <View style={styles.socialSection}>
                    <View style={styles.socialRow}>
                        <SocialButton
                            onPress={() => handleSocialAuth('google')}
                            icon={<Text style={styles.gIcon}>G</Text>}
                            label="Google"
                            bgColor="#fff"
                            textColor="#333"
                            loading={socialLoading === 'google'}
                        />
                        <SocialButton
                            onPress={() => handleSocialAuth('facebook')}
                            icon={<Text style={styles.fbIcon}>f</Text>}
                            label="Facebook"
                            bgColor="#1877F2"
                            loading={socialLoading === 'facebook'}
                        />
                    </View>
                    <View style={styles.socialRow}>
                        <SocialButton
                            onPress={() => handleSocialAuth('twitter')}
                            icon={<Text style={styles.xIcon}>𝕏</Text>}
                            label="X"
                            bgColor="#000"
                            loading={socialLoading === 'twitter'}
                        />
                        {appleAvailable && (
                            <SocialButton
                                onPress={() => handleSocialAuth('apple')}
                                icon={<Text style={styles.appleIcon}></Text>}
                                label="Apple"
                                bgColor="#000"
                                loading={socialLoading === 'apple'}
                            />
                        )}
                        {!appleAvailable && (
                            <SocialButton
                                onPress={() => setPhoneModalVisible(true)}
                                icon={<Smartphone color={theme.colors.primary} size={16} />}
                                label="Phone"
                                bgColor="rgba(46, 204, 113, 0.15)"
                                textColor={theme.colors.primary}
                            />
                        )}
                    </View>
                    {appleAvailable && (
                        <TouchableOpacity
                            style={styles.phoneLink}
                            onPress={() => setPhoneModalVisible(true)}
                        >
                            <Phone color={theme.colors.primary} size={14} />
                            <Text style={styles.phoneLinkText}>Sign in with Phone</Text>
                        </TouchableOpacity>
                    )}
                </View>

                {/* Divider */}
                <View style={styles.divider}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>or continue with email</Text>
                    <View style={styles.dividerLine} />
                </View>

                {/* Email Form */}
                <View style={styles.form}>
                    {!isLogin && (
                        <View style={styles.inputWrapper}>
                            <User color="rgba(255,255,255,0.4)" size={18} />
                            <TextInput
                                style={styles.input}
                                placeholder="Full Name"
                                placeholderTextColor="rgba(255,255,255,0.35)"
                                value={name}
                                onChangeText={setName}
                                autoCapitalize="words"
                            />
                        </View>
                    )}

                    <View style={styles.inputWrapper}>
                        <Mail color="rgba(255,255,255,0.4)" size={18} />
                        <TextInput
                            style={styles.input}
                            placeholder="Email Address"
                            placeholderTextColor="rgba(255,255,255,0.35)"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                    </View>

                    <View style={styles.inputWrapper}>
                        <Lock color="rgba(255,255,255,0.4)" size={18} />
                        <TextInput
                            style={styles.input}
                            placeholder="Password"
                            placeholderTextColor="rgba(255,255,255,0.35)"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={!showPassword}
                        />
                        <TouchableOpacity
                            onPress={() => setShowPassword(!showPassword)}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            {showPassword ? (
                                <EyeOff color="rgba(255,255,255,0.4)" size={18} />
                            ) : (
                                <Eye color="rgba(255,255,255,0.4)" size={18} />
                            )}
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        style={[styles.primaryBtn, loading && styles.primaryBtnDisabled]}
                        onPress={handleAuth}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#0a0f14" />
                        ) : (
                            <>
                                <Text style={styles.primaryBtnText}>
                                    {isLogin ? 'Sign In' : 'Create Account'}
                                </Text>
                                <ArrowRight color="#0a0f14" size={18} />
                            </>
                        )}
                    </TouchableOpacity>

                    {isLogin && (
                        <TouchableOpacity
                            style={styles.magicLink}
                            onPress={handleMagicLink}
                            disabled={socialLoading === 'magic'}
                        >
                            {socialLoading === 'magic' ? (
                                <ActivityIndicator color={theme.colors.primary} size="small" />
                            ) : (
                                <Text style={styles.magicLinkText}>✉️ Send me a magic link instead</Text>
                            )}
                        </TouchableOpacity>
                    )}
                </View>

                {/* Guest Option */}
                <TouchableOpacity
                    style={styles.guestBtn}
                    onPress={() => navigation.replace('Map')}
                >
                    <Text style={styles.guestText}>Continue as Guest</Text>
                </TouchableOpacity>
            </ScrollView>

            {/* Phone Auth Modal */}
            <Modal
                visible={phoneModalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setPhoneModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                {otpSent ? '🔐 Enter Code' : '📱 Phone Sign In'}
                            </Text>
                            <TouchableOpacity
                                onPress={() => {
                                    setPhoneModalVisible(false);
                                    setOtpSent(false);
                                    setOtpCode('');
                                }}
                            >
                                <X color={theme.colors.text} size={24} />
                            </TouchableOpacity>
                        </View>

                        {!otpSent ? (
                            <>
                                <Text style={styles.modalDesc}>
                                    Enter your phone number with country code
                                </Text>
                                <View style={styles.phoneInputBox}>
                                    <Phone color="rgba(255,255,255,0.5)" size={20} />
                                    <TextInput
                                        style={styles.phoneInputField}
                                        placeholder="+64 21 123 4567"
                                        placeholderTextColor="rgba(255,255,255,0.4)"
                                        value={phoneNumber}
                                        onChangeText={setPhoneNumber}
                                        keyboardType="phone-pad"
                                    />
                                </View>
                                <TouchableOpacity
                                    style={styles.modalPrimaryBtn}
                                    onPress={handleSendOtp}
                                    disabled={phoneLoading}
                                >
                                    {phoneLoading ? (
                                        <ActivityIndicator color="#0a0f14" />
                                    ) : (
                                        <Text style={styles.modalPrimaryBtnText}>Send Code</Text>
                                    )}
                                </TouchableOpacity>
                            </>
                        ) : (
                            <>
                                <Text style={styles.modalDesc}>
                                    Enter the 6-digit code sent to {phoneNumber}
                                </Text>
                                <TextInput
                                    style={styles.otpInputField}
                                    placeholder="000000"
                                    placeholderTextColor="rgba(255,255,255,0.3)"
                                    value={otpCode}
                                    onChangeText={setOtpCode}
                                    keyboardType="number-pad"
                                    maxLength={6}
                                />
                                <TouchableOpacity
                                    style={styles.modalPrimaryBtn}
                                    onPress={handleVerifyOtp}
                                    disabled={phoneLoading}
                                >
                                    {phoneLoading ? (
                                        <ActivityIndicator color="#0a0f14" />
                                    ) : (
                                        <Text style={styles.modalPrimaryBtnText}>Verify & Sign In</Text>
                                    )}
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.changePhoneBtn}
                                    onPress={() => setOtpSent(false)}
                                >
                                    <Text style={styles.changePhoneText}>Use different number</Text>
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                </View>
            </Modal>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0f14',
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 24,
        paddingTop: 40,
        paddingBottom: 30,
    },
    header: {
        alignItems: 'center',
        marginBottom: 24,
    },
    logo: {
        width: 80,
        height: 80,
        borderRadius: 20,
        marginBottom: 12,
    },
    appName: {
        color: theme.colors.primary,
        fontSize: 26,
        fontWeight: '700',
        marginBottom: 4,
    },
    tagline: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 14,
    },
    toggleContainer: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 12,
        padding: 4,
        marginBottom: 20,
    },
    toggleBtn: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderRadius: 10,
    },
    toggleBtnActive: {
        backgroundColor: theme.colors.primary,
    },
    toggleText: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 15,
        fontWeight: '600',
    },
    toggleTextActive: {
        color: '#0a0f14',
    },
    socialSection: {
        marginBottom: 16,
    },
    socialRow: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 10,
    },
    socialBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 10,
        gap: 6,
    },
    socialBtnText: {
        fontSize: 13,
        fontWeight: '600',
    },
    gIcon: {
        fontSize: 15,
        fontWeight: '700',
        color: '#EA4335',
    },
    fbIcon: {
        fontSize: 16,
        fontWeight: '700',
        color: '#fff',
    },
    xIcon: {
        fontSize: 14,
        fontWeight: '700',
        color: '#fff',
    },
    appleIcon: {
        fontSize: 16,
        color: '#fff',
    },
    phoneLink: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 8,
    },
    phoneLinkText: {
        color: theme.colors.primary,
        fontSize: 13,
        fontWeight: '500',
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    dividerText: {
        color: 'rgba(255,255,255,0.35)',
        paddingHorizontal: 12,
        fontSize: 12,
    },
    form: {
        gap: 12,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 12,
        paddingHorizontal: 14,
        gap: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    input: {
        flex: 1,
        color: '#fff',
        fontSize: 15,
        paddingVertical: 14,
    },
    primaryBtn: {
        backgroundColor: theme.colors.primary,
        borderRadius: 12,
        paddingVertical: 15,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 4,
    },
    primaryBtnDisabled: {
        opacity: 0.7,
    },
    primaryBtnText: {
        color: '#0a0f14',
        fontSize: 16,
        fontWeight: '700',
    },
    magicLink: {
        alignItems: 'center',
        paddingVertical: 10,
    },
    magicLinkText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 13,
    },
    guestBtn: {
        alignItems: 'center',
        marginTop: 20,
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        borderRadius: 12,
    },
    guestText: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 14,
        fontWeight: '500',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.8)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#0a0f14',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        paddingBottom: 40,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    modalTitle: {
        color: '#fff',
        fontSize: 20,
        fontWeight: '700',
    },
    modalDesc: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 14,
        marginBottom: 20,
    },
    phoneInputBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 12,
        paddingHorizontal: 16,
        gap: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        marginBottom: 16,
    },
    phoneInputField: {
        flex: 1,
        color: '#fff',
        fontSize: 16,
        paddingVertical: 16,
    },
    otpInputField: {
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 18,
        color: '#fff',
        fontSize: 28,
        fontWeight: '700',
        textAlign: 'center',
        letterSpacing: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        marginBottom: 16,
    },
    modalPrimaryBtn: {
        backgroundColor: theme.colors.primary,
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
    },
    modalPrimaryBtnText: {
        color: '#0a0f14',
        fontSize: 16,
        fontWeight: '700',
    },
    changePhoneBtn: {
        alignItems: 'center',
        marginTop: 16,
    },
    changePhoneText: {
        color: theme.colors.primary,
        fontSize: 14,
    },
});
