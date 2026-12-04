import React, { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { PlaneTakeoff, PlaneLanding, ArrowUpDown, Calendar, Users, Search } from 'lucide-react-native';
import { useBooking } from '../context/BookingContext';

const POPULAR_AIRPORTS = [
  { code: 'IST', city: 'İstanbul' },
  { code: 'ESB', city: 'Ankara' },
  { code: 'ADB', city: 'İzmir' },
  { code: 'AYT', city: 'Antalya' },
  { code: 'LHR', city: 'Londra' },
];

export default function HomeScreen({ navigation }) {
  const { passengersCount, setPassengersCount, cabinClass, setCabinClass } = useBooking();
  const [origin, setOrigin] = useState('IST');
  const [destination, setDestination] = useState('ESB');
  const [departureDate, setDepartureDate] = useState('2026-11-25');

  const swapLocations = () => {
    const temp = origin;
    setOrigin(destination);
    setDestination(temp);
  };

  const handleSearch = () => {
    if (!origin.trim() || !destination.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen kalkış ve varış havalimanı kodlarını girin.');
      return;
    }
    if (origin.trim().toUpperCase() === destination.trim().toUpperCase()) {
      Alert.alert('Hatalı Rota', 'Kalkış ve varış havalimanı aynı olamaz.');
      return;
    }

    navigation.navigate('FlightResults', {
      origin: origin.trim().toUpperCase(),
      destination: destination.trim().toUpperCase(),
      departureDate,
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Üst Başlık */}
        <View style={styles.header}>
          <Text style={styles.greeting}>Nereye uçmak istersin?</Text>
          <Text style={styles.subtitle}>Canlı uçuş verileriyle en uygun bileti bul</Text>
        </View>

        {/* Arama Kartı */}
        <View style={styles.card}>
          {/* Nereden */}
          <Text style={styles.label}>Nereden (IATA Kodu)</Text>
          <View style={styles.inputRow}>
            <PlaneTakeoff size={20} color="#2563EB" />
            <TextInput
              style={styles.input}
              value={origin}
              onChangeText={setOrigin}
              placeholder="Örn: IST"
              autoCapitalize="characters"
              maxLength={3}
            />
          </View>

          {/* Yer Değiştirme Butonu */}
          <TouchableOpacity style={styles.swapButton} onPress={swapLocations}>
            <ArrowUpDown size={18} color="#2563EB" />
          </TouchableOpacity>

          {/* Nereye */}
          <Text style={styles.label}>Nereye (IATA Kodu)</Text>
          <View style={styles.inputRow}>
            <PlaneLanding size={20} color="#2563EB" />
            <TextInput
              style={styles.input}
              value={destination}
              onChangeText={setDestination}
              placeholder="Örn: ESB"
              autoCapitalize="characters"
              maxLength={3}
            />
          </View>

          {/* Tarih */}
          <Text style={[styles.label, { marginTop: 14 }]}>Gidiş Tarihi (YYYY-AA-GG)</Text>
          <View style={styles.inputRow}>
            <Calendar size={20} color="#2563EB" />
            <TextInput
              style={styles.input}
              value={departureDate}
              onChangeText={setDepartureDate}
              placeholder="2026-11-25"
            />
          </View>

          {/* Yolcu ve Kabin Sınıfı */}
          <View style={styles.optionsRow}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.label}>Yolcu</Text>
              <View style={styles.counterBox}>
                <Users size={18} color="#475569" />
                <TouchableOpacity
                  onPress={() => setPassengersCount(Math.max(1, passengersCount - 1))}
                  style={styles.counterBtn}
                >
                  <Text style={styles.counterBtnText}>-</Text>
                </TouchableOpacity>
                <Text style={styles.counterValue}>{passengersCount}</Text>
                <TouchableOpacity
                  onPress={() => setPassengersCount(Math.min(6, passengersCount + 1))}
                  style={styles.counterBtn}
                >
                  <Text style={styles.counterBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.label}>Sınıf</Text>
              <TouchableOpacity
                style={styles.classSelector}
                onPress={() => setCabinClass(cabinClass === 'Economy' ? 'Business' : 'Economy')}
              >
                <Text style={styles.classText}>{cabinClass}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Ara Butonu */}
          <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
            <Search size={20} color="#FFF" />
            <Text style={styles.searchBtnText}>Uçuş Ara</Text>
          </TouchableOpacity>
        </View>

        {/* Hızlı Seçim Çipleri */}
        <Text style={styles.sectionTitle}>Popüler Havalimanları (Varış için dokun)</Text>
        <View style={styles.chipsContainer}>
          {POPULAR_AIRPORTS.map((item) => (
            <TouchableOpacity
              key={item.code}
              style={styles.chip}
              onPress={() => setDestination(item.code)}
            >
              <Text style={styles.chipCode}>{item.code}</Text>
              <Text style={styles.chipCity}>{item.city}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  scrollContent: { padding: 20 },
  header: { marginBottom: 20, marginTop: 10 },
  greeting: { fontSize: 26, fontWeight: '800', color: '#0F172A' },
  subtitle: { fontSize: 14, color: '#64748B', marginTop: 4 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  label: { fontSize: 12, fontWeight: '600', color: '#64748B', marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 48,
    backgroundColor: '#F8FAFC',
  },
  input: { flex: 1, marginLeft: 10, fontSize: 16, fontWeight: '600', color: '#0F172A' },
  swapButton: {
    alignSelf: 'flex-end',
    backgroundColor: '#EFF6FF',
    padding: 8,
    borderRadius: 20,
    marginVertical: 6,
  },
  optionsRow: { flexDirection: 'row', marginTop: 14 },
  counterBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 46,
  },
  counterBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  counterBtnText: { fontSize: 18, fontWeight: '700', color: '#2563EB' },
  counterValue: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  classSelector: {
    borderWidth: 1,
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    height: 46,
    justifyContent: 'center',
    alignItems: 'center',
  },
  classText: { color: '#2563EB', fontWeight: '700', fontSize: 15 },
  searchBtn: {
    flexDirection: 'row',
    backgroundColor: '#2563EB',
    borderRadius: 12,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    gap: 8,
  },
  searchBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#334155', marginTop: 24, marginBottom: 10 },
  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: '#FFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipCode: { fontWeight: '800', color: '#2563EB', fontSize: 13 },
  chipCity: { color: '#475569', fontSize: 13 },
});