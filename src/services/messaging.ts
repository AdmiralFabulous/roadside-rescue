import { supabase } from './supabase';

export interface Message {
    id: string;
    conversation_id: string;
    sender_id: string;
    content: string;
    created_at: string;
    read: boolean;
}

export interface Conversation {
    id: string;
    alert_id: string;
    requester_id: string;
    responder_id: string;
    last_message?: string;
    last_message_at?: string;
    unread_count: number;
    created_at: string;
    other_user?: {
        id: string;
        name: string;
        verified: boolean;
    };
}

// Get or create conversation for an alert
export const getOrCreateConversation = async (
    alertId: string,
    requesterId: string,
    responderId: string
): Promise<Conversation | null> => {
    // Check if conversation exists
    const { data: existing } = await supabase
        .from('conversations')
        .select('*')
        .eq('alert_id', alertId)
        .single();

    if (existing) return existing;

    // Create new conversation
    const { data, error } = await supabase
        .from('conversations')
        .insert({
            alert_id: alertId,
            requester_id: requesterId,
            responder_id: responderId,
            unread_count: 0
        })
        .select()
        .single();

    if (error) throw error;
    return data;
};

// Get all conversations for current user
export const getMyConversations = async (): Promise<Conversation[]> => {
    const userId = await getCurrentUserId();

    const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .or(`requester_id.eq.${userId},responder_id.eq.${userId}`)
        .order('last_message_at', { ascending: false });

    if (error) throw error;
    return data || [];
};

// Get messages for a conversation
export const getMessages = async (conversationId: string): Promise<Message[]> => {
    const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

    if (error) throw error;
    return data || [];
};

// Send a message
export const sendMessage = async (
    conversationId: string,
    content: string
): Promise<Message | null> => {
    const senderId = await getCurrentUserId();

    const { data, error } = await supabase
        .from('messages')
        .insert({
            conversation_id: conversationId,
            sender_id: senderId,
            content,
            read: false
        })
        .select()
        .single();

    if (error) throw error;

    // Update conversation last message
    await supabase
        .from('conversations')
        .update({
            last_message: content,
            last_message_at: new Date().toISOString()
        })
        .eq('id', conversationId);

    return data;
};

// Mark messages as read
export const markMessagesAsRead = async (conversationId: string): Promise<void> => {
    const userId = await getCurrentUserId();

    await supabase
        .from('messages')
        .update({ read: true })
        .eq('conversation_id', conversationId)
        .neq('sender_id', userId);

    await supabase
        .from('conversations')
        .update({ unread_count: 0 })
        .eq('id', conversationId);
};

// Subscribe to new messages in a conversation
export const subscribeToMessages = (
    conversationId: string,
    callback: (message: Message) => void
) => {
    return supabase
        .channel(`messages-${conversationId}`)
        .on(
            'postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: 'messages',
                filter: `conversation_id=eq.${conversationId}`
            },
            (payload) => callback(payload.new as Message)
        )
        .subscribe();
};

// Subscribe to conversation updates
export const subscribeToConversations = (
    callback: (payload: any) => void
) => {
    return supabase
        .channel('conversations-channel')
        .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'conversations' },
            callback
        )
        .subscribe();
};

// Helper: Get current user ID
const getCurrentUserId = async (): Promise<string> => {
    const { data: { user } } = await supabase.auth.getUser();
    return user?.id || 'anonymous-' + Math.random().toString(36).substr(2, 9);
};

// Get current user ID (exported)
export const getUserId = getCurrentUserId;
