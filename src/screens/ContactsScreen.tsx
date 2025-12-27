import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Alert,
    TextInput
} from 'react-native';
import {
    ChevronLeft,
    UserPlus,
    ShieldCheck,
    Phone,
    MessageSquare,
    Trash2,
    Search,
    Star
} from 'lucide-react-native';
import { theme } from '../theme';
import { supabase } from '../services/supabase';

interface Contact {
    id: string;
    name: string;
    verified: boolean;
    reputation: number;
    helps_given: number;
    added_at: string;
}

export const ContactsScreen = ({ navigation }: any) => {
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        loadContacts();
    }, []);

    const loadContacts = async () => {
        // Mock contacts for demo
        setContacts([
            {
                id: '1',
                name: 'John Davidson',
                verified: true,
                reputation: 95,
                helps_given: 28,
                added_at: new Date().toISOString()
            },
            {
                id: '2',
                name: 'Sarah Mitchell',
                verified: true,
                reputation: 87,
                helps_given: 15,
                added_at: new Date().toISOString()
            },
            {
                id: '3',
                name: 'Mike Thompson',
                verified: false,
                reputation: 72,
                helps_given: 8,
                added_at: new Date().toISOString()
            }
        ]);
    };

    const handleRemoveContact = (contactId: string, name: string) => {
        Alert.alert(
            'Remove Contact',
            `Are you sure you want to remove ${name}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: () => {
                        setContacts(prev => prev.filter(c => c.id !== contactId));
                    }
                }
            ]
        );
    };

    const handleMessage = (contact: Contact) => {
        navigation.navigate('Chat', {
            conversationId: `contact-${contact.id}`,
            otherUser: {
                id: contact.id,
                name: contact.name,
                verified: contact.verified
            }
        });
    };

    const filteredContacts = contacts.filter(c =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const renderContact = ({ item }: { item: Contact }) => (
        <View style={styles.contactCard}>
            <View style={styles.contactInfo}>
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{item.name[0]}</Text>
                    {item.verified && (
                        <View style={styles.verifiedBadge}>
                            <ShieldCheck color="#fff" size={10} />
                        </View>
                    )}
                </View>
                <View style={styles.contactDetails}>
                    <Text style={styles.contactName}>{item.name}</Text>
                    <View style={styles.statsRow}>
                        <Star color="#FFD700" size={12} fill="#FFD700" />
                        <Text style={styles.statText}>{item.reputation}</Text>
                        <Text style={styles.statDivider}>•</Text>
                        <Text style={styles.statText}>{item.helps_given} helps</Text>
                    </View>
                </View>
            </View>

            <View style={styles.actions}>
                <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => handleMessage(item)}
                >
                    <MessageSquare color={theme.colors.primary} size={18} />
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.actionBtn, styles.deleteBtn]}
                    onPress={() => handleRemoveContact(item.id, item.name)}
                >
                    <Trash2 color={theme.colors.error} size={18} />
                </TouchableOpacity>
            </View>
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
                <Text style={styles.headerTitle}>Contacts</Text>
                <TouchableOpacity style={styles.addButton}>
                    <UserPlus color={theme.colors.text} size={20} />
                </TouchableOpacity>
            </View>

            {/* Search */}
            <View style={styles.searchContainer}>
                <Search color="rgba(255,255,255,0.4)" size={18} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search contacts..."
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>

            {/* Contacts List */}
            <FlatList
                data={filteredContacts}
                renderItem={renderContact}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <UserPlus color="rgba(255,255,255,0.3)" size={48} />
                        <Text style={styles.emptyText}>No contacts yet</Text>
                        <Text style={styles.emptySubtext}>
                            Add helpers you've connected with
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
    addButton: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        marginHorizontal: 20,
        marginBottom: 16,
        borderRadius: 12,
        paddingHorizontal: 14,
        gap: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    searchInput: {
        flex: 1,
        color: theme.colors.text,
        paddingVertical: 12,
        fontSize: 15,
    },
    list: {
        padding: 20,
        paddingTop: 0,
    },
    contactCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 14,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    contactInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: theme.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    avatarText: {
        color: theme.colors.background,
        fontSize: 18,
        fontWeight: '600',
    },
    verifiedBadge: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        backgroundColor: theme.colors.primary,
        width: 18,
        height: 18,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: theme.colors.background,
    },
    contactDetails: {
        flex: 1,
    },
    contactName: {
        color: theme.colors.text,
        fontSize: 15,
        fontWeight: '600',
        marginBottom: 4,
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    statText: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 12,
    },
    statDivider: {
        color: 'rgba(255,255,255,0.3)',
        marginHorizontal: 4,
    },
    actions: {
        flexDirection: 'row',
        gap: 8,
    },
    actionBtn: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: 'rgba(46, 204, 113, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    deleteBtn: {
        backgroundColor: 'rgba(231, 76, 60, 0.15)',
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
