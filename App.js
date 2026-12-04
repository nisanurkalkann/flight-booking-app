import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Search, Ticket } from 'lucide-react-native';

import { BookingProvider } from './src/context/BookingContext';
import HomeScreen from './src/screens/HomeScreen';
import FlightResultsScreen from './src/screens/FlightResultsScreen';
import SeatSelectionScreen from './src/screens/SeatSelectionScreen';
import CheckoutScreen from './src/screens/CheckoutScreen';
import MyTicketsScreen from './src/screens/MyTicketsScreen';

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

export default function App() {
  return (
    <BookingProvider>
      <NavigationContainer>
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
            name="MyTickets"
            component={MyTicketsScreen}
            options={{
              tabBarLabel: 'Biletlerim',
              tabBarIcon: ({ color, size }) => <Ticket color={color} size={size} />,
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </BookingProvider>
  );
}