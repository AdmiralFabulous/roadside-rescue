import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { CircleDot, BatteryWarning, Fuel, MessageSquarePlus, X } from 'lucide-react-native';
import { theme } from '../theme';

interface RequestHelpModalProps {
    visible: boolean;
    onClose: () => void;
    onRequest: (type: string) => void;
}

export const RequestHelpModal: React.FC<RequestHelpModalProps> = ({ visible, onClose, onRequest }) => {
    const options = [
        { id: 'flat_tyre', label: 'Flat Tyre', icon: CircleDot },
        { id: 'dead_battery', label: 'Dead Battery', icon: BatteryWarning },
        { id: 'out_of_petrol', label: 'Out of Petrol', icon: Fuel },
        { id: 'custom', label: 'Other', icon: MessageSquarePlus },
    ];

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.container}>
                    <View style={styles.header}>
                        <Text style={styles.title}>What do you need?</Text>
                        <TouchableOpacity onPress={onClose}>
                            <X color={theme.colors.text} size={24} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.grid}>
                        {options.map((option) => (
                            <TouchableOpacity
                                key={option.id}
                                style={styles.card}
                                onPress={() => onRequest(option.id)}
                            >
                                <option.icon color={theme.colors.text} size={32} />
                                <Text style={styles.cardText}>{option.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    container: {
        backgroundColor: theme.colors.background,
        borderTopLeftRadius: theme.borderRadius.xl,
        borderTopRightRadius: theme.borderRadius.xl,
        padding: theme.spacing.l,
        minHeight: 300,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: theme.spacing.l,
    },
    title: {
        color: theme.colors.text,
        fontSize: 20,
        fontWeight: 'bold',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: theme.spacing.m,
    },
    card: {
        backgroundColor: theme.colors.secondary,
        width: '47%',
        aspectRatio: 1,
        borderRadius: theme.borderRadius.m,
        justifyContent: 'center',
        alignItems: 'center',
        gap: theme.spacing.s,
    },
    cardText: {
        color: theme.colors.text,
        fontWeight: '600',
    },
});
