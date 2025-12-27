import 'react-native-gesture-handler';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { MapScreen } from './src/screens/MapScreen';
import { MenuScreen } from './src/screens/MenuScreen';
import { AlertFeedScreen } from './src/screens/AlertFeedScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { TravelScreen } from './src/screens/TravelScreen';
import { ConversationsScreen } from './src/screens/ConversationsScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { WeatherScreen } from './src/screens/WeatherScreen';
import { ContactsScreen } from './src/screens/ContactsScreen';
import { ReviewsScreen } from './src/screens/ReviewsScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { EditProfileScreen } from './src/screens/EditProfileScreen';
import { NearbyUsersScreen } from './src/screens/NearbyUsersScreen';
import { theme } from './src/theme';

const Stack = createStackNavigator();

export default function App() {
    return (
        <NavigationContainer>
            <StatusBar style="light" />
            <Stack.Navigator
                screenOptions={{
                    headerShown: false,
                    cardStyle: { backgroundColor: theme.colors.background }
                }}
            >
                <Stack.Screen name="Auth" component={AuthScreen} />
                <Stack.Screen name="Map" component={MapScreen} />
                <Stack.Screen name="Menu" component={MenuScreen} />
                <Stack.Screen name="AlertFeed" component={AlertFeedScreen} />
                <Stack.Screen name="Profile" component={ProfileScreen} />
                <Stack.Screen name="EditProfile" component={EditProfileScreen} />
                <Stack.Screen name="NearbyUsers" component={NearbyUsersScreen} />
                <Stack.Screen name="Travel" component={TravelScreen} />
                <Stack.Screen name="Conversations" component={ConversationsScreen} />
                <Stack.Screen name="Chat" component={ChatScreen} />
                <Stack.Screen name="Weather" component={WeatherScreen} />
                <Stack.Screen name="Contacts" component={ContactsScreen} />
                <Stack.Screen name="Reviews" component={ReviewsScreen} />
            </Stack.Navigator>
        </NavigationContainer>
    );
}
