import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    TextInput,
    Image,
    ActivityIndicator
} from 'react-native';
import {
    ChevronLeft,
    Search,
    MapPin,
    Star,
    ShieldCheck,
    MessageSquare
} from 'lucide-react-native';
import { theme } from '../theme';
import { findNearbyUsers, UserProfile } from '../services/auth';

export const NearbyUsersScreen = ({ navigation }: any) => {
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = async () => {
        try {
            // TODO: Get actual user location
            const data = await findNearbyUsers(-36.8485, 174.7633);
            setUsers(data);
        } catch (e) {
            console.log('Error loading users:', e);
            // Mock data for demo
            setUsers([
                {
                    id: '1',
                    email: 'john@example.com',
                    name: 'John Davidson',
                    verified: true,
                    reputation: 95,
                    helps_given: 28,
                    helps_received: 4,
                    avatar_url: undefined
                },
                {
                    id: '2',
                    email: 'sarah@example.com',
                    name: 'Sarah Mitchell',
                    verified: true,
                    reputation: 87,
                    helps_given: 15,
                    helps_received: 3,
                    avatar_url: undefined
                },
                {
                    id: '3',
                    email: 'mike@example.com',
                    name: 'Mike Thompson',
                    verified: false,
                    reputation: 72,
                    helps_given: 8,
                    helps_received: 2,
                    avatar_url: undefined
                }
            ]);
        } finally {
            setLoading(false);
        }
    };

    const handleMessage = (user: UserProfile) => {
        navigation.navigate('Chat', {
            conversationId: `user-${user.id}`,
            otherUser: {
                id: user.id,
                name: user.name,
                verified: user.verified
            }
        });
    };

    const filteredUsers = users.filter(u =>
        u.name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const renderUser = ({ item }: { item: UserProfile }) => (
        <TouchableOpacity
            style={styles.userCard}
            onPress={() => navigation.navigate('UserDetail', { userId: item.id })}
        >
            <View style={styles.userInfo}>
                {item.avatar_url ? (
                    <Image source={{ uri: item.avatar_url }} style={styles.avatar} />
                ) : (
                    <View style={styles.avatarPlaceholder}>
                        <Text style={styles.avatarText}>{item.name?.[0] || 'U'}</Text>
                    </View>
                )}

                <View style={styles.userDetails}>
                    <View style={styles.nameRow}>
                        <Text style={styles.userName}>{item.name}</Text>
                        {item.verified && (
                            <ShieldCheck color={theme.colors.primary} size={14} />
                        )}
                    </View>

                    <View style={styles.statsRow}>
                        <Star color="#FFD700" size={12} fill="#FFD700" />
                        <Text style={styles.statText}>{item.reputation}</Text>
                        <Text style={styles.statDivider}>•</Text>
                        <Text style={styles.statText}>{item.helps_given} helps given</Text>
                    </View>

                    <View style={styles.distanceRow}>
                        <MapPin color="rgba(255,255,255,0.4)" size={12} />
                        <Text style={styles.distanceText}>~5 km away</Text>
                    </View>
                </View>
            </View>

            <TouchableOpacity
                style={styles.messageBtn}
                onPress={() => handleMessage(item)}
            >
                <MessageSquare color={theme.colors.primary} size={18} />
            </TouchableOpacity>
        </TouchableOpacity>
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
                <Text style={styles.headerTitle}>Nearby Helpers</Text>
                <View style={styles.placeholder} />
            </View>

            {/* Search */}
            <View style={styles.searchContainer}>
                <Search color="rgba(255,255,255,0.4)" size={18} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search helpers..."
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>

            {/* Users List */}
            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={theme.colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={filteredUsers}
                    renderItem={renderUser}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <MapPin color="rgba(255,255,255,0.3)" size={48} />
                            <Text style={styles.emptyText}>No helpers nearby</Text>
                            <Text style={styles.emptySubtext}>
                                Try expanding your search area
                            </Text>
                        </View>
                    }
                />
            )}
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
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    list: {
        padding: 20,
        paddingTop: 0,
    },
    userCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 14,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    avatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
        marginRight: 14,
    },
    avatarPlaceholder: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: theme.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    avatarText: {
        color: theme.colors.background,
        fontSize: 20,
        fontWeight: '600',
    },
    userDetails: {
        flex: 1,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 4,
    },
    userName: {
        color: theme.colors.text,
        fontSize: 16,
        fontWeight: '600',
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 4,
    },
    statText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 12,
    },
    statDivider: {
        color: 'rgba(255,255,255,0.3)',
        marginHorizontal: 4,
    },
    distanceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    distanceText: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 12,
    },
    messageBtn: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: 'rgba(46, 204, 113, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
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
