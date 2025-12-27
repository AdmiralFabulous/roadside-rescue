import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    RefreshControl,
    Alert as RNAlert
} from 'react-native';
import {
    ChevronLeft,
    MapPin,
    Car,
    Battery,
    Fuel,
    MessageSquare,
    Clock,
    CheckCircle,
    Navigation
} from 'lucide-react-native';
import { theme } from '../theme';
import {
    Alert,
    fetchNearbyAlerts,
    acceptAlert,
    subscribeToAlerts
} from '../services/alerts';
import * as Location from 'expo-location';

const typeIcons: Record<string, any> = {
    flat_tyre: Car,
    dead_battery: Battery,
    out_of_petrol: Fuel,
    custom: MessageSquare,
    travel_needed: Navigation,
    travel_offered: Navigation,
};

const typeLabels: Record<string, string> = {
    flat_tyre: 'Flat Tyre',
    dead_battery: 'Dead Battery',
    out_of_petrol: 'Out of Petrol',
    custom: 'Custom Request',
    travel_needed: 'Travel Needed',
    travel_offered: 'Travel Offered',
};

export const AlertFeedScreen = ({ navigation }: any) => {
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [location, setLocation] = useState<Location.LocationObject | null>(null);

    useEffect(() => {
        initLocation();

        // Subscribe to real-time updates
        const subscription = subscribeToAlerts((payload) => {
            if (location) {
                loadAlerts();
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, []);

    const initLocation = async () => {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
            RNAlert.alert('Permission Denied', 'Location permission is required');
            return;
        }
        const loc = await Location.getCurrentPositionAsync({});
        setLocation(loc);
        loadAlertsWithLocation(loc);
    };

    const loadAlerts = async () => {
        if (!location) return;
        loadAlertsWithLocation(location);
    };

    const loadAlertsWithLocation = async (loc: Location.LocationObject) => {
        try {
            const data = await fetchNearbyAlerts(
                loc.coords.latitude,
                loc.coords.longitude
            );
            // Filter to show only open alerts
            setAlerts(data.filter(a => a.status === 'open'));
        } catch (e) {
            console.log('Error fetching alerts:', e);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadAlerts();
        setRefreshing(false);
    };

    const handleAccept = async (alertId: string) => {
        RNAlert.alert(
            'Accept Alert',
            'Are you sure you want to respond to this alert?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Accept',
                    onPress: async () => {
                        try {
                            await acceptAlert(alertId);
                            RNAlert.alert('Success', 'You are now responding to this alert!');
                            loadAlerts();
                        } catch (e) {
                            RNAlert.alert('Error', 'Could not accept alert');
                        }
                    }
                }
            ]
        );
    };

    const formatDistance = (meters?: number) => {
        if (!meters) return 'Unknown';
        const miles = meters / 1609.34;
        return miles < 1 ? `${Math.round(meters)} m` : `${miles.toFixed(1)} mi`;
    };

    const formatTime = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        const diffHours = Math.floor(diffMins / 60);
        if (diffHours < 24) return `${diffHours}h ago`;
        return `${Math.floor(diffHours / 24)}d ago`;
    };

    const renderAlert = ({ item }: { item: Alert }) => {
        const Icon = typeIcons[item.type] || MessageSquare;

        return (
            <View style={styles.alertCard}>
                <View style={styles.alertHeader}>
                    <View style={styles.iconContainer}>
                        <Icon color={theme.colors.primary} size={22} />
                    </View>
                    <View style={styles.alertInfo}>
                        <Text style={styles.alertType}>{typeLabels[item.type]}</Text>
                        <View style={styles.metaRow}>
                            <MapPin color="rgba(255,255,255,0.5)" size={14} />
                            <Text style={styles.distanceText}>
                                {formatDistance(item.distance)}
                            </Text>
                            <Clock color="rgba(255,255,255,0.5)" size={14} />
                            <Text style={styles.timeText}>
                                {formatTime(item.created_at)}
                            </Text>
                        </View>
                    </View>
                </View>

                {item.description && (
                    <Text style={styles.description} numberOfLines={2}>
                        {item.description}
                    </Text>
                )}

                <TouchableOpacity
                    style={styles.acceptBtn}
                    onPress={() => handleAccept(item.id)}
                >
                    <CheckCircle color={theme.colors.background} size={18} />
                    <Text style={styles.acceptBtnText}>Accept & Help</Text>
                </TouchableOpacity>
            </View>
        );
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
                <Text style={styles.headerTitle}>Nearby Alerts</Text>
                <View style={styles.placeholder} />
            </View>

            {/* Stats */}
            <View style={styles.statsBar}>
                <Text style={styles.statsText}>
                    {alerts.length} active alert{alerts.length !== 1 ? 's' : ''} within 100 miles
                </Text>
            </View>

            {/* Alert List */}
            <FlatList
                data={alerts}
                renderItem={renderAlert}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={theme.colors.primary}
                    />
                }
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <CheckCircle color="rgba(255,255,255,0.3)" size={48} />
                        <Text style={styles.emptyText}>No active alerts nearby</Text>
                        <Text style={styles.emptySubtext}>
                            Pull down to refresh
                        </Text>
                    </View>
                }
            />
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
    statsBar: {
        paddingHorizontal: 20,
        paddingBottom: 10,
    },
    statsText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 13,
    },
    list: {
        padding: 20,
        paddingTop: 10,
    },
    alertCard: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    alertHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: 'rgba(46, 204, 113, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    alertInfo: {
        flex: 1,
    },
    alertType: {
        color: theme.colors.text,
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    distanceText: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 13,
        marginRight: 10,
    },
    timeText: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 13,
    },
    description: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 14,
        marginBottom: 12,
        lineHeight: 20,
    },
    acceptBtn: {
        backgroundColor: theme.colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 10,
        gap: 8,
    },
    acceptBtnText: {
        color: theme.colors.background,
        fontSize: 15,
        fontWeight: '600',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 60,
    },
    emptyText: {
        color: theme.colors.text,
        fontSize: 16,
        fontWeight: '500',
        marginTop: 16,
    },
    emptySubtext: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 14,
        marginTop: 6,
    },
});
