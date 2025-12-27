import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    TextInput,
    Modal
} from 'react-native';
import {
    ChevronLeft,
    Star,
    Search,
    Plus,
    X,
    ShieldCheck,
    ThumbsUp
} from 'lucide-react-native';
import { theme } from '../theme';

interface Review {
    id: string;
    reviewer_name: string;
    reviewer_verified: boolean;
    rating: number;
    comment: string;
    help_type: string;
    created_at: string;
}

export const ReviewsScreen = ({ navigation }: any) => {
    const [reviews, setReviews] = useState<Review[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [modalVisible, setModalVisible] = useState(false);
    const [newReview, setNewReview] = useState({ rating: 5, comment: '' });

    useEffect(() => {
        loadReviews();
    }, []);

    const loadReviews = async () => {
        // Mock reviews
        setReviews([
            {
                id: '1',
                reviewer_name: 'John D.',
                reviewer_verified: true,
                rating: 5,
                comment: 'Amazing help! Arrived within 15 minutes and fixed my flat tyre. Highly recommended!',
                help_type: 'Flat Tyre',
                created_at: new Date(Date.now() - 86400000).toISOString()
            },
            {
                id: '2',
                reviewer_name: 'Sarah M.',
                reviewer_verified: true,
                rating: 5,
                comment: 'Very friendly and professional. Helped jump-start my car on a cold morning.',
                help_type: 'Dead Battery',
                created_at: new Date(Date.now() - 172800000).toISOString()
            },
            {
                id: '3',
                reviewer_name: 'Mike T.',
                reviewer_verified: false,
                rating: 4,
                comment: 'Good help, took a bit longer than expected but got the job done.',
                help_type: 'Out of Petrol',
                created_at: new Date(Date.now() - 259200000).toISOString()
            }
        ]);
    };

    const handleCreateReview = () => {
        if (!newReview.comment.trim()) return;
        setModalVisible(false);
        setNewReview({ rating: 5, comment: '' });
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffDays = Math.floor((now.getTime() - date.getTime()) / 86400000);
        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        return date.toLocaleDateString();
    };

    const filteredReviews = reviews.filter(r =>
        r.comment.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.reviewer_name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const renderStars = (rating: number, size: number = 14) => (
        <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    color="#FFD700"
                    fill={star <= rating ? '#FFD700' : 'transparent'}
                    size={size}
                />
            ))}
        </View>
    );

    const renderReview = ({ item }: { item: Review }) => (
        <View style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
                <View style={styles.reviewerInfo}>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{item.reviewer_name[0]}</Text>
                    </View>
                    <View>
                        <View style={styles.nameRow}>
                            <Text style={styles.reviewerName}>{item.reviewer_name}</Text>
                            {item.reviewer_verified && (
                                <ShieldCheck color={theme.colors.primary} size={14} />
                            )}
                        </View>
                        {renderStars(item.rating)}
                    </View>
                </View>
                <View style={styles.helpBadge}>
                    <Text style={styles.helpBadgeText}>{item.help_type}</Text>
                </View>
            </View>

            <Text style={styles.comment}>{item.comment}</Text>

            <View style={styles.reviewFooter}>
                <Text style={styles.dateText}>{formatDate(item.created_at)}</Text>
                <TouchableOpacity style={styles.helpfulBtn}>
                    <ThumbsUp color="rgba(255,255,255,0.5)" size={14} />
                    <Text style={styles.helpfulText}>Helpful</Text>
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
                <Text style={styles.headerTitle}>Reviews</Text>
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => setModalVisible(true)}
                >
                    <Plus color={theme.colors.text} size={20} />
                </TouchableOpacity>
            </View>

            {/* Stats */}
            <View style={styles.statsCard}>
                <View style={styles.statItem}>
                    <Text style={styles.statValue}>4.8</Text>
                    {renderStars(5, 16)}
                    <Text style={styles.statLabel}>{reviews.length} reviews</Text>
                </View>
            </View>

            {/* Search */}
            <View style={styles.searchContainer}>
                <Search color="rgba(255,255,255,0.4)" size={18} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search reviews..."
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>

            {/* Reviews List */}
            <FlatList
                data={filteredReviews}
                renderItem={renderReview}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <Star color="rgba(255,255,255,0.3)" size={48} />
                        <Text style={styles.emptyText}>No reviews yet</Text>
                    </View>
                }
            />

            {/* Create Review Modal */}
            <Modal
                visible={modalVisible}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Write a Review</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <X color={theme.colors.text} size={24} />
                            </TouchableOpacity>
                        </View>

                        {/* Rating */}
                        <Text style={styles.ratingLabel}>Rating</Text>
                        <View style={styles.ratingSelector}>
                            {[1, 2, 3, 4, 5].map((star) => (
                                <TouchableOpacity
                                    key={star}
                                    onPress={() => setNewReview({ ...newReview, rating: star })}
                                >
                                    <Star
                                        color="#FFD700"
                                        fill={star <= newReview.rating ? '#FFD700' : 'transparent'}
                                        size={32}
                                    />
                                </TouchableOpacity>
                            ))}
                        </View>

                        {/* Comment */}
                        <TextInput
                            style={styles.commentInput}
                            placeholder="Share your experience..."
                            placeholderTextColor="rgba(255,255,255,0.4)"
                            value={newReview.comment}
                            onChangeText={(text) => setNewReview({ ...newReview, comment: text })}
                            multiline
                            numberOfLines={4}
                        />

                        <TouchableOpacity
                            style={styles.submitBtn}
                            onPress={handleCreateReview}
                        >
                            <Text style={styles.submitBtnText}>Submit Review</Text>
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
    statsCard: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        marginHorizontal: 20,
        borderRadius: 16,
        padding: 20,
        alignItems: 'center',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    statItem: {
        alignItems: 'center',
    },
    statValue: {
        color: theme.colors.text,
        fontSize: 36,
        fontWeight: '700',
        marginBottom: 4,
    },
    starsRow: {
        flexDirection: 'row',
        gap: 2,
    },
    statLabel: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 13,
        marginTop: 6,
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
    reviewCard: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    reviewHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    reviewerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: theme.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    avatarText: {
        color: theme.colors.background,
        fontSize: 16,
        fontWeight: '600',
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 4,
    },
    reviewerName: {
        color: theme.colors.text,
        fontSize: 14,
        fontWeight: '600',
    },
    helpBadge: {
        backgroundColor: 'rgba(46, 204, 113, 0.15)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 6,
    },
    helpBadgeText: {
        color: theme.colors.primary,
        fontSize: 11,
        fontWeight: '500',
    },
    comment: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 12,
    },
    reviewFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    dateText: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 12,
    },
    helpfulBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    helpfulText: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 12,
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
    ratingLabel: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 14,
        marginBottom: 8,
    },
    ratingSelector: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 20,
    },
    commentInput: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 12,
        padding: 16,
        color: theme.colors.text,
        fontSize: 15,
        height: 100,
        textAlignVertical: 'top',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        marginBottom: 16,
    },
    submitBtn: {
        backgroundColor: theme.colors.primary,
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    submitBtnText: {
        color: theme.colors.background,
        fontSize: 16,
        fontWeight: '600',
    },
});
