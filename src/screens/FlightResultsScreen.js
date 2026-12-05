import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Plane, Clock, ArrowRight } from 'lucide-react-native';
import { searchFlights } from '../services/flightApi';
import { useBooking } from '../context/BookingContext';

export default function FlightResultsScreen({ route, navigation }) {
  const {
    origin,
    destination,
    departureDate,
    returnDate,
    step = 'outbound',
  } = route.params;

  const {
    tripType,
    setSelectedFlight,
    setSelectedReturnFlight,
    cabinClass,
  } = useBooking();

  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('price_asc'); // 'price_asc' | 'price_desc' | 'time'
  const [selectedAirline, setSelectedAirline] = useState('ALL');

  const isReturnStep = step === 'return';

  useEffect(() => {
    setSelectedAirline('ALL');
    fetchData();
  }, [origin, destination, departureDate, step]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await searchFlights({
        origin,
        destination,
        departureDate,
      });
      setFlights(data);
    } catch (error) {
      console.error('Uçuşlar alınamadı:', error);
      setFlights([]);
    } finally {
      setLoading(false);
    }
  };

  // Mevcut uçuşlardaki benzersiz havayollarını çıkar
  const airlines = useMemo(() => {
    const unique = Array.from(new Set(flights.map((f) => f.airline).filter(Boolean)));
    return ['ALL', ...unique];
  }, [flights]);

  // Filtrelenmiş ve sıralanmış uçuş listesi
  const filteredAndSortedFlights = useMemo(() => {
    const filtered =
      selectedAirline === 'ALL'
        ? flights
        : flights.filter((f) => f.airline === selectedAirline);

    return [...filtered].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      return a.departureTime.localeCompare(b.departureTime);
    });
  }, [flights, selectedAirline, sortBy]);

  const handleSelectFlight = (flight) => {
    if (tripType === 'round-trip' && !isReturnStep) {
      // 1. Gidiş uçuşunu kaydet ve dönüş uçuşu listesine geç
      setSelectedFlight(flight);
      navigation.push('FlightResults', {
        origin: destination,
        destination: origin,
        departureDate: returnDate,
        returnDate,
        step: 'return',
      });
    } else if (tripType === 'round-trip' && isReturnStep) {
      // 2. Dönüş uçuşunu kaydet ve koltuk seçimine geç
      setSelectedReturnFlight(flight);
      navigation.navigate('SeatSelection');
    } else {
      // Tek yön akışı
      setSelectedFlight(flight);
      navigation.navigate('SeatSelection');
    }
  };

  const classMultiplier = cabinClass === 'Business' ? 1.8 : 1;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>
          {isReturnStep ? 'Dönüş uçuşları aranıyor...' : 'Gidiş uçuşları aranıyor...'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Üst Rota Özeti, Sıralama ve Havayolu Filtreleri */}
      <View style={styles.topBar}>
        <View style={styles.stepHeader}>
          {tripType === 'round-trip' && (
            <View
              style={[
                styles.stepBadge,
                isReturnStep ? styles.returnBadge : styles.outboundBadge,
              ]}
            >
              <Text style={styles.stepBadgeText}>
                {isReturnStep ? '2/2 DÖNÜŞ UÇUŞU' : '1/2 GİDİŞ UÇUŞU'}
              </Text>
            </View>
          )}
          <Text style={styles.routeTitle}>
            {origin} ➔ {destination} • {departureDate}
          </Text>
        </View>

        {/* Sıralama Seçenekleri */}
        <View style={styles.sortRow}>
          <TouchableOpacity
            style={[styles.sortBtn, sortBy === 'price_asc' && styles.sortBtnActive]}
            onPress={() => setSortBy('price_asc')}
          >
            <Text style={[styles.sortText, sortBy === 'price_asc' && styles.sortTextActive]}>
              En Ucuz
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.sortBtn, sortBy === 'price_desc' && styles.sortBtnActive]}
            onPress={() => setSortBy('price_desc')}
          >
            <Text style={[styles.sortText, sortBy === 'price_desc' && styles.sortTextActive]}>
              En Pahalı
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

        {/* Havayolu Filtre Çipleri */}
        {airlines.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}
          >
            {airlines.map((airline) => {
              const isSelected = selectedAirline === airline;
              return (
                <TouchableOpacity
                  key={airline}
                  style={[styles.filterChip, isSelected && styles.filterChipActive]}
                  onPress={() => setSelectedAirline(airline)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      isSelected && styles.filterChipTextActive,
                    ]}
                  >
                    {airline === 'ALL' ? 'Tüm Havayolları' : airline}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>

      <FlatList
        data={filteredAndSortedFlights}
        keyExtractor={(item) => `${step}-${item.id}`}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Uygun uçuş bulunamadı</Text>
            <Text style={styles.emptySub}>
              Farklı bir havayolu filtresi veya tarih seçerek tekrar deneyebilirsiniz.
            </Text>
          </View>
        }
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
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  stepBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  outboundBadge: { backgroundColor: '#DBEAFE' },
  returnBadge: { backgroundColor: '#DCFCE7' },
  stepBadgeText: { fontSize: 11, fontWeight: '800', color: '#1E293B' },
  routeTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  sortRow: { flexDirection: 'row', gap: 8 },
  sortBtn: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  sortBtnActive: { backgroundColor: '#2563EB' },
  sortText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  sortTextActive: { color: '#FFF' },
  filterScroll: {
    marginTop: 10,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  filterChipActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  filterChipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  filterChipTextActive: { color: '#2563EB', fontWeight: '700' },
  emptyBox: {
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#334155' },
  emptySub: { fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: 6 },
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