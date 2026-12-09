import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Search, Ticket, Settings, Tag } from 'lucide-react-native';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { BookingProvider } from './src/context/BookingContext';
import AuthScreen from './src/screens/AuthScreen';
import HomeScreen from './src/screens/HomeScreen';
import FlightResultsScreen from './src/screens/FlightResultsScreen';
import SeatSelectionScreen from './src/screens/SeatSelectionScreen';
import CheckoutScreen from './src/screens/CheckoutScreen';
import MyTicketsScreen from './src/screens/MyTicketsScreen';
import CampaignsScreen from './src/screens/CampaignsScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function BookingStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#2563EB' },
        headerTintColor: '#FFF',
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="FlightResults"
        component={FlightResultsScreen}
        options={{ title: 'Uçuş Seçimi' }}
      />
      <Stack.Screen
        name="SeatSelection"
        component={SeatSelectionScreen}
        options={{ title: 'Koltuk Seçimi' }}
      />
      <Stack.Screen
        name="Checkout"
        component={CheckoutScreen}
        options={{ title: 'Yolcu ve Ödeme' }}
      />
    </Stack.Navigator>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {!user ? (
        <AuthScreen />
      ) : (
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: '#2563EB',
            tabBarInactiveTintColor: '#94A3B8',
          }}
        >
          <Tab.Screen
            name="SearchTab"
            component={BookingStack}
            options={{
              tabBarLabel: 'Uçuş Ara',
              tabBarIcon: ({ color, size }) => <Search color={color} size={size} />,
            }}
          />
          <Tab.Screen
            name="Campaigns"
            component={CampaignsScreen}
            options={{
              tabBarLabel: 'Kampanyalar',
              tabBarIcon: ({ color, size }) => <Tag color={color} size={size} />,
            }}
          />
          <Tab.Screen
            name="MyTickets"
            component={MyTicketsScreen}
            options={{
              tabBarLabel: 'Biletlerim',
              tabBarIcon: ({ color, size }) => <Ticket color={color} size={size} />,
            }}
          />
          <Tab.Screen
            name="Settings"
            component={SettingsScreen}
            options={{
              tabBarLabel: 'Ayarlar',
              tabBarIcon: ({ color, size }) => <Settings color={color} size={size} />,
            }}
          />
        </Tab.Navigator>
      )}
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BookingProvider>
        <RootNavigator />
      </BookingProvider>
    </AuthProvider>
  );
}