import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, Linking } from 'react-native';
import {
    ChevronRight,
    ChevronLeft,
    MapPin,
    Shield,
    Phone,
    Car,
    CloudSun,
    MessageSquare,
    Star,
    Bell,
    Navigation,
    User,
    Users
} from 'lucide-react-native';
import { theme } from '../theme';

export const MenuScreen = ({ navigation }: any) => {
    const [gpsEnabled, setGpsEnabled] = useState(true);

    const menuItems = [
        {
            icon: Bell,
            title: 'Nearby Alerts',
            subtitle: 'View and respond to help requests',
            screen: 'AlertFeed',
        },
        {
            icon: MessageSquare,
            title: 'Messages',
            subtitle: 'Chat with helpers and requesters',
            screen: 'Conversations',
        },
        {
            icon: User,
            title: 'My Profile',
            subtitle: 'View stats and verification',
            screen: 'Profile',
        },
        {
            icon: Users,
            title: 'My Contacts',
            subtitle: 'People you have helped',
            screen: 'Contacts',
        },
        {
            icon: MapPin,
            title: 'Nearby Helpers',
            subtitle: 'Find people to help you',
            screen: 'NearbyUsers',
        },
        {
            icon: Navigation,
            title: 'Travel & Hitchhiking',
            subtitle: 'Find or offer rides',
            screen: 'Travel',
        },
        {
            icon: Phone,
            title: 'Emergency Services',
            subtitle: 'Quick access to 111',
            action: () => Linking.openURL('tel:111'),
            isLink: true,
        },
        {
            icon: CloudSun,
            title: 'Weather Updates',
            subtitle: 'Check road conditions',
            screen: 'Weather',
        },
        {
            icon: Star,
            title: 'Reviews & Feedback',
            subtitle: 'Rate helpers and view reviews',
            screen: 'Reviews',
        },
    ];

    const handleItemPress = (item: any) => {
        if (item.screen) {
            navigation.navigate(item.screen);
        } else if (item.action) {
            item.action();
        }
    };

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
                <Text style={styles.headerTitle}>Menu</Text>
                <View style={styles.placeholder} />
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* GPS Tracking Toggle */}
                <View style={styles.toggleCard}>
                    <View style={styles.toggleContent}>
                        <MapPin color={theme.colors.primary} size={22} />
                        <Text style={styles.toggleLabel}>GPS Tracking</Text>
                    </View>
                    <Switch
                        value={gpsEnabled}
                        onValueChange={setGpsEnabled}
                        trackColor={{ false: '#3e3e3e', true: theme.colors.primary }}
                        thumbColor="#fff"
                    />
                </View>

                {/* User Stats */}
                <View style={styles.statsCard}>
                    <Text style={styles.statsLabel}>Community Stats</Text>
                    <View style={styles.progressContainer}>
                        <View style={styles.progressItem}>
                            <Text style={styles.progressLabel}>Verified Users</Text>
                            <View style={styles.progressBar}>
                                <View style={[styles.progressFill, { width: '75%' }]} />
                            </View>
                        </View>
                        <View style={styles.progressItem}>
                            <Text style={styles.progressLabel}>Unverified</Text>
                            <View style={styles.progressBar}>
                                <View style={[styles.progressFill, styles.progressUnverified, { width: '25%' }]} />
                            </View>
                        </View>
                    </View>
                </View>

                {/* Menu Items */}
                <View style={styles.menuSection}>
                    {menuItems.map((item, index) => (
                        <TouchableOpacity
                            key={index}
                            style={styles.menuItem}
                            onPress={() => handleItemPress(item)}
                            activeOpacity={0.7}
                        >
                            <View style={styles.menuItemLeft}>
                                <View style={styles.menuIconContainer}>
                                    <item.icon color={theme.colors.primary} size={20} />
                                </View>
                                <View>
                                    <Text style={styles.menuItemTitle}>{item.title}</Text>
                                    <Text style={styles.menuItemSubtitle}>{item.subtitle}</Text>
                                </View>
                            </View>
                            {item.isLink ? (
                                <View style={styles.linkBadge}>
                                    <Text style={styles.linkBadgeText}>Link</Text>
                                </View>
                            ) : (
                                <ChevronRight color="rgba(255,255,255,0.4)" size={20} />
                            )}
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Rating Section */}
                <View style={styles.ratingSection}>
                    <Text style={styles.ratingLabel}>Rate the App</Text>
                    <View style={styles.starsContainer}>
                        {[1, 2, 3, 4, 5].map((star) => (
                            <TouchableOpacity key={star}>
                                <Star
                                    color={star <= 4 ? '#FFD700' : 'rgba(255,255,255,0.3)'}
                                    fill={star <= 4 ? '#FFD700' : 'transparent'}
                                    size={28}
                                />
                            </TouchableOpacity>
                        ))}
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
    placeholder: {
        width: 44,
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
    },
    toggleCard: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    toggleContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    toggleLabel: {
        color: theme.colors.text,
        fontSize: 16,
        fontWeight: '500',
    },
    statsCard: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    statsLabel: {
        color: theme.colors.text,
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 12,
    },
    progressContainer: {
        gap: 12,
    },
    progressItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    progressLabel: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 12,
        width: 80,
    },
    progressBar: {
        flex: 1,
        height: 6,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 3,
    },
    progressFill: {
        height: '100%',
        backgroundColor: theme.colors.primary,
        borderRadius: 3,
    },
    progressUnverified: {
        backgroundColor: 'rgba(255,255,255,0.3)',
    },
    menuSection: {
        gap: 8,
        marginBottom: 24,
    },
    menuItem: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    menuItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    menuIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: 'rgba(46, 204, 113, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    menuItemTitle: {
        color: theme.colors.text,
        fontSize: 15,
        fontWeight: '500',
    },
    menuItemSubtitle: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 12,
        marginTop: 2,
    },
    linkBadge: {
        backgroundColor: theme.colors.primary,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
    },
    linkBadgeText: {
        color: theme.colors.background,
        fontSize: 12,
        fontWeight: '600',
    },
    ratingSection: {
        alignItems: 'center',
        paddingVertical: 20,
        marginBottom: 40,
    },
    ratingLabel: {
        color: theme.colors.text,
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 12,
    },
    starsContainer: {
        flexDirection: 'row',
        gap: 8,
    },
});
