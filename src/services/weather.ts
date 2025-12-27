import * as Location from 'expo-location';

export interface WeatherData {
    temperature: number;
    condition: string;
    description: string;
    humidity: number;
    windSpeed: number;
    icon: string;
    location: string;
}

// Fetch weather for current location
export const getWeatherForLocation = async (
    latitude: number,
    longitude: number
): Promise<WeatherData> => {
    try {
        // Using Open-Meteo API (free, no API key required)
        const response = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`
        );

        if (!response.ok) {
            throw new Error('Weather fetch failed');
        }

        const data = await response.json();
        const current = data.current;

        return {
            temperature: Math.round(current.temperature_2m),
            condition: getWeatherCondition(current.weather_code),
            description: getWeatherDescription(current.weather_code),
            humidity: current.relative_humidity_2m,
            windSpeed: Math.round(current.wind_speed_10m),
            icon: getWeatherIcon(current.weather_code),
            location: 'Current Location'
        };
    } catch (error) {
        console.log('Weather error:', error);
        // Return mock data on error
        return {
            temperature: 18,
            condition: 'Partly Cloudy',
            description: 'Good driving conditions',
            humidity: 65,
            windSpeed: 12,
            icon: 'partly-cloudy',
            location: 'Current Location'
        };
    }
};

// Get current location weather
export const getCurrentWeather = async (): Promise<WeatherData> => {
    try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
            throw new Error('Location permission not granted');
        }

        const location = await Location.getCurrentPositionAsync({});
        return getWeatherForLocation(
            location.coords.latitude,
            location.coords.longitude
        );
    } catch (error) {
        console.log('Error getting current weather:', error);
        return {
            temperature: 18,
            condition: 'Unknown',
            description: 'Unable to fetch weather',
            humidity: 0,
            windSpeed: 0,
            icon: 'unknown',
            location: 'Unknown'
        };
    }
};

// WMO Weather code to condition
const getWeatherCondition = (code: number): string => {
    if (code === 0) return 'Clear';
    if (code <= 3) return 'Partly Cloudy';
    if (code <= 49) return 'Foggy';
    if (code <= 59) return 'Drizzle';
    if (code <= 69) return 'Rain';
    if (code <= 79) return 'Snow';
    if (code <= 99) return 'Thunderstorm';
    return 'Unknown';
};

// WMO Weather code to description
const getWeatherDescription = (code: number): string => {
    if (code === 0) return 'Clear skies - Perfect for driving';
    if (code <= 3) return 'Some clouds - Good conditions';
    if (code <= 49) return 'Reduced visibility - Drive carefully';
    if (code <= 59) return 'Light rain - Use wipers';
    if (code <= 69) return 'Rain - Reduce speed';
    if (code <= 79) return 'Snow - Caution advised';
    if (code <= 99) return 'Storm - Avoid travel if possible';
    return 'Check local conditions';
};

// WMO Weather code to icon name
const getWeatherIcon = (code: number): string => {
    if (code === 0) return 'sun';
    if (code <= 3) return 'cloud-sun';
    if (code <= 49) return 'cloud-fog';
    if (code <= 69) return 'cloud-rain';
    if (code <= 79) return 'snowflake';
    if (code <= 99) return 'cloud-lightning';
    return 'cloud';
};
