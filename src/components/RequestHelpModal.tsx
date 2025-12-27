import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, ScrollView } from 'react-native';
import { Car, Battery, Fuel, MessageSquare, X, ChevronRight } from 'lucide-react-native';
import { theme } from '../theme';

interface RequestHelpModalProps {
    visible: boolean;
    onClose: () => void;
    onRequest: (type: string) => void;
}

const options = [
    {
        id: 'flat_tyre',
        label: 'Flat Tyre',
        description: 'Get roadside assistance for flat tyre',
        icon: Car
    },
    {
        id: 'dead_battery',
        label: 'Dead Battery',
        description: 'Get roadside assistance for dead battery',
        icon: Battery
    },
    {
        id: 'out_of_petrol',
        label: 'Out of Petrol',
        description: 'Get help with fuel delivery',
        icon: Fuel
    },
    {
        id: 'custom',
        label: 'Custom Request',
        description: 'Send a custom help request',
        icon: MessageSquare
    },
];

export const RequestHelpModal: React.FC<RequestHelpModalProps> = ({ visible, onClose, onRequest }) => {
    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.container}>
                    {/* Handle */}
                    <View style={styles.handleContainer}>
                        <View style={styles.handle} />
                    </View>

                    {/* Header */}
                    <View style={styles.header}>
                        <View>
                            <Text style={styles.title}>Alert</Text>
                            <Text style={styles.subtitle}>
                                Request roadside assistance from nearby helpers
                            </Text>
                        </View>
                        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                            <X color={theme.colors.text} size={20} />
                        </TouchableOpacity>
                    </View>

                    {/* Cards */}
                    <ScrollView
                        style={styles.cardList}
                        showsVerticalScrollIndicator={false}
                    >
                        {options.map((option) => (
                            <TouchableOpacity
                                key={option.id}
                                style={styles.card}
                                onPress={() => onRequest(option.id)}
                                activeOpacity={0.7}
                            >
                                <View style={styles.iconContainer}>
                                    <option.icon color={theme.colors.text} size={22} />
                                </View>
                                <View style={styles.cardContent}>
                                    <Text style={styles.cardTitle}>{option.label}</Text>
                                    <Text style={styles.cardDescription}>
                                        {option.description}
                                    </Text>
                                </View>
                                <ChevronRight color="rgba(255,255,255,0.4)" size={20} />
                            </TouchableOpacity>
                        ))}
                    </ScrollView>

                    {/* Request Button */}
                    <TouchableOpacity
                        style={styles.requestBtn}
                        onPress={() => onRequest('custom')}
                    >
                        <Text style={styles.requestBtnText}>Request Help</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    container: {
        backgroundColor: theme.colors.background,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        paddingHorizontal: 20,
        paddingBottom: 40,
        maxHeight: '85%',
    },
    handleContainer: {
        alignItems: 'center',
        paddingVertical: 12,
    },
    handle: {
        width: 40,
        height: 4,
        backgroundColor: 'rgba(255,255,255,0.3)',
        borderRadius: 2,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    title: {
        color: theme.colors.text,
        fontSize: 22,
        fontWeight: '700',
        marginBottom: 4,
    },
    subtitle: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 13,
        maxWidth: 260,
    },
    closeBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardList: {
        marginBottom: 20,
    },
    card: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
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
    cardContent: {
        flex: 1,
    },
    cardTitle: {
        color: theme.colors.text,
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 3,
    },
    cardDescription: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 13,
    },
    requestBtn: {
        backgroundColor: theme.colors.secondary,
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    requestBtnText: {
        color: theme.colors.text,
        fontSize: 16,
        fontWeight: '600',
    },
});
