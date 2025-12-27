import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
    ScrollView
} from 'react-native';
import {
    ChevronLeft,
    Sun,
    Cloud,
    CloudRain,
    CloudSnow,
    CloudLightning,
    CloudFog,
    Wind,
    Droplets,
    ThermometerSun,
    AlertTriangle
} from 'lucide-react-native';
import { theme } from '../theme';
import { getCurrentWeather, WeatherData } from '../services/weather';

export const WeatherScreen = ({ navigation }: any) => {
    const [weather, setWeather] = useState<WeatherData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadWeather();
    }, []);

    const loadWeather = async () => {
        setLoading(true);
        try {
            const data = await getCurrentWeather();
            setWeather(data);
        } catch (e) {
            console.log('Error loading weather:', e);
        } finally {
            setLoading(false);
        }
    };

    const getWeatherIcon = () => {
        if (!weather) return Cloud;
        switch (weather.icon) {
            case 'sun': return Sun;
            case 'cloud-sun': return Cloud;
            case 'cloud-fog': return CloudFog;
            case 'cloud-rain': return CloudRain;
            case 'snowflake': return CloudSnow;
            case 'cloud-lightning': return CloudLightning;
            default: return Cloud;
        }
    };

    const getConditionColor = () => {
        if (!weather) return theme.colors.text;
        if (weather.condition === 'Clear') return '#FFD700';
        if (weather.condition === 'Partly Cloudy') return theme.colors.primary;
        if (weather.condition.includes('Rain')) return '#64B5F6';
        if (weather.condition.includes('Snow')) return '#90CAF9';
        if (weather.condition.includes('Storm')) return '#FF6B6B';
        return theme.colors.text;
    };

    const WeatherIcon = getWeatherIcon();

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
                <Text style={styles.headerTitle}>Weather</Text>
                <View style={styles.placeholder} />
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={theme.colors.primary} />
                    <Text style={styles.loadingText}>Fetching weather...</Text>
                </View>
            ) : weather ? (
                <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                    {/* Main Weather Card */}
                    <View style={styles.mainCard}>
                        <WeatherIcon color={getConditionColor()} size={80} />
                        <Text style={styles.temperature}>{weather.temperature}°C</Text>
                        <Text style={styles.condition}>{weather.condition}</Text>
                        <Text style={styles.location}>{weather.location}</Text>
                    </View>

                    {/* Road Conditions */}
                    <View style={styles.roadCard}>
                        <View style={styles.roadHeader}>
                            <AlertTriangle color={theme.colors.primary} size={20} />
                            <Text style={styles.roadTitle}>Road Conditions</Text>
                        </View>
                        <Text style={styles.roadDescription}>{weather.description}</Text>
                    </View>

                    {/* Details */}
                    <View style={styles.detailsRow}>
                        <View style={styles.detailCard}>
                            <ThermometerSun color={theme.colors.primary} size={24} />
                            <Text style={styles.detailValue}>{weather.temperature}°</Text>
                            <Text style={styles.detailLabel}>Feels Like</Text>
                        </View>
                        <View style={styles.detailCard}>
                            <Droplets color="#64B5F6" size={24} />
                            <Text style={styles.detailValue}>{weather.humidity}%</Text>
                            <Text style={styles.detailLabel}>Humidity</Text>
                        </View>
                        <View style={styles.detailCard}>
                            <Wind color="rgba(255,255,255,0.7)" size={24} />
                            <Text style={styles.detailValue}>{weather.windSpeed}</Text>
                            <Text style={styles.detailLabel}>km/h Wind</Text>
                        </View>
                    </View>

                    {/* Refresh Button */}
                    <TouchableOpacity style={styles.refreshBtn} onPress={loadWeather}>
                        <Text style={styles.refreshBtnText}>Refresh Weather</Text>
                    </TouchableOpacity>
                </ScrollView>
            ) : (
                <View style={styles.errorContainer}>
                    <Cloud color="rgba(255,255,255,0.3)" size={60} />
                    <Text style={styles.errorText}>Unable to load weather</Text>
                    <TouchableOpacity style={styles.retryBtn} onPress={loadWeather}>
                        <Text style={styles.retryBtnText}>Try Again</Text>
                    </TouchableOpacity>
                </View>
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
    content: {
        flex: 1,
        paddingHorizontal: 20,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        color: 'rgba(255,255,255,0.6)',
        marginTop: 16,
    },
    mainCard: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 24,
        padding: 32,
        alignItems: 'center',
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    temperature: {
        color: theme.colors.text,
        fontSize: 64,
        fontWeight: '700',
        marginTop: 16,
    },
    condition: {
        color: theme.colors.text,
        fontSize: 22,
        fontWeight: '500',
        marginTop: 4,
    },
    location: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 14,
        marginTop: 8,
    },
    roadCard: {
        backgroundColor: 'rgba(46, 204, 113, 0.1)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(46, 204, 113, 0.2)',
    },
    roadHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 8,
    },
    roadTitle: {
        color: theme.colors.primary,
        fontSize: 15,
        fontWeight: '600',
    },
    roadDescription: {
        color: theme.colors.text,
        fontSize: 14,
        lineHeight: 20,
    },
    detailsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 24,
    },
    detailCard: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
        marginHorizontal: 4,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    detailValue: {
        color: theme.colors.text,
        fontSize: 20,
        fontWeight: '700',
        marginTop: 8,
    },
    detailLabel: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 12,
        marginTop: 4,
    },
    refreshBtn: {
        backgroundColor: 'rgba(255,255,255,0.1)',
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 40,
    },
    refreshBtnText: {
        color: theme.colors.text,
        fontSize: 15,
        fontWeight: '500',
    },
    errorContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    errorText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 16,
        marginTop: 16,
    },
    retryBtn: {
        marginTop: 16,
        backgroundColor: theme.colors.primary,
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 10,
    },
    retryBtnText: {
        color: theme.colors.background,
        fontSize: 15,
        fontWeight: '600',
    },
});
