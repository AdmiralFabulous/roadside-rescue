import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    FlatList,
    TextInput,
    Modal,
    Alert
} from 'react-native';
import {
    ChevronLeft,
    Navigation,
    MapPin,
    Clock,
    Plus,
    X,
    Car,
    ThumbsUp
} from 'lucide-react-native';
import { theme } from '../theme';
import { supabase } from '../services/supabase';
import * as Location from 'expo-location';

interface TravelPost {
    id: string;
    type: 'travel_needed' | 'travel_offered';
    user_id: string;
    origin: string;
    destination: string;
    departure_time?: string;
    description?: string;
    created_at: string;
    distance?: number;
}

export const TravelScreen = ({ navigation }: any) => {
    const [posts, setPosts] = useState<TravelPost[]>([]);
    const [activeTab, setActiveTab] = useState<'needed' | 'offered'>('needed');
    const [modalVisible, setModalVisible] = useState(false);
    const [newPost, setNewPost] = useState({
        type: 'travel_needed' as const,
        origin: '',
        destination: '',
        description: ''
    });

    useEffect(() => {
        loadPosts();
    }, [activeTab]);

    const loadPosts = async () => {
        // Mock data for now
        const mockPosts: TravelPost[] = [
            {
                id: '1',
                type: 'travel_needed',
                user_id: 'user1',
                origin: 'Auckland CBD',
                destination: 'Hamilton',
                departure_time: '2:00 PM',
                description: 'Looking for a ride to Hamilton, can share petrol costs',
                created_at: new Date().toISOString(),
                distance: 5200
            },
            {
                id: '2',
                type: 'travel_offered',
                user_id: 'user2',
                origin: 'Wellington',
                destination: 'Palmerston North',
                departure_time: '4:30 PM',
                description: 'Driving to Palmy, 2 seats available',
                created_at: new Date().toISOString(),
                distance: 12000
            }
        ];

        setPosts(mockPosts.filter(p =>
            activeTab === 'needed'
                ? p.type === 'travel_needed'
                : p.type === 'travel_offered'
        ));
    };

    const handleCreatePost = async () => {
        if (!newPost.origin || !newPost.destination) {
            Alert.alert('Error', 'Please enter origin and destination');
            return;
        }

        Alert.alert('Success', 'Travel post created!');
        setModalVisible(false);
        setNewPost({ type: 'travel_needed', origin: '', destination: '', description: '' });
        loadPosts();
    };

    const formatDistance = (meters?: number) => {
        if (!meters) return '';
        const km = meters / 1000;
        return `${km.toFixed(1)} km away`;
    };

    const renderPost = ({ item }: { item: TravelPost }) => (
        <View style={styles.postCard}>
            <View style={styles.postHeader}>
                <View style={styles.routeInfo}>
                    <View style={styles.locationRow}>
                        <View style={styles.dotGreen} />
                        <Text style={styles.locationText}>{item.origin}</Text>
                    </View>
                    <View style={styles.routeLine} />
                    <View style={styles.locationRow}>
                        <View style={styles.dotRed} />
                        <Text style={styles.locationText}>{item.destination}</Text>
                    </View>
                </View>
            </View>

            {item.description && (
                <Text style={styles.description}>{item.description}</Text>
            )}

            <View style={styles.postMeta}>
                {item.departure_time && (
                    <View style={styles.metaItem}>
                        <Clock color="rgba(255,255,255,0.5)" size={14} />
                        <Text style={styles.metaText}>{item.departure_time}</Text>
                    </View>
                )}
                {item.distance && (
                    <View style={styles.metaItem}>
                        <MapPin color="rgba(255,255,255,0.5)" size={14} />
                        <Text style={styles.metaText}>{formatDistance(item.distance)}</Text>
                    </View>
                )}
            </View>

            <TouchableOpacity style={styles.contactBtn}>
                <ThumbsUp color={theme.colors.background} size={16} />
                <Text style={styles.contactBtnText}>
                    {activeTab === 'needed' ? 'Offer Ride' : 'Request Ride'}
                </Text>
            </TouchableOpacity>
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
                <Text style={styles.headerTitle}>Travel & Hitchhiking</Text>
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => setModalVisible(true)}
                >
                    <Plus color={theme.colors.text} size={22} />
                </TouchableOpacity>
            </View>

            {/* Tabs */}
            <View style={styles.tabContainer}>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'needed' && styles.activeTab]}
                    onPress={() => setActiveTab('needed')}
                >
                    <Navigation
                        color={activeTab === 'needed' ? theme.colors.primary : 'rgba(255,255,255,0.5)'}
                        size={18}
                    />
                    <Text style={[styles.tabText, activeTab === 'needed' && styles.activeTabText]}>
                        Need a Ride
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'offered' && styles.activeTab]}
                    onPress={() => setActiveTab('offered')}
                >
                    <Car
                        color={activeTab === 'offered' ? theme.colors.primary : 'rgba(255,255,255,0.5)'}
                        size={18}
                    />
                    <Text style={[styles.tabText, activeTab === 'offered' && styles.activeTabText]}>
                        Offering Ride
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Posts List */}
            <FlatList
                data={posts}
                renderItem={renderPost}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <Navigation color="rgba(255,255,255,0.3)" size={48} />
                        <Text style={styles.emptyText}>No travel posts yet</Text>
                        <Text style={styles.emptySubtext}>
                            Be the first to post!
                        </Text>
                    </View>
                }
            />

            {/* Create Post Modal */}
            <Modal
                visible={modalVisible}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Create Travel Post</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <X color={theme.colors.text} size={24} />
                            </TouchableOpacity>
                        </View>

                        {/* Type Toggle */}
                        <View style={styles.typeToggle}>
                            <TouchableOpacity
                                style={[
                                    styles.typeBtn,
                                    newPost.type === 'travel_needed' && styles.typeBtnActive
                                ]}
                                onPress={() => setNewPost({ ...newPost, type: 'travel_needed' })}
                            >
                                <Text style={styles.typeBtnText}>Need a Ride</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[
                                    styles.typeBtn,
                                    newPost.type === 'travel_offered' && styles.typeBtnActive
                                ]}
                                onPress={() => setNewPost({ ...newPost, type: 'travel_offered' })}
                            >
                                <Text style={styles.typeBtnText}>Offering Ride</Text>
                            </TouchableOpacity>
                        </View>

                        <TextInput
                            style={styles.input}
                            placeholder="Origin (e.g., Auckland CBD)"
                            placeholderTextColor="rgba(255,255,255,0.4)"
                            value={newPost.origin}
                            onChangeText={(text) => setNewPost({ ...newPost, origin: text })}
                        />

                        <TextInput
                            style={styles.input}
                            placeholder="Destination (e.g., Hamilton)"
                            placeholderTextColor="rgba(255,255,255,0.4)"
                            value={newPost.destination}
                            onChangeText={(text) => setNewPost({ ...newPost, destination: text })}
                        />

                        <TextInput
                            style={[styles.input, styles.textArea]}
                            placeholder="Additional details (optional)"
                            placeholderTextColor="rgba(255,255,255,0.4)"
                            value={newPost.description}
                            onChangeText={(text) => setNewPost({ ...newPost, description: text })}
                            multiline
                            numberOfLines={3}
                        />

                        <TouchableOpacity
                            style={styles.submitBtn}
                            onPress={handleCreatePost}
                        >
                            <Text style={styles.submitBtnText}>Post</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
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
    tabContainer: {
        flexDirection: 'row',
        marginHorizontal: 20,
        marginBottom: 16,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 12,
        padding: 4,
    },
    tab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 10,
        gap: 8,
    },
    activeTab: {
        backgroundColor: 'rgba(46, 204, 113, 0.15)',
    },
    tabText: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 14,
        fontWeight: '500',
    },
    activeTabText: {
        color: theme.colors.primary,
    },
    list: {
        padding: 20,
        paddingTop: 0,
    },
    postCard: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    postHeader: {
        marginBottom: 12,
    },
    routeInfo: {
        gap: 4,
    },
    locationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    dotGreen: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: theme.colors.primary,
    },
    dotRed: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: theme.colors.error,
    },
    routeLine: {
        width: 2,
        height: 16,
        backgroundColor: 'rgba(255,255,255,0.2)',
        marginLeft: 4,
    },
    locationText: {
        color: theme.colors.text,
        fontSize: 15,
        fontWeight: '500',
    },
    description: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 14,
        marginBottom: 12,
        lineHeight: 20,
    },
    postMeta: {
        flexDirection: 'row',
        gap: 16,
        marginBottom: 14,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    metaText: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 13,
    },
    contactBtn: {
        backgroundColor: theme.colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 10,
        gap: 8,
    },
    contactBtnText: {
        color: theme.colors.background,
        fontSize: 15,
        fontWeight: '600',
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
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: theme.colors.background,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        padding: 24,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    modalTitle: {
        color: theme.colors.text,
        fontSize: 20,
        fontWeight: '700',
    },
    typeToggle: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 10,
        padding: 4,
        marginBottom: 16,
    },
    typeBtn: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 8,
    },
    typeBtnActive: {
        backgroundColor: theme.colors.primary,
    },
    typeBtnText: {
        color: theme.colors.text,
        fontSize: 14,
        fontWeight: '500',
    },
    input: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 12,
        padding: 16,
        color: theme.colors.text,
        fontSize: 15,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    textArea: {
        height: 80,
        textAlignVertical: 'top',
    },
    submitBtn: {
        backgroundColor: theme.colors.primary,
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 8,
    },
    submitBtnText: {
        color: theme.colors.background,
        fontSize: 16,
        fontWeight: '600',
    },
});
