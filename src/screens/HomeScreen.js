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
import {
  PlaneTakeoff,
  PlaneLanding,
  ArrowUpDown,
  Calendar,
  Users,
  Search,
  AlertCircle,
} from 'lucide-react-native';
import { useBooking } from '../context/BookingContext';

// Şehir - IATA Kodu Eşleştirme Sözlüğü
const AIRPORTS = [
  { code: 'IST', city: 'İSTANBUL', name: 'İstanbul Havalimanı' },
  { code: 'SAW', city: 'İSTANBUL (SABİHA GÖKÇEN)', name: 'Sabiha Gökçen Havalimanı' },
  { code: 'ESB', city: 'ANKARA', name: 'Esenboğa Havalimanı' },
  { code: 'ADB', city: 'İZMİR', name: 'Adnan Menderes Havalimanı' },
  { code: 'AYT', city: 'ANTALYA', name: 'Antalya Havalimanı' },
  { code: 'TZX', city: 'TRABZON', name: 'Trabzon Havalimanı' },
  { code: 'ADA', city: 'ADANA', name: 'Şakirpaşa / Çukurova Havalimanı' },
  { code: 'GZT', city: 'GAZİANTEP', name: 'Oğuzeli Havalimanı' },
  { code: 'BJV', city: 'BODRUM', name: 'Milas-Bodrum Havalimanı' },
  { code: 'DLM', city: 'DALAMAN', name: 'Dalaman Havalimanı' },
  { code: 'LHR', city: 'LONDRA', name: 'Heathrow Havalimanı' },
  { code: 'CDG', city: 'PARİS', name: 'Charles de Gaulle' },
  { code: 'FRA', city: 'FRANKFURT', name: 'Frankfurt Havalimanı' },
  { code: 'AMS', city: 'AMSTERDAM', name: 'Schiphol Havalimanı' },
];

const POPULAR_AIRPORTS = AIRPORTS.slice(0, 5);

// Türkçe karakterleri normalize ederek karşılaştırma yapar (örn: izmir -> IZMIR)
const normalizeText = (text) =>
  text
    .trim()
    .toLocaleUpperCase('tr-TR')
    .replace(/İ/g, 'I')
    .replace(/Ş/g, 'S')
    .replace(/Ğ/g, 'G')
    .replace(/Ü/g, 'U')
    .replace(/Ö/g, 'O')
    .replace(/Ç/g, 'C');

// Kullanıcının girdiği şehir adını veya kodu IATA koduna çevirir
const resolveToIataCode = (input) => {
  const normalized = normalizeText(input);
  if (!normalized) return '';

  // 1. Tam IATA kodu veya şehir eşleşmesi ara
  const exactMatch = AIRPORTS.find(
    (a) =>
      a.code === normalized ||
      normalizeText(a.city) === normalized ||
      normalizeText(a.city).startsWith(normalized)
  );
  if (exactMatch) return exactMatch.code;

  // 2. Parantez içi kod varsa ayıkla (Örn: "İSTANBUL (IST)" -> "IST")
  const codeInParens = normalized.match(/\(([A-Z]{3})\)/);
  if (codeInParens) return codeInParens[1];

  // 3. Hiçbiri yoksa girilen 3 harfli kodu doğrudan döndür
  return normalized.slice(0, 3);
};

export default function HomeScreen({ navigation }) {
  const { passengersCount, setPassengersCount, cabinClass, setCabinClass } = useBooking();

  const [origin, setOrigin] = useState('İSTANBUL');
  const [destination, setDestination] = useState('ANKARA');
  const [departureDate, setDepartureDate] = useState('2026-12-10');

  const [focusedField, setFocusedField] = useState(null); // 'origin' | 'destination' | null
  const [passengerLimitWarning, setPassengerLimitWarning] = useState(false);

  const handleOriginChange = (text) => {
    setOrigin(text.toLocaleUpperCase('tr-TR'));
    setFocusedField('origin');
  };

  const handleDestinationChange = (text) => {
    setDestination(text.toLocaleUpperCase('tr-TR'));
    setFocusedField('destination');
  };

  const swapLocations = () => {
    const temp = origin;
    setOrigin(destination);
    setDestination(temp);
    setFocusedField(null);
  };

  const handleIncreasePassenger = () => {
    if (passengersCount >= 6) {
      setPassengerLimitWarning(true);
      return;
    }
    setPassengerLimitWarning(false);
    setPassengersCount(passengersCount + 1);
  };

  const handleDecreasePassenger = () => {
    setPassengerLimitWarning(false);
    setPassengersCount(Math.max(1, passengersCount - 1));
  };

  const getFilteredAirports = (query) => {
    const normalizedQuery = normalizeText(query);
    if (!normalizedQuery) return POPULAR_AIRPORTS;

    return AIRPORTS.filter(
      (airport) =>
        normalizeText(airport.city).includes(normalizedQuery) ||
        airport.code.includes(normalizedQuery)
    );
  };

  const handleSearch = () => {
    setFocusedField(null);

    if (!origin.trim() || !destination.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen kalkış ve varış şehirlerini girin.');
      return;
    }

    const originCode = resolveToIataCode(origin);
    const destinationCode = resolveToIataCode(destination);

    if (originCode === destinationCode) {
      Alert.alert('Hatalı Rota', 'Kalkış ve varış şehri/havalimanı aynı olamaz.');
      return;
    }

    navigation.navigate('FlightResults', {
      origin: originCode,
      destination: destinationCode,
      departureDate,
    });
  };

  const originSuggestions = focusedField === 'origin' ? getFilteredAirports(origin) : [];
  const destinationSuggestions =
    focusedField === 'destination' ? getFilteredAirports(destination) : [];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Üst Başlık */}
        <View style={styles.header}>
          <Text style={styles.greeting}>Nereye uçmak istersin?</Text>
          <Text style={styles.subtitle}>Şehir adı veya havalimanı kodu ile en uygun bileti bul</Text>
        </View>

        {/* Arama Kartı */}
        <View style={styles.card}>
          {/* Nereden */}
          <Text style={styles.label}>Nereden (Şehir veya Kod)</Text>
          <View style={styles.inputRow}>
            <PlaneTakeoff size={20} color="#2563EB" />
            <TextInput
              style={styles.input}
              value={origin}
              onChangeText={handleOriginChange}
              onFocus={() => setFocusedField('origin')}
              placeholder="Örn: İSTANBUL veya IST"
              autoCapitalize="characters"
            />
          </View>

          {/* Nereden Otomatik Tamamlama Listesi */}
          {originSuggestions.length > 0 && (
            <View style={styles.suggestionBox}>
              {originSuggestions.slice(0, 4).map((item) => (
                <TouchableOpacity
                  key={item.code}
                  style={styles.suggestionItem}
                  onPress={() => {
                    setOrigin(item.city);
                    setFocusedField(null);
                  }}
                >
                  <Text style={styles.suggestionCity}>{item.city}</Text>
                  <Text style={styles.suggestionCode}>{item.code}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Yer Değiştirme Butonu */}
          <TouchableOpacity style={styles.swapButton} onPress={swapLocations}>
            <ArrowUpDown size={18} color="#2563EB" />
          </TouchableOpacity>

          {/* Nereye */}
          <Text style={styles.label}>Nereye (Şehir veya Kod)</Text>
          <View style={styles.inputRow}>
            <PlaneLanding size={20} color="#2563EB" />
            <TextInput
              style={styles.input}
              value={destination}
              onChangeText={handleDestinationChange}
              onFocus={() => setFocusedField('destination')}
              placeholder="Örn: ANKARA veya ESB"
              autoCapitalize="characters"
            />
          </View>

          {/* Nereye Otomatik Tamamlama Listesi */}
          {destinationSuggestions.length > 0 && (
            <View style={styles.suggestionBox}>
              {destinationSuggestions.slice(0, 4).map((item) => (
                <TouchableOpacity
                  key={item.code}
                  style={styles.suggestionItem}
                  onPress={() => {
                    setDestination(item.city);
                    setFocusedField(null);
                  }}
                >
                  <Text style={styles.suggestionCity}>{item.city}</Text>
                  <Text style={styles.suggestionCode}>{item.code}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Tarih */}
          <Text style={[styles.label, { marginTop: 14 }]}>Gidiş Tarihi (YYYY-AA-GG)</Text>
          <View style={styles.inputRow}>
            <Calendar size={20} color="#2563EB" />
            <TextInput
              style={styles.input}
              value={departureDate}
              onChangeText={setDepartureDate}
              placeholder="2026-12-10"
            />
          </View>

          {/* Yolcu ve Kabin Sınıfı */}
          <View style={styles.optionsRow}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.label}>Yolcu (Max 6)</Text>
              <View style={styles.counterBox}>
                <Users size={18} color="#475569" />
                <TouchableOpacity
                  onPress={handleDecreasePassenger}
                  style={styles.counterBtn}
                >
                  <Text style={styles.counterBtnText}>-</Text>
                </TouchableOpacity>
                <Text style={styles.counterValue}>{passengersCount}</Text>
                <TouchableOpacity
                  onPress={handleIncreasePassenger}
                  style={styles.counterBtn}
                >
                  <Text
                    style={[
                      styles.counterBtnText,
                      passengersCount >= 6 && styles.counterBtnDisabled,
                    ]}
                  >
                    +
                  </Text>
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

          {/* Maksimum Yolcu Sınırı Uyarı Mesajı */}
          {passengerLimitWarning && (
            <View style={styles.warningBox}>
              <AlertCircle size={15} color="#DC2626" />
              <Text style={styles.warningText}>
                Tek seferde en fazla 6 yolcu için bilet alabilirsiniz.
              </Text>
            </View>
          )}

          {/* Ara Butonu */}
          <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
            <Search size={20} color="#FFF" />
            <Text style={styles.searchBtnText}>Uçuş Ara</Text>
          </TouchableOpacity>
        </View>

        {/* Hızlı Seçim Çipleri */}
        <Text style={styles.sectionTitle}>Popüler Şehirler (Varış için dokun)</Text>
        <View style={styles.chipsContainer}>
          {POPULAR_AIRPORTS.map((item) => (
            <TouchableOpacity
              key={item.code}
              style={styles.chip}
              onPress={() => {
                setDestination(item.city);
                setFocusedField(null);
              }}
            >
              <Text style={styles.chipCity}>{item.city}</Text>
              <Text style={styles.chipCode}>({item.code})</Text>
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
  input: { flex: 1, marginLeft: 10, fontSize: 15, fontWeight: '600', color: '#0F172A' },
  suggestionBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    marginTop: 4,
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  suggestionCity: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  suggestionCode: {
    fontSize: 12,
    fontWeight: '800',
    color: '#2563EB',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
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
  counterBtnDisabled: { color: '#94A3B8' },
  counterValue: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 10,
    gap: 6,
  },
  warningText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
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
    gap: 5,
  },
  chipCode: { fontWeight: '800', color: '#2563EB', fontSize: 12 },
  chipCity: { fontWeight: '600', color: '#334155', fontSize: 13 },
});