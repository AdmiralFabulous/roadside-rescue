import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    TextInput,
    KeyboardAvoidingView,
    Platform
} from 'react-native';
import {
    ChevronLeft,
    Send,
    ShieldCheck,
    Phone,
    Video
} from 'lucide-react-native';
import { theme } from '../theme';
import {
    Message,
    getMessages,
    sendMessage,
    subscribeToMessages,
    markMessagesAsRead,
    getUserId
} from '../services/messaging';

export const ChatScreen = ({ route, navigation }: any) => {
    const { conversationId, otherUser } = route?.params || {};
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputText, setInputText] = useState('');
    const [userId, setUserId] = useState<string>('');
    const flatListRef = useRef<FlatList>(null);

    useEffect(() => {
        initChat();

        const subscription = subscribeToMessages(conversationId, (newMessage: Message) => {
            setMessages(prev => [...prev, newMessage]);
            scrollToBottom();
        });

        return () => {
            subscription.unsubscribe();
        };
    }, []);

    const initChat = async () => {
        const id = await getUserId();
        setUserId(id);
        await loadMessages();
        markMessagesAsRead(conversationId);
    };

    const loadMessages = async () => {
        try {
            const data = await getMessages(conversationId);
            setMessages(data);
            scrollToBottom();
        } catch (e) {
            console.log('Error loading messages:', e);
            setMessages([
                {
                    id: '1',
                    conversation_id: conversationId,
                    sender_id: 'other',
                    content: "Hi! I saw your alert. I'm nearby and can help!",
                    created_at: new Date(Date.now() - 300000).toISOString(),
                    read: true
                },
                {
                    id: '2',
                    conversation_id: conversationId,
                    sender_id: 'me',
                    content: "That would be amazing! I'm on Highway 1, near the rest stop.",
                    created_at: new Date(Date.now() - 240000).toISOString(),
                    read: true
                },
                {
                    id: '3',
                    conversation_id: conversationId,
                    sender_id: 'other',
                    content: "I'm on my way! Should be there in 10 minutes.",
                    created_at: new Date(Date.now() - 180000).toISOString(),
                    read: true
                }
            ]);
        }
    };

    const scrollToBottom = () => {
        setTimeout(() => {
            flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
    };

    const handleSend = async () => {
        if (!inputText.trim()) return;

        const content = inputText.trim();
        setInputText('');

        const tempMessage: Message = {
            id: Date.now().toString(),
            conversation_id: conversationId,
            sender_id: userId || 'me',
            content,
            created_at: new Date().toISOString(),
            read: false
        };
        setMessages(prev => [...prev, tempMessage]);
        scrollToBottom();

        try {
            await sendMessage(conversationId, content);
        } catch (e) {
            console.log('Error sending message:', e);
        }
    };

    const formatTime = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const isMyMessage = (message: Message) => {
        return message.sender_id === userId || message.sender_id === 'me';
    };

    const renderMessage = ({ item }: { item: Message }) => {
        const isMine = isMyMessage(item);

        return (
            <View style={[
                styles.messageBubble,
                isMine ? styles.myMessage : styles.theirMessage
            ]}>
                <Text style={[
                    styles.messageText,
                    isMine && styles.myMessageText
                ]}>
                    {item.content}
                </Text>
                <Text style={[
                    styles.messageTime,
                    isMine && styles.myMessageTime
                ]}>
                    {formatTime(item.created_at)}
                </Text>
            </View>
        );
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={0}
        >
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation?.goBack?.()}
                >
                    <ChevronLeft color={theme.colors.text} size={24} />
                </TouchableOpacity>

                <View style={styles.headerCenter}>
                    <View style={styles.headerAvatar}>
                        <Text style={styles.headerAvatarText}>
                            {otherUser?.name?.[0] || 'U'}
                        </Text>
                    </View>
                    <View>
                        <View style={styles.nameRow}>
                            <Text style={styles.headerName}>
                                {otherUser?.name || 'Unknown'}
                            </Text>
                            {otherUser?.verified && (
                                <ShieldCheck color={theme.colors.primary} size={14} />
                            )}
                        </View>
                        <Text style={styles.headerStatus}>Online</Text>
                    </View>
                </View>

                <View style={styles.headerActions}>
                    <TouchableOpacity style={styles.headerActionBtn}>
                        <Phone color={theme.colors.text} size={20} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.headerActionBtn}>
                        <Video color={theme.colors.text} size={20} />
                    </TouchableOpacity>
                </View>
            </View>

            <FlatList
                ref={flatListRef}
                data={messages}
                renderItem={renderMessage}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.messageList}
                onContentSizeChange={() => scrollToBottom()}
            />

            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.input}
                    placeholder="Type a message..."
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={inputText}
                    onChangeText={setInputText}
                    multiline
                    maxLength={500}
                />
                <TouchableOpacity
                    style={[
                        styles.sendButton,
                        !inputText.trim() && styles.sendButtonDisabled
                    ]}
                    onPress={handleSend}
                    disabled={!inputText.trim()}
                >
                    <Send color={theme.colors.background} size={20} />
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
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
        paddingTop: 50,
        paddingHorizontal: 16,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.08)',
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerCenter: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 12,
    },
    headerAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: theme.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    headerAvatarText: {
        color: theme.colors.background,
        fontSize: 16,
        fontWeight: '600',
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    headerName: {
        color: theme.colors.text,
        fontSize: 16,
        fontWeight: '600',
    },
    headerStatus: {
        color: theme.colors.primary,
        fontSize: 12,
        marginTop: 1,
    },
    headerActions: {
        flexDirection: 'row',
        gap: 8,
    },
    headerActionBtn: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    messageList: {
        padding: 16,
        paddingBottom: 8,
    },
    messageBubble: {
        maxWidth: '80%',
        padding: 12,
        borderRadius: 16,
        marginBottom: 8,
    },
    myMessage: {
        alignSelf: 'flex-end',
        backgroundColor: theme.colors.primary,
        borderBottomRightRadius: 4,
    },
    theirMessage: {
        alignSelf: 'flex-start',
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderBottomLeftRadius: 4,
    },
    messageText: {
        color: theme.colors.text,
        fontSize: 15,
        lineHeight: 20,
    },
    myMessageText: {
        color: theme.colors.background,
    },
    messageTime: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 11,
        marginTop: 4,
        alignSelf: 'flex-end',
    },
    myMessageTime: {
        color: 'rgba(0,0,0,0.5)',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        padding: 12,
        paddingBottom: 30,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.08)',
        gap: 10,
    },
    input: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 10,
        color: theme.colors.text,
        fontSize: 15,
        maxHeight: 100,
    },
    sendButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: theme.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sendButtonDisabled: {
        opacity: 0.5,
    },
});
