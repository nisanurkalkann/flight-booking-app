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
  Plane,
  Sparkles,
  ChevronRight,
} from 'lucide-react-native';
import { useBooking } from '../context/BookingContext';

const AIRPORTS = [
  { code: 'IST', city: 'İSTANBUL' },
  { code: 'SAW', city: 'İSTANBUL (SABİHA GÖKÇEN)' },
  { code: 'ESB', city: 'ANKARA' },
  { code: 'ADB', city: 'İZMİR' },
  { code: 'AYT', city: 'ANTALYA' },
  { code: 'TZX', city: 'TRABZON' },
  { code: 'ADA', city: 'ADANA' },
  { code: 'GZT', city: 'GAZİANTEP' },
  { code: 'BJV', city: 'BODRUM' },
  { code: 'DLM', city: 'DALAMAN' },
  { code: 'LHR', city: 'LONDRA' },
  { code: 'CDG', city: 'PARİS' },
  { code: 'FRA', city: 'FRANKFURT' },
  { code: 'AMS', city: 'AMSTERDAM' },
];

const POPULAR_AIRPORTS = AIRPORTS.slice(0, 5);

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

const resolveToIataCode = (input) => {
  const normalized = normalizeText(input);
  if (!normalized) return '';
  const exactMatch = AIRPORTS.find(
    (a) =>
      a.code === normalized ||
      normalizeText(a.city) === normalized ||
      normalizeText(a.city).startsWith(normalized)
  );
  if (exactMatch) return exactMatch.code;
  return normalized.slice(0, 3);
};

export default function HomeScreen({ navigation }) {
  const {
    tripType,
    setTripType,
    returnDate,
    setReturnDate,
    passengersCount,
    setPassengersCount,
    cabinClass,
    setCabinClass,
    resetBookingSelections,
    language,
  } = useBooking();

  const [origin, setOrigin] = useState('İSTANBUL');
  const [destination, setDestination] = useState('ANKARA');
  const [departureDate, setDepartureDate] = useState('2026-12-10');

  const [focusedField, setFocusedField] = useState(null);
  const [passengerLimitWarning, setPassengerLimitWarning] = useState(false);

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
      Alert.alert('Hatalı Rota', 'Kalkış ve varış noktası aynı olamaz.');
      return;
    }

    if (tripType === 'round-trip' && !returnDate.trim()) {
      Alert.alert('Eksik Tarih', 'Lütfen dönüş tarihini girin.');
      return;
    }

    resetBookingSelections();

    navigation.navigate('FlightResults', {
      origin: originCode,
      destination: destinationCode,
      departureDate,
      returnDate: tripType === 'round-trip' ? returnDate : null,
      step: 'outbound',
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
        {/* Üst Uygulama Markası: SkyRoute */}
        <View style={styles.brandBar}>
          <View style={styles.brandLogoRow}>
            <View style={styles.brandIconBox}>
              <Plane size={18} color="#FFFFFF" />
            </View>
            <Text style={styles.brandTitle}>SkyRoute</Text>
          </View>
          <View style={styles.brandBadge}>
            <Text style={styles.brandBadgeText}>{language}</Text>
          </View>
        </View>

        <View style={styles.header}>
          <Text style={styles.greeting}>
            {language === 'EN' ? 'Where would you like to fly?' : 'Nereye uçmak istersin?'}
          </Text>
          <Text style={styles.subtitle}>
            {language === 'EN'
              ? 'Find the best one-way or round-trip flights'
              : 'Tek yön veya gidiş-dönüş en uygun bileti bul'}
          </Text>
        </View>

        {/* Yılbaşı Özel Kampanya Banner */}
        <TouchableOpacity
          style={styles.promoCard}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Campaigns')}
        >
          <View style={styles.promoIconCircle}>
            <Sparkles size={20} color="#DC2626" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.promoBadgeText}>YILBAŞI ÖZEL KAMPANYA</Text>
            <Text style={styles.promoTitle}>Tüm Uçuşlarda %15 İndirim!</Text>
            <Text style={styles.promoSub}>
              Kupon Kodu: <Text style={{ fontWeight: '800' }}>YILBASI15</Text> • Detaylar için dokun
            </Text>
          </View>
          <ChevronRight size={20} color="#DC2626" />
        </TouchableOpacity>

        <View style={styles.card}>
          {/* Tek Yön / Gidiş-Dönüş Seçici */}
          <View style={styles.tripToggleContainer}>
            <TouchableOpacity
              style={[
                styles.tripToggleBtn,
                tripType === 'one-way' && styles.tripToggleBtnActive,
              ]}
              onPress={() => setTripType('one-way')}
            >
              <Text
                style={[
                  styles.tripToggleText,
                  tripType === 'one-way' && styles.tripToggleTextActive,
                ]}
              >
                Tek Yön
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tripToggleBtn,
                tripType === 'round-trip' && styles.tripToggleBtnActive,
              ]}
              onPress={() => setTripType('round-trip')}
            >
              <Text
                style={[
                  styles.tripToggleText,
                  tripType === 'round-trip' && styles.tripToggleTextActive,
                ]}
              >
                Gidiş - Dönüş
              </Text>
            </TouchableOpacity>
          </View>

          {/* Nereden */}
          <Text style={styles.label}>Nereden (Şehir veya Kod)</Text>
          <View style={styles.inputRow}>
            <PlaneTakeoff size={20} color="#2563EB" />
            <TextInput
              style={styles.input}
              value={origin}
              onChangeText={(text) => {
                setOrigin(text.toLocaleUpperCase('tr-TR'));
                setFocusedField('origin');
              }}
              onFocus={() => setFocusedField('origin')}
              placeholder="Örn: İSTANBUL veya IST"
              autoCapitalize="characters"
            />
          </View>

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

          {/* Yer Değiştirme */}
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
              onChangeText={(text) => {
                setDestination(text.toLocaleUpperCase('tr-TR'));
                setFocusedField('destination');
              }}
              onFocus={() => setFocusedField('destination')}
              placeholder="Örn: ANKARA veya ESB"
              autoCapitalize="characters"
            />
          </View>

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

          {/* Tarih Alanları */}
          <View style={styles.dateRow}>
            <View style={{ flex: 1, marginRight: tripType === 'round-trip' ? 6 : 0 }}>
              <Text style={[styles.label, { marginTop: 14 }]}>Gidiş Tarihi</Text>
              <View style={styles.inputRow}>
                <Calendar size={18} color="#2563EB" />
                <TextInput
                  style={styles.input}
                  value={departureDate}
                  onChangeText={setDepartureDate}
                  placeholder="2026-12-10"
                />
              </View>
            </View>

            {tripType === 'round-trip' && (
              <View style={{ flex: 1, marginLeft: 6 }}>
                <Text style={[styles.label, { marginTop: 14 }]}>Dönüş Tarihi</Text>
                <View style={styles.inputRow}>
                  <Calendar size={18} color="#16A34A" />
                  <TextInput
                    style={styles.input}
                    value={returnDate}
                    onChangeText={setReturnDate}
                    placeholder="2026-12-15"
                  />
                </View>
              </View>
            )}
          </View>

          {/* Yolcu ve Sınıf */}
          <View style={styles.optionsRow}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.label}>Yolcu (Max 6)</Text>
              <View style={styles.counterBox}>
                <Users size={18} color="#475569" />
                <TouchableOpacity onPress={handleDecreasePassenger} style={styles.counterBtn}>
                  <Text style={styles.counterBtnText}>-</Text>
                </TouchableOpacity>
                <Text style={styles.counterValue}>{passengersCount}</Text>
                <TouchableOpacity onPress={handleIncreasePassenger} style={styles.counterBtn}>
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

          {passengerLimitWarning && (
            <View style={styles.warningBox}>
              <AlertCircle size={15} color="#DC2626" />
              <Text style={styles.warningText}>
                Tek seferde en fazla 6 yolcu için bilet alabilirsiniz.
              </Text>
            </View>
          )}

          <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
            <Search size={20} color="#FFF" />
            <Text style={styles.searchBtnText}>Uçuş Ara</Text>
          </TouchableOpacity>
        </View>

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
  brandBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  brandLogoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandIconBox: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#2563EB',
    letterSpacing: -0.3,
  },
  brandBadge: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  brandBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#334155',
  },
  header: { marginBottom: 14 },
  greeting: { fontSize: 24, fontWeight: '800', color: '#0F172A' },
  subtitle: { fontSize: 13, color: '#64748B', marginTop: 3 },
  promoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
    gap: 12,
  },
  promoIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  promoBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#DC2626',
    letterSpacing: 0.4,
  },
  promoTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#991B1B',
    marginTop: 1,
  },
  promoSub: {
    fontSize: 12,
    color: '#B91C1C',
    marginTop: 2,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  tripToggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 4,
    marginBottom: 16,
  },
  tripToggleBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  tripToggleBtnActive: {
    backgroundColor: '#2563EB',
  },
  tripToggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  tripToggleTextActive: {
    color: '#FFFFFF',
  },
  label: { fontSize: 12, fontWeight: '600', color: '#64748B', marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 46,
    backgroundColor: '#F8FAFC',
  },
  input: { flex: 1, marginLeft: 8, fontSize: 14, fontWeight: '600', color: '#0F172A' },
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
  dateRow: { flexDirection: 'row' },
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
  warningText: { color: '#DC2626', fontSize: 12, fontWeight: '600', flex: 1 },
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