import React, { useState } from 'react';
import { TouchableOpacity, Text, Modal, View, StyleSheet } from 'react-native';
import * as Linking from 'expo-linking';
import * as Location from 'expo-location';
import { theme } from '../theme';

export const SOSButton = () => {
    const [modalVisible, setModalVisible] = useState(false);
    const [location, setLocation] = useState<{ lat: number, long: number } | null>(null);

    const handleLongPress = async () => {
        try {
            const { coords } = await Location.getCurrentPositionAsync({});
            setLocation({ lat: coords.latitude, long: coords.longitude });
            setModalVisible(true);
            Linking.openURL('tel:111');
        } catch (error) {
            console.error('Error getting location or dialing', error);
        }
    };

    return (
        <>
            <TouchableOpacity
                testID="sos-button"
                style={styles.button}
                onLongPress={handleLongPress}
                delayLongPress={3000}
            >
                <Text style={styles.text}>SOS</Text>
            </TouchableOpacity>

            <Modal visible={modalVisible} transparent={true}>
                <View style={styles.modal}>
                    <Text style={styles.modalTitle}>YOUR LOCATION</Text>
                    {location && (
                        <Text style={styles.coords}>
                            {location.lat.toFixed(6)}, {location.long.toFixed(6)}
                        </Text>
                    )}
                    <TouchableOpacity onPress={() => setModalVisible(false)}>
                        <Text style={styles.close}>Close</Text>
                    </TouchableOpacity>
                </View>
            </Modal>
        </>
    );
};

const styles = StyleSheet.create({
    button: {
        backgroundColor: theme.colors.error,
        padding: 15,
        borderRadius: 50,
        alignItems: 'center',
        justifyContent: 'center',
        width: 60,
        height: 60,
    },
    text: {
        color: theme.colors.text,
        fontWeight: 'bold',
    },
    modal: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.9)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalTitle: {
        color: theme.colors.error,
        fontSize: 30,
        fontWeight: 'bold',
    },
    coords: {
        color: theme.colors.text,
        fontSize: 24,
        marginTop: 20,
    },
    close: {
        color: theme.colors.text,
        marginTop: 40,
    }
});
