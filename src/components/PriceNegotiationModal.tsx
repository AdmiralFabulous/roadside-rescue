import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    Modal,
    Alert,
    ActivityIndicator
} from 'react-native';
import {
    X,
    DollarSign,
    Check,
    RefreshCw
} from 'lucide-react-native';
import { theme } from '../theme';
import {
    createPriceProposal,
    acceptPrice,
    rejectPrice,
    counterPrice,
    getPriceAgreement,
    PriceAgreement
} from '../services/payments';

interface Props {
    visible: boolean;
    onClose: () => void;
    alertId: string;
    requesterId: string;
    helperId: string;
    isRequester: boolean;
}

export const PriceNegotiationModal = ({
    visible,
    onClose,
    alertId,
    requesterId,
    helperId,
    isRequester
}: Props) => {
    const [price, setPrice] = useState('');
    const [notes, setNotes] = useState('');
    const [agreement, setAgreement] = useState<PriceAgreement | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (visible) {
            loadAgreement();
        }
    }, [visible]);

    const loadAgreement = async () => {
        const data = await getPriceAgreement(alertId);
        setAgreement(data);
    };

    const handlePropose = async () => {
        if (!price) {
            Alert.alert('Error', 'Please enter a price');
            return;
        }

        setLoading(true);
        try {
            await createPriceProposal(
                alertId,
                requesterId,
                helperId,
                parseFloat(price),
                notes || undefined
            );
            Alert.alert('Success', 'Price proposal sent');
            await loadAgreement();
        } catch (e: any) {
            Alert.alert('Error', e.message || 'Failed to send proposal');
        } finally {
            setLoading(false);
        }
    };

    const handleAccept = async () => {
        if (!agreement) return;

        setLoading(true);
        try {
            await acceptPrice(agreement.id, agreement.proposed_price);
            Alert.alert('Success', 'Price accepted!');
            await loadAgreement();
        } catch (e: any) {
            Alert.alert('Error', e.message || 'Failed to accept price');
        } finally {
            setLoading(false);
        }
    };

    const handleReject = async () => {
        if (!agreement) return;

        setLoading(true);
        try {
            await rejectPrice(agreement.id);
            Alert.alert('Rejected', 'Price proposal rejected');
            await loadAgreement();
        } catch (e: any) {
            Alert.alert('Error', e.message || 'Failed to reject');
        } finally {
            setLoading(false);
        }
    };

    const handleCounter = async () => {
        if (!agreement || !price) return;

        setLoading(true);
        try {
            await counterPrice(agreement.id, parseFloat(price), notes || undefined);
            Alert.alert('Sent', 'Counter offer sent');
            await loadAgreement();
        } catch (e: any) {
            Alert.alert('Error', e.message || 'Failed to counter');
        } finally {
            setLoading(false);
        }
    };

    const renderContent = () => {
        if (!agreement) {
            // No proposal yet - show proposal form
            return (
                <>
                    <Text style={styles.subtitle}>
                        Discuss costs for fuel, parts, or time
                    </Text>

                    <View style={styles.priceInputContainer}>
                        <DollarSign color={theme.colors.primary} size={24} />
                        <TextInput
                            style={styles.priceInput}
                            placeholder="0.00"
                            placeholderTextColor="rgba(255,255,255,0.4)"
                            value={price}
                            onChangeText={setPrice}
                            keyboardType="decimal-pad"
                        />
                        <Text style={styles.currency}>NZD</Text>
                    </View>

                    <TextInput
                        style={styles.notesInput}
                        placeholder="Notes (e.g., fuel cost, parts needed)"
                        placeholderTextColor="rgba(255,255,255,0.4)"
                        value={notes}
                        onChangeText={setNotes}
                        multiline
                    />

                    <TouchableOpacity
                        style={styles.proposeBtn}
                        onPress={handlePropose}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color={theme.colors.background} />
                        ) : (
                            <Text style={styles.proposeBtnText}>Send Proposal</Text>
                        )}
                    </TouchableOpacity>
                </>
            );
        }

        // Show current proposal
        return (
            <>
                <View style={styles.proposalCard}>
                    <Text style={styles.proposalLabel}>
                        {agreement.status === 'accepted' ? 'Agreed Price' : 'Proposed Price'}
                    </Text>
                    <Text style={styles.proposalPrice}>
                        ${agreement.proposed_price.toFixed(2)}
                    </Text>
                    <View style={[styles.statusBadge,
                    agreement.status === 'accepted' && styles.acceptedBadge,
                    agreement.status === 'rejected' && styles.rejectedBadge
                    ]}>
                        <Text style={styles.statusText}>{agreement.status.toUpperCase()}</Text>
                    </View>
                    {agreement.notes && (
                        <Text style={styles.proposalNotes}>{agreement.notes}</Text>
                    )}
                </View>

                {agreement.status === 'pending' && !isRequester && (
                    <View style={styles.actionButtons}>
                        <TouchableOpacity
                            style={styles.acceptBtn}
                            onPress={handleAccept}
                            disabled={loading}
                        >
                            <Check color={theme.colors.background} size={18} />
                            <Text style={styles.acceptBtnText}>Accept</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.counterBtn}
                            onPress={() => setAgreement(null)}
                            disabled={loading}
                        >
                            <RefreshCw color={theme.colors.primary} size={18} />
                            <Text style={styles.counterBtnText}>Counter</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.rejectBtn}
                            onPress={handleReject}
                            disabled={loading}
                        >
                            <X color="#e74c3c" size={18} />
                        </TouchableOpacity>
                    </View>
                )}
            </>
        );
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.content}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Price Agreement</Text>
                        <TouchableOpacity onPress={onClose}>
                            <X color={theme.colors.text} size={24} />
                        </TouchableOpacity>
                    </View>

                    {renderContent()}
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
    content: {
        backgroundColor: theme.colors.background,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        padding: 24,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        color: theme.colors.text,
        fontSize: 20,
        fontWeight: '700',
    },
    subtitle: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 14,
        marginBottom: 20,
    },
    priceInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    priceInput: {
        flex: 1,
        color: theme.colors.text,
        fontSize: 32,
        fontWeight: '700',
        marginLeft: 8,
    },
    currency: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 16,
    },
    notesInput: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 12,
        padding: 14,
        color: theme.colors.text,
        fontSize: 14,
        height: 80,
        textAlignVertical: 'top',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        marginBottom: 20,
    },
    proposeBtn: {
        backgroundColor: theme.colors.primary,
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    proposeBtnText: {
        color: theme.colors.background,
        fontSize: 16,
        fontWeight: '600',
    },
    proposalCard: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 20,
        alignItems: 'center',
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    proposalLabel: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 13,
        marginBottom: 4,
    },
    proposalPrice: {
        color: theme.colors.text,
        fontSize: 40,
        fontWeight: '700',
    },
    statusBadge: {
        backgroundColor: 'rgba(255,255,255,0.1)',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 8,
        marginTop: 8,
    },
    acceptedBadge: {
        backgroundColor: 'rgba(46, 204, 113, 0.2)',
    },
    rejectedBadge: {
        backgroundColor: 'rgba(231, 76, 60, 0.2)',
    },
    statusText: {
        color: theme.colors.text,
        fontSize: 12,
        fontWeight: '600',
    },
    proposalNotes: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 13,
        marginTop: 12,
        textAlign: 'center',
    },
    actionButtons: {
        flexDirection: 'row',
        gap: 8,
    },
    acceptBtn: {
        flex: 1,
        backgroundColor: theme.colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 12,
        gap: 6,
    },
    acceptBtnText: {
        color: theme.colors.background,
        fontSize: 15,
        fontWeight: '600',
    },
    counterBtn: {
        flex: 1,
        backgroundColor: 'rgba(46, 204, 113, 0.15)',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 12,
        gap: 6,
    },
    counterBtnText: {
        color: theme.colors.primary,
        fontSize: 15,
        fontWeight: '600',
    },
    rejectBtn: {
        width: 52,
        backgroundColor: 'rgba(231, 76, 60, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
    },
});
