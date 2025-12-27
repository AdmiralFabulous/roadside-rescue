import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, Text, Dimensions } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT, Circle } from 'react-native-maps';
import * as Location from 'expo-location';
import { Locate, Menu, MapPin } from 'lucide-react-native';
import { theme, mapStyle } from '../theme';
import { SOSButton } from '../components/SOSButton';
import { RequestHelpModal } from '../components/RequestHelpModal';
import { createAlert, fetchNearbyAlerts } from '../services/alerts';
import { logConnectivity } from '../services/connectivity';

const RANGE_MILES = 100;
const RANGE_METERS = RANGE_MILES * 1609.34; // 100 miles in meters

export const MapScreen = ({ navigation }: any) => {
    const [location, setLocation] = useState<Location.LocationObject | null>(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [alerts, setAlerts] = useState<any[]>([]);
    const mapRef = useRef<MapView>(null);

    useEffect(() => {
        (async () => {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission to access location was denied');
                return;
            }

            let location = await Location.getCurrentPositionAsync({});
            setLocation(location);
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
            loadAlerts(location.coords.latitude, location.coords.longitude);
        } catch (e) {
            Alert.alert('Error', 'Could not send alert.');
        }
    };

    const handleLogSignal = async () => {
        if (!location) return;
        try {
            const log = {
                networkType: 'wifi',
                ssid: 'Public WiFi',
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
                signalStrength: -70
            };
            await logConnectivity(log);
            Alert.alert('Signal Logged', 'You earned +10 Reputation Points!');
        } catch (e) {
            console.log('Error logging signal', e);
        }
    };

    const centerMap = async () => {
        // If no location, try to get it again
        if (!location) {
            try {
                let { status } = await Location.requestForegroundPermissionsAsync();
                if (status !== 'granted') {
                    Alert.alert('Location Permission', 'Please enable location permissions to use this feature');
                    return;
                }
                let newLocation = await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.Balanced
                });
                setLocation(newLocation);
                if (mapRef.current) {
                    mapRef.current.animateToRegion({
                        latitude: newLocation.coords.latitude,
                        longitude: newLocation.coords.longitude,
                        latitudeDelta: 2.5,
                        longitudeDelta: 2.5,
                    }, 500);
                }
            } catch (e) {
                Alert.alert('Location Error', 'Could not get your current location. Please check GPS settings.');
            }
            return;
        }

        // Center on existing location
        if (mapRef.current) {
            mapRef.current.animateToRegion({
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
                latitudeDelta: 2.5,
                longitudeDelta: 2.5,
            }, 500);
        }
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.menuButton}
                    onPress={() => navigation?.navigate?.('Menu')}
                >
                    <Menu color={theme.colors.text} size={24} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Roadside Rescue</Text>
                <View style={styles.placeholder} />
            </View>

            {/* Map Container */}
            <View style={styles.mapContainer}>
                <MapView
                    ref={mapRef}
                    style={styles.map}
                    customMapStyle={mapStyle}
                    provider={PROVIDER_DEFAULT}
                    region={location ? {
                        latitude: location.coords.latitude,
                        longitude: location.coords.longitude,
                        latitudeDelta: 2.5,
                        longitudeDelta: 2.5,
                    } : undefined}
                >
                    {/* 100 Mile Range Circle */}
                    {location && (
                        <Circle
                            center={{
                                latitude: location.coords.latitude,
                                longitude: location.coords.longitude,
                            }}
                            radius={RANGE_METERS}
                            fillColor="rgba(46, 204, 113, 0.15)"
                            strokeColor="rgba(46, 204, 113, 0.6)"
                            strokeWidth={2}
                        />
                    )}

                    {/* User Location Marker */}
                    {location && (
                        <Marker
                            coordinate={{
                                latitude: location.coords.latitude,
                                longitude: location.coords.longitude,
                            }}
                            anchor={{ x: 0.5, y: 0.5 }}
                        >
                            <View style={styles.userMarker}>
                                <MapPin color="#fff" size={20} />
                            </View>
                        </Marker>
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
                </MapView>

                {/* Location Label */}
                {location && (
                    <View style={styles.locationLabel}>
                        <Text style={styles.locationLabelText}>Your Location</Text>
                    </View>
                )}

                {/* Range Indicator */}
                <View style={styles.rangeIndicator}>
                    <Text style={styles.rangeText}>{RANGE_MILES} mile</Text>
                </View>

                {/* Center Button */}
                <TouchableOpacity style={styles.centerButton} onPress={centerMap}>
                    <Locate color={theme.colors.primary} size={22} />
                </TouchableOpacity>
            </View>

            {/* Bottom Section */}
            <View style={styles.bottomSection}>
                <View style={styles.sosRow}>
                    <SOSButton />
                    <TouchableOpacity
                        style={styles.requestHelpBtn}
                        onPress={() => setModalVisible(true)}
                    >
                        <Text style={styles.requestHelpText}>Request Help</Text>
                    </TouchableOpacity>
                </View>
                <Text style={styles.tagline}>Reconnecting People</Text>
            </View>

            <RequestHelpModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                onRequest={handleRequestHelp}
            />
        </View>
    );
};

const { width } = Dimensions.get('window');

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
        backgroundColor: theme.colors.background,
    },
    menuButton: {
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
    mapContainer: {
        flex: 1,
        margin: 20,
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: theme.colors.secondary,
    },
    map: {
        width: '100%',
        height: '100%',
    },
    userMarker: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: theme.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 3,
        borderColor: '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 5,
    },
    locationLabel: {
        position: 'absolute',
        top: '35%',
        alignSelf: 'center',
        backgroundColor: theme.colors.background,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
    locationLabelText: {
        color: theme.colors.text,
        fontSize: 14,
        fontWeight: '500',
    },
    rangeIndicator: {
        position: 'absolute',
        bottom: 16,
        left: 16,
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
    },
    rangeText: {
        color: theme.colors.text,
        fontSize: 13,
        fontWeight: '500',
    },
    centerButton: {
        position: 'absolute',
        bottom: 16,
        right: 16,
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: theme.colors.background,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
    bottomSection: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    sosRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginBottom: 16,
    },
    requestHelpBtn: {
        flex: 1,
        backgroundColor: theme.colors.primary,
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    requestHelpText: {
        color: theme.colors.background,
        fontSize: 16,
        fontWeight: '600',
    },
    tagline: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 14,
        textAlign: 'center',
    },
});
