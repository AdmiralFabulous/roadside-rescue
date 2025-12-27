import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Image,
    Alert,
    ActivityIndicator
} from 'react-native';
import {
    ChevronLeft,
    Camera,
    User,
    Mail,
    Phone,
    Save,
    ShieldCheck
} from 'lucide-react-native';
import { theme } from '../theme';
import {
    getCurrentUser,
    getUserProfile,
    updateProfile,
    uploadProfilePhoto,
    pickProfileImage,
    UserProfile
} from '../services/auth';

export const EditProfileScreen = ({ navigation }: any) => {
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [avatarUri, setAvatarUri] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadProfile();
    }, []);

    const loadProfile = async () => {
        try {
            const user = await getCurrentUser();
            if (user) {
                const profileData = await getUserProfile(user.id);
                if (profileData) {
                    setProfile(profileData);
                    setName(profileData.name || '');
                    setPhone(profileData.phone || '');
                    setAvatarUri(profileData.avatar_url || null);
                }
            }
        } catch (e) {
            console.log('Error loading profile:', e);
        } finally {
            setLoading(false);
        }
    };

    const handlePickImage = async () => {
        const uri = await pickProfileImage();
        if (uri) {
            setAvatarUri(uri);
        }
    };

    const handleSave = async () => {
        if (!profile) return;

        setSaving(true);
        try {
            // Upload photo if changed
            if (avatarUri && avatarUri !== profile.avatar_url && !avatarUri.startsWith('http')) {
                await uploadProfilePhoto(profile.id, avatarUri);
            }

            // Update profile
            await updateProfile(profile.id, {
                name,
                phone
            });

            Alert.alert('Success', 'Profile updated successfully');
            navigation.goBack();
        } catch (e: any) {
            Alert.alert('Error', e.message || 'Failed to update profile');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <View style={[styles.container, styles.loadingContainer]}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation?.goBack?.()}
                >
                    <ChevronLeft color={theme.colors.text} size={24} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Edit Profile</Text>
                <TouchableOpacity
                    style={styles.saveButton}
                    onPress={handleSave}
                    disabled={saving}
                >
                    {saving ? (
                        <ActivityIndicator size="small" color={theme.colors.primary} />
                    ) : (
                        <Save color={theme.colors.primary} size={22} />
                    )}
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Avatar */}
                <TouchableOpacity style={styles.avatarContainer} onPress={handlePickImage}>
                    {avatarUri ? (
                        <Image source={{ uri: avatarUri }} style={styles.avatar} />
                    ) : (
                        <View style={styles.avatarPlaceholder}>
                            <User color="rgba(255,255,255,0.5)" size={40} />
                        </View>
                    )}
                    <View style={styles.cameraIcon}>
                        <Camera color={theme.colors.background} size={16} />
                    </View>
                </TouchableOpacity>

                {/* Verification Badge */}
                {profile?.verified && (
                    <View style={styles.verifiedBadge}>
                        <ShieldCheck color={theme.colors.primary} size={16} />
                        <Text style={styles.verifiedText}>Verified User</Text>
                    </View>
                )}

                {/* Stats */}
                <View style={styles.statsRow}>
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{profile?.reputation || 0}</Text>
                        <Text style={styles.statLabel}>Reputation</Text>
                    </View>
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{profile?.helps_given || 0}</Text>
                        <Text style={styles.statLabel}>Helps Given</Text>
                    </View>
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{profile?.helps_received || 0}</Text>
                        <Text style={styles.statLabel}>Received</Text>
                    </View>
                </View>

                {/* Form */}
                <View style={styles.form}>
                    <Text style={styles.label}>Full Name</Text>
                    <View style={styles.inputContainer}>
                        <User color="rgba(255,255,255,0.5)" size={20} />
                        <TextInput
                            style={styles.input}
                            placeholder="Your name"
                            placeholderTextColor="rgba(255,255,255,0.4)"
                            value={name}
                            onChangeText={setName}
                        />
                    </View>

                    <Text style={styles.label}>Email</Text>
                    <View style={[styles.inputContainer, styles.disabledInput]}>
                        <Mail color="rgba(255,255,255,0.3)" size={20} />
                        <Text style={styles.disabledText}>{profile?.email}</Text>
                    </View>

                    <Text style={styles.label}>Phone Number</Text>
                    <View style={styles.inputContainer}>
                        <Phone color="rgba(255,255,255,0.5)" size={20} />
                        <TextInput
                            style={styles.input}
                            placeholder="+64 XXX XXX XXXX"
                            placeholderTextColor="rgba(255,255,255,0.4)"
                            value={phone}
                            onChangeText={setPhone}
                            keyboardType="phone-pad"
                        />
                    </View>
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    loadingContainer: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 50,
        paddingHorizontal: 20,
        paddingBottom: 15,
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        color: theme.colors.text,
        fontSize: 18,
        fontWeight: '600',
    },
    saveButton: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: 'rgba(46, 204, 113, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
    },
    avatarContainer: {
        alignSelf: 'center',
        marginVertical: 24,
    },
    avatar: {
        width: 120,
        height: 120,
        borderRadius: 60,
    },
    avatarPlaceholder: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    cameraIcon: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: theme.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    verifiedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'center',
        gap: 6,
        backgroundColor: 'rgba(46, 204, 113, 0.15)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        marginBottom: 20,
    },
    verifiedText: {
        color: theme.colors.primary,
        fontSize: 13,
        fontWeight: '500',
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    statItem: {
        alignItems: 'center',
    },
    statValue: {
        color: theme.colors.text,
        fontSize: 24,
        fontWeight: '700',
    },
    statLabel: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 12,
        marginTop: 4,
    },
    form: {
        gap: 8,
    },
    label: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 13,
        marginTop: 8,
        marginBottom: 4,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 12,
        paddingHorizontal: 16,
        gap: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    input: {
        flex: 1,
        color: theme.colors.text,
        fontSize: 15,
        paddingVertical: 16,
    },
    disabledInput: {
        opacity: 0.6,
    },
    disabledText: {
        flex: 1,
        color: 'rgba(255,255,255,0.5)',
        fontSize: 15,
        paddingVertical: 16,
    },
});
