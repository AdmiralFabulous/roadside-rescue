import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ChevronRight, Car, Battery, Fuel, MessageSquare } from 'lucide-react-native';
import { theme } from '../theme';

interface HelpRequestCardProps {
    type: 'flat_tyre' | 'dead_battery' | 'out_of_petrol' | 'custom';
    title: string;
    description: string;
    onPress: () => void;
}

const iconMap = {
    flat_tyre: Car,
    dead_battery: Battery,
    out_of_petrol: Fuel,
    custom: MessageSquare,
};

export const HelpRequestCard: React.FC<HelpRequestCardProps> = ({
    type,
    title,
    description,
    onPress,
}) => {
    const Icon = iconMap[type];

    return (
        <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
            <View style={styles.iconContainer}>
                <Icon color={theme.colors.text} size={24} />
            </View>
            <View style={styles.content}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.description} numberOfLines={2}>
                    {description}
                </Text>
            </View>
            <ChevronRight color={theme.colors.text} size={20} style={styles.arrow} />
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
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
    content: {
        flex: 1,
    },
    title: {
        color: theme.colors.text,
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
    },
    description: {
        color: 'rgba(255, 255, 255, 0.6)',
        fontSize: 13,
        lineHeight: 18,
    },
    arrow: {
        opacity: 0.5,
    },
});
