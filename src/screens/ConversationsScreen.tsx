import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    RefreshControl
} from 'react-native';
import {
    ChevronLeft,
    MessageSquare,
    ChevronRight,
    Clock,
    ShieldCheck
} from 'lucide-react-native';
import { theme } from '../theme';
import {
    Conversation,
    getMyConversations,
    subscribeToConversations
} from '../services/messaging';

export const ConversationsScreen = ({ navigation }: any) => {
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        loadConversations();

        const subscription = subscribeToConversations(() => {
            loadConversations();
        });

        return () => {
            subscription.unsubscribe();
        };
    }, []);

    const loadConversations = async () => {
        try {
            const data = await getMyConversations();
            setConversations(data);
        } catch (e) {
            console.log('Error loading conversations:', e);
            // Mock data for demo
            setConversations([
                {
                    id: '1',
                    alert_id: 'alert1',
                    requester_id: 'user1',
                    responder_id: 'user2',
                    last_message: 'I\'m on my way! Should be there in 10 minutes.',
                    last_message_at: new Date().toISOString(),
                    unread_count: 2,
                    created_at: new Date().toISOString(),
                    other_user: {
                        id: 'user2',
                        name: 'John D.',
                        verified: true
                    }
                },
                {
                    id: '2',
                    alert_id: 'alert2',
                    requester_id: 'user3',
                    responder_id: 'user1',
                    last_message: 'Thanks for the help with the flat tyre!',
                    last_message_at: new Date(Date.now() - 86400000).toISOString(),
                    unread_count: 0,
                    created_at: new Date().toISOString(),
                    other_user: {
                        id: 'user3',
                        name: 'Sarah M.',
                        verified: false
                    }
                }
            ]);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadConversations();
        setRefreshing(false);
    };

    const formatTime = (dateString?: string) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m`;
        const diffHours = Math.floor(diffMins / 60);
        if (diffHours < 24) return `${diffHours}h`;
        return `${Math.floor(diffHours / 24)}d`;
    };

    const renderConversation = ({ item }: { item: Conversation }) => (
        <TouchableOpacity
            style={styles.conversationCard}
            onPress={() => navigation.navigate('Chat', {
                conversationId: item.id,
                otherUser: item.other_user
            })}
            activeOpacity={0.7}
        >
            <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                    {item.other_user?.name?.[0] || 'U'}
                </Text>
                {item.other_user?.verified && (
                    <View style={styles.verifiedBadge}>
                        <ShieldCheck color="#fff" size={10} />
                    </View>
                )}
            </View>

            <View style={styles.conversationContent}>
                <View style={styles.conversationHeader}>
                    <Text style={styles.userName}>
                        {item.other_user?.name || 'Unknown User'}
                    </Text>
                    <View style={styles.timeContainer}>
                        <Clock color="rgba(255,255,255,0.4)" size={12} />
                        <Text style={styles.timeText}>
                            {formatTime(item.last_message_at)}
                        </Text>
                    </View>
                </View>
                <Text
                    style={[
                        styles.lastMessage,
                        item.unread_count > 0 && styles.unreadMessage
                    ]}
                    numberOfLines={1}
                >
                    {item.last_message || 'No messages yet'}
                </Text>
            </View>

            <View style={styles.rightSection}>
                {item.unread_count > 0 && (
                    <View style={styles.unreadBadge}>
                        <Text style={styles.unreadText}>{item.unread_count}</Text>
                    </View>
                )}
                <ChevronRight color="rgba(255,255,255,0.3)" size={20} />
            </View>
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
                <Text style={styles.headerTitle}>Messages</Text>
                <View style={styles.placeholder} />
            </View>

            <FlatList
                data={conversations}
                renderItem={renderConversation}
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
                        <MessageSquare color="rgba(255,255,255,0.3)" size={48} />
                        <Text style={styles.emptyText}>No conversations yet</Text>
                        <Text style={styles.emptySubtext}>
                            Start helping others to connect!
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
    list: {
        padding: 20,
    },
    conversationCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 14,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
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
    conversationContent: {
        flex: 1,
    },
    conversationHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    userName: {
        color: theme.colors.text,
        fontSize: 15,
        fontWeight: '600',
    },
    timeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    timeText: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 12,
    },
    lastMessage: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 14,
    },
    unreadMessage: {
        color: theme.colors.text,
        fontWeight: '500',
    },
    rightSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    unreadBadge: {
        backgroundColor: theme.colors.primary,
        width: 22,
        height: 22,
        borderRadius: 11,
        alignItems: 'center',
        justifyContent: 'center',
    },
    unreadText: {
        color: theme.colors.background,
        fontSize: 12,
        fontWeight: '700',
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
