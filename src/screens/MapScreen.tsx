import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, Text } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT, Circle } from 'react-native-maps';
import * as Location from 'expo-location';
import { Locate, Plus, Wifi } from 'lucide-react-native';
import { theme, mapStyle } from '../theme';
import { SOSButton } from '../components/SOSButton';
import { RequestHelpModal } from '../components/RequestHelpModal';
import { createAlert, fetchNearbyAlerts } from '../services/alerts';
import { logConnectivity } from '../services/connectivity';

export const MapScreen = () => {
    const [location, setLocation] = useState<Location.LocationObject | null>(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [alerts, setAlerts] = useState<any[]>([]);
    const [signals, setSignals] = useState<any[]>([]);

    useEffect(() => {
        (async () => {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission to access location was denied');
                return;
            }

            let location = await Location.getCurrentPositionAsync({});
            setLocation(location);

            // Initial load of nearby alerts
            loadAlerts(location.coords.latitude, location.coords.longitude);
        })();
    }, []);

    const loadAlerts = async (lat: number, long: number) => {
        try {
            const data = await fetchNearbyAlerts(lat, long);
            if (data) setAlerts(data);
        } catch (e) {
            console.log('Error fetching alerts', e);
        }
    };

    const handleRequestHelp = async (type: string) => {
        if (!location) return;
        try {
            await createAlert(type, location.coords.latitude, location.coords.longitude);
            setModalVisible(false);
            Alert.alert('Help Requested', 'Responders in 100 miles have been notified.');
            loadAlerts(location.coords.latitude, location.coords.longitude); // Refresh
        } catch (e) {
            Alert.alert('Error', 'Could not send alert.');
        }
    };

    const handleLogSignal = async () => {
        if (!location) return;
        try {
            const log = {
                networkType: 'wifi', // Mocked for MVP
                ssid: 'Public WiFi',
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
                signalStrength: -70
            };
            await logConnectivity(log);
            setSignals(prev => [...prev, log]); // Optimistic update
            Alert.alert('Signal Logged', 'You earned +10 Reputation Points!');
        } catch (e) {
            console.log('Error logging signal', e);
        }
    };

    const centerMap = async () => {
        if (location) {
            // Logic to animate map to user would go here if we had a ref
        }
    };

    return (
        <View style={styles.container}>
            <MapView
                style={styles.map}
                customMapStyle={mapStyle}
                provider={PROVIDER_DEFAULT}
                region={location ? {
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                    latitudeDelta: 0.0922,
                    longitudeDelta: 0.0421,
                } : undefined}
            >
                {/* User Location Marker (if not using showsUserLocation) */}
                {location && (
                    <Marker
                        coordinate={{
                            latitude: location.coords.latitude,
                            longitude: location.coords.longitude,
                        }}
                        title="You"
                        pinColor={theme.colors.primary}
                    />
                )}

                {/* Alerts */}
                {alerts.map((alert) => (
                    <Marker
                        key={alert.id}
                        coordinate={{
                            latitude: alert.location.coordinates[1],
                            longitude: alert.location.coordinates[0],
                        }}
                        pinColor={theme.colors.error}
                        title={alert.type}
                        description={alert.description}
                    />
                ))}

                {/* Signal Logs (Visualized as small green circles) */}
                {signals.map((signal, index) => (
                    <Circle
                        key={index}
                        center={{ latitude: signal.latitude, longitude: signal.longitude }}
                        radius={100}
                        fillColor="rgba(46, 204, 113, 0.3)"
                        strokeColor="rgba(46, 204, 113, 0.8)"
                    />
                ))}
            </MapView>

            {/* Header Area */}
            <View style={styles.header}>
                <SOSButton />
                <TouchableOpacity style={styles.signalBtn} onPress={handleLogSignal}>
                    <Wifi color={theme.colors.text} size={24} />
                </TouchableOpacity>
            </View>

            {/* FABs */}
            <View style={styles.controls}>
                <TouchableOpacity style={styles.fab} onPress={centerMap}>
                    <Locate color={theme.colors.background} size={24} />
                </TouchableOpacity>

                <TouchableOpacity style={[styles.fab, styles.mainFab]} onPress={() => setModalVisible(true)}>
                    <Plus color={theme.colors.background} size={32} />
                    <Text style={styles.fabText}>REQUEST HELP</Text>
                </TouchableOpacity>
            </View>

            <RequestHelpModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                onRequest={handleRequestHelp}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    map: {
        width: '100%',
        height: '100%',
    },
    header: {
        position: 'absolute',
        top: 50,
        left: 20,
        right: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    signalBtn: {
        backgroundColor: theme.colors.secondary,
        padding: 12,
        borderRadius: 50,
        alignItems: 'center',
        justifyContent: 'center',
    },
    controls: {
        position: 'absolute',
        bottom: 40,
        right: 20,
        alignItems: 'flex-end',
        gap: 16,
    },
    fab: {
        backgroundColor: theme.colors.primary,
        width: 50,
        height: 50,
        borderRadius: 25,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    mainFab: {
        width: 'auto',
        paddingHorizontal: 20,
        flexDirection: 'row',
        gap: 8,
    },
    fabText: {
        color: theme.colors.background,
        fontWeight: 'bold',
    }
});
