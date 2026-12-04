import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Plane, Clock, ArrowRight } from 'lucide-react-native';
import { searchFlights } from '../services/flightApi';
import { useBooking } from '../context/BookingContext';

export default function FlightResultsScreen({ route, navigation }) {
  const { origin, destination, departureDate } = route.params;
  const { setSelectedFlight, cabinClass } = useBooking();

  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('price'); // 'price' | 'time'

  useEffect(() => {
    fetchData();
  }, []);

const fetchData = async () => {
  try {
    setLoading(true);

    const data = await searchFlights({
      origin,
      destination,
      departureDate
    });

    setFlights(data);
  } catch (error) {
    console.error('Uçuşlar alınamadı:', error);
    setFlights([]);
  } finally {
    setLoading(false);
  }
};

  const sortedFlights = [...flights].sort((a, b) => {
    if (sortBy === 'price') return a.price - b.price;
    return a.departureTime.localeCompare(b.departureTime);
  });

  const handleSelectFlight = (flight) => {
    setSelectedFlight(flight);
    navigation.navigate('SeatSelection');
  };

  const classMultiplier = cabinClass === 'Business' ? 1.8 : 1;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Canlı uçuşlar aranıyor...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Üst Rota Özeti ve Sıralama */}
      <View style={styles.topBar}>
        <Text style={styles.routeTitle}>
          {origin} ➔ {destination} • {departureDate}
        </Text>
        <View style={styles.sortRow}>
          <TouchableOpacity
            style={[styles.sortBtn, sortBy === 'price' && styles.sortBtnActive]}
            onPress={() => setSortBy('price')}
          >
            <Text style={[styles.sortText, sortBy === 'price' && styles.sortTextActive]}>
              En Ucuz
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.sortBtn, sortBy === 'time' && styles.sortBtnActive]}
            onPress={() => setSortBy('time')}
          >
            <Text style={[styles.sortText, sortBy === 'time' && styles.sortTextActive]}>
              En Erken
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={sortedFlights}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => {
          const finalPrice = Math.round(item.price * classMultiplier);
          return (
            <TouchableOpacity
              style={styles.flightCard}
              onPress={() => handleSelectFlight(item)}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.airlineName}>{item.airline}</Text>
                <Text style={styles.flightNo}>{item.flightNumber}</Text>
              </View>

              <View style={styles.timeRow}>
                <View>
                  <Text style={styles.timeText}>{item.departureTime}</Text>
                  <Text style={styles.iataText}>{item.origin}</Text>
                </View>

                <View style={styles.flightLine}>
                  <Text style={styles.directBadge}>Direkt</Text>
                  <View style={styles.line} />
                  <Plane size={16} color="#2563EB" />
                </View>

                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.timeText}>{item.arrivalTime}</Text>
                  <Text style={styles.iataText}>{item.destination}</Text>
                </View>
              </View>

              <View style={styles.cardFooter}>
                <View style={styles.classBadge}>
                  <Clock size={13} color="#64748B" />
                  <Text style={styles.classLabel}>{cabinClass}</Text>
                </View>
                <View style={styles.priceBox}>
                  <Text style={styles.priceText}>{finalPrice.toLocaleString('tr-TR')} ₺</Text>
                  <ArrowRight size={16} color="#2563EB" />
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: '#475569', fontWeight: '600' },
  topBar: {
    backgroundColor: '#FFF',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  routeTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 10 },
  sortRow: { flexDirection: 'row', gap: 10 },
  sortBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  sortBtnActive: { backgroundColor: '#2563EB' },
  sortText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  sortTextActive: { color: '#FFF' },
  flightCard: {
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  airlineName: { fontWeight: '700', fontSize: 15, color: '#1E293B' },
  flightNo: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  timeText: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  iataText: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  flightLine: { flex: 1, alignItems: 'center', marginHorizontal: 16 },
  directBadge: { fontSize: 11, color: '#16A34A', fontWeight: '700', marginBottom: 4 },
  line: { width: '100%', height: 1, backgroundColor: '#CBD5E1', marginBottom: -8 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
  },
  classBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  classLabel: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  priceBox: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  priceText: { fontSize: 18, fontWeight: '800', color: '#2563EB' },
});