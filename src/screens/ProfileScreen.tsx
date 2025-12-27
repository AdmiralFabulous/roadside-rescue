import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Image,
    Alert
} from 'react-native';
import {
    ChevronLeft,
    Shield,
    ShieldCheck,
    Star,
    HelpCircle,
    Car,
    Settings,
    LogOut
} from 'lucide-react-native';
import { theme } from '../theme';
import { supabase } from '../services/supabase';

interface UserProfile {
    id: string;
    email?: string;
    verified: boolean;
    reputation: number;
    helps_given: number;
    helps_received: number;
    created_at: string;
}

export const ProfileScreen = ({ navigation }: any) => {
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadProfile();
    }, []);

    const loadProfile = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();

            // Mock profile for now
            setProfile({
                id: user?.id || 'anonymous',
                email: user?.email,
                verified: false,
                reputation: 85,
                helps_given: 12,
                helps_received: 3,
                created_at: new Date().toISOString()
            });
        } catch (e) {
            console.log('Error loading profile:', e);
        } finally {
            setLoading(false);
        }
    };

    const handleVerify = () => {
        Alert.alert(
            'Verify Your Account',
            'Verification helps build trust in the community. You can verify via email, phone, or ID.',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Start Verification', onPress: () => { } }
            ]
        );
    };

    const StatCard = ({ icon: Icon, label, value, color }: any) => (
        <View style={styles.statCard}>
            <Icon color={color || theme.colors.primary} size={22} />
            <Text style={styles.statValue}>{value}</Text>
            <Text style={styles.statLabel}>{label}</Text>
        </View>
    );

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
                <Text style={styles.headerTitle}>Profile</Text>
                <TouchableOpacity style={styles.settingsButton}>
                    <Settings color={theme.colors.text} size={22} />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Profile Card */}
                <View style={styles.profileCard}>
                    <View style={styles.avatarContainer}>
                        <View style={styles.avatar}>
                            <Text style={styles.avatarText}>
                                {profile?.email?.[0]?.toUpperCase() || 'U'}
                            </Text>
                        </View>
                        {profile?.verified && (
                            <View style={styles.verifiedBadge}>
                                <ShieldCheck color="#fff" size={14} />
                            </View>
                        )}
                    </View>

                    <Text style={styles.userName}>
                        {profile?.email?.split('@')[0] || 'Anonymous User'}
                    </Text>

                    <View style={styles.statusBadge}>
                        {profile?.verified ? (
                            <>
                                <ShieldCheck color={theme.colors.primary} size={16} />
                                <Text style={styles.statusText}>Verified User</Text>
                            </>
                        ) : (
                            <>
                                <Shield color="rgba(255,255,255,0.5)" size={16} />
                                <Text style={[styles.statusText, styles.unverified]}>
                                    Unverified
                                </Text>
                            </>
                        )}
                    </View>

                    {!profile?.verified && (
                        <TouchableOpacity
                            style={styles.verifyBtn}
                            onPress={handleVerify}
                        >
                            <Text style={styles.verifyBtnText}>Get Verified</Text>
                        </TouchableOpacity>
                    )}
                </View>

                {/* Stats */}
                <View style={styles.statsRow}>
                    <StatCard
                        icon={Star}
                        label="Reputation"
                        value={profile?.reputation || 0}
                        color="#FFD700"
                    />
                    <StatCard
                        icon={HelpCircle}
                        label="Helps Given"
                        value={profile?.helps_given || 0}
                    />
                    <StatCard
                        icon={Car}
                        label="Received"
                        value={profile?.helps_received || 0}
                    />
                </View>

                {/* Reputation Bar */}
                <View style={styles.reputationSection}>
                    <Text style={styles.sectionTitle}>Reputation Level</Text>
                    <View style={styles.reputationBar}>
                        <View
                            style={[
                                styles.reputationFill,
                                { width: `${Math.min(profile?.reputation || 0, 100)}%` }
                            ]}
                        />
                    </View>
                    <View style={styles.reputationLabels}>
                        <Text style={styles.repLabel}>Newcomer</Text>
                        <Text style={styles.repLabel}>Trusted</Text>
                        <Text style={styles.repLabel}>Hero</Text>
                    </View>
                </View>

                {/* Quick Actions */}
                <View style={styles.actionsSection}>
                    <TouchableOpacity style={styles.actionItem}>
                        <View style={styles.actionIcon}>
                            <Car color={theme.colors.primary} size={20} />
                        </View>
                        <Text style={styles.actionText}>My Alerts</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionItem}>
                        <View style={styles.actionIcon}>
                            <HelpCircle color={theme.colors.primary} size={20} />
                        </View>
                        <Text style={styles.actionText}>Help History</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.actionItem, styles.logoutItem]}>
                        <View style={[styles.actionIcon, styles.logoutIcon]}>
                            <LogOut color={theme.colors.error} size={20} />
                        </View>
                        <Text style={[styles.actionText, styles.logoutText]}>Sign Out</Text>
                    </TouchableOpacity>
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
    settingsButton: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
    },
    profileCard: {
        alignItems: 'center',
        paddingVertical: 30,
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: 16,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: theme.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: {
        color: theme.colors.background,
        fontSize: 32,
        fontWeight: '700',
    },
    verifiedBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: theme.colors.primary,
        width: 28,
        height: 28,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 3,
        borderColor: theme.colors.background,
    },
    userName: {
        color: theme.colors.text,
        fontSize: 22,
        fontWeight: '600',
        marginBottom: 8,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(255,255,255,0.05)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    statusText: {
        color: theme.colors.primary,
        fontSize: 13,
        fontWeight: '500',
    },
    unverified: {
        color: 'rgba(255,255,255,0.5)',
    },
    verifyBtn: {
        marginTop: 16,
        backgroundColor: theme.colors.primary,
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 10,
    },
    verifyBtnText: {
        color: theme.colors.background,
        fontSize: 15,
        fontWeight: '600',
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 24,
    },
    statCard: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
        marginHorizontal: 4,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    statValue: {
        color: theme.colors.text,
        fontSize: 24,
        fontWeight: '700',
        marginTop: 8,
    },
    statLabel: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 12,
        marginTop: 4,
    },
    reputationSection: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    sectionTitle: {
        color: theme.colors.text,
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 12,
    },
    reputationBar: {
        height: 8,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 4,
        overflow: 'hidden',
    },
    reputationFill: {
        height: '100%',
        backgroundColor: theme.colors.primary,
        borderRadius: 4,
    },
    reputationLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 8,
    },
    repLabel: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 11,
    },
    actionsSection: {
        gap: 8,
        marginBottom: 40,
    },
    actionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 12,
        padding: 16,
        gap: 14,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    actionIcon: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: 'rgba(46, 204, 113, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionText: {
        color: theme.colors.text,
        fontSize: 15,
        fontWeight: '500',
    },
    logoutItem: {
        marginTop: 8,
    },
    logoutIcon: {
        backgroundColor: 'rgba(231, 76, 60, 0.15)',
    },
    logoutText: {
        color: theme.colors.error,
    },
});
