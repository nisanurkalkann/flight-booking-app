import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useBooking, buildFlightSeatKey } from '../context/BookingContext';

const ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const LEFT_COLS = ['A', 'B', 'C'];
const RIGHT_COLS = ['D', 'E', 'F'];

const DEFAULT_OCCUPIED_SEATS = [
  '1B', '2D', '3A', '4F',
  '5C', '6E', '8B', '9D',
];

export default function SeatSelectionScreen({ navigation }) {
  const {
    tripType,
    selectedFlight,
    selectedReturnFlight,
    selectedSeats,
    setSelectedSeats,
    selectedReturnSeats,
    setSelectedReturnSeats,
    passengersCount,
  } = useBooking();

  // 'outbound' (Gidiş) veya 'return' (Dönüş) aşaması
  const [leg, setLeg] = useState('outbound');
  const [cloudOccupiedSeats, setCloudOccupiedSeats] = useState([]);
  const [loadingSeats, setLoadingSeats] = useState(true);

  const isRoundTrip = tripType === 'round-trip' && Boolean(selectedReturnFlight);
  const activeFlight = leg === 'outbound' ? selectedFlight : selectedReturnFlight;
  const activeSelectedSeats = leg === 'outbound' ? selectedSeats : (selectedReturnSeats || []);
  const setActiveSelectedSeats = leg === 'outbound' ? setSelectedSeats : setSelectedReturnSeats;

  // Aktif bacağın (Gidiş veya Dönüş) buluttaki dolu koltuklarını canlı dinle
  useEffect(() => {
    const seatKey = buildFlightSeatKey(activeFlight);
    if (!seatKey) {
      setLoadingSeats(false);
      return;
    }

    setLoadingSeats(true);
    const seatDocRef = doc(db, 'occupiedSeats', seatKey);

    const unsubscribe = onSnapshot(
      seatDocRef,
      (snapshot) => {
        const remoteSeats = snapshot.exists() ? snapshot.data().seats || [] : [];
        setCloudOccupiedSeats(remoteSeats);

        setActiveSelectedSeats((prevSelected = []) =>
          prevSelected.filter((seat) => !remoteSeats.includes(seat.code))
        );

        setLoadingSeats(false);
      },
      (error) => {
        console.warn('Canlı koltuk dinleme uyarısı:', error.message);
        setLoadingSeats(false);
      }
    );

    return () => unsubscribe();
  }, [activeFlight, leg]);

  const allOccupiedSeats = Array.from(
    new Set([...DEFAULT_OCCUPIED_SEATS, ...cloudOccupiedSeats])
  );

  const handleSeatPress = (code, row) => {
    if (allOccupiedSeats.includes(code)) return;

    const alreadySelected = activeSelectedSeats.some((seat) => seat.code === code);

    if (alreadySelected) {
      setActiveSelectedSeats(
        activeSelectedSeats.filter((seat) => seat.code !== code)
      );
      return;
    }

    if (activeSelectedSeats.length >= passengersCount) {
      Alert.alert(
        'Koltuk Sınırı',
        `Bu uçuş için en fazla ${passengersCount} koltuk seçebilirsiniz.`
      );
      return;
    }

    const extraFee = row === 1 || row === 5 ? 250 : 0;

    setActiveSelectedSeats([
      ...activeSelectedSeats,
      { code, extraFee },
    ]);
  };

  const handleContinue = () => {
    if (activeSelectedSeats.length !== passengersCount) {
      Alert.alert(
        'Koltuk Seçimi',
        `${passengersCount} yolcu için ${passengersCount} koltuk seçmelisiniz.`
      );
      return;
    }

    // Gidiş-Dönüş ise ve henüz gidiş bacağındaysak Dönüş koltuğu seçimine geç
    if (isRoundTrip && leg === 'outbound') {
      setLeg('return');
      return;
    }

    navigation.navigate('Checkout');
  };

  const renderSeat = (row, col) => {
    const code = `${row}${col}`;
    const isOccupied = allOccupiedSeats.includes(code);
    const isSelected = activeSelectedSeats.some((seat) => seat.code === code);
    const isExtraLegroom = row === 1 || row === 5;

    return (
      <TouchableOpacity
        key={code}
        disabled={isOccupied}
        onPress={() => handleSeatPress(code, row)}
        style={[
          styles.seat,
          isExtraLegroom && styles.extraSeat,
          isOccupied && styles.occupiedSeat,
          isSelected && styles.selectedSeat,
        ]}
      >
        <Text
          style={[
            styles.seatText,
            isOccupied && { color: '#94A3B8' },
            isSelected && { color: '#FFF' },
          ]}
        >
          {code}
        </Text>
      </TouchableOpacity>
    );
  };

  const outboundExtra = (selectedSeats || []).reduce((t, s) => t + (s.extraFee || 0), 0);
  const returnExtra = (selectedReturnSeats || []).reduce((t, s) => t + (s.extraFee || 0), 0);
  const totalSeatExtra = outboundExtra + (isRoundTrip ? returnExtra : 0);

  if (loadingSeats) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Güncel koltuk durumu kontrol ediliyor...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Gidiş - Dönüş Aşama Göstergesi */}
      {isRoundTrip && (
        <View style={styles.legBanner}>
          <TouchableOpacity
            style={[styles.legTab, leg === 'outbound' && styles.legTabActive]}
            onPress={() => setLeg('outbound')}
          >
            <Text style={[styles.legTabText, leg === 'outbound' && styles.legTabTextActive]}>
              1. Gidiş ({selectedFlight?.flightNumber})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.legTab, leg === 'return' && styles.legTabActive]}
            onPress={() => {
              if (selectedSeats.length === passengersCount) {
                setLeg('return');
              } else {
                Alert.alert('Önce Gidiş', 'Önce gidiş uçuşu koltuklarını seçmelisiniz.');
              }
            }}
          >
            <Text style={[styles.legTabText, leg === 'return' && styles.legTabTextActive]}>
              2. Dönüş ({selectedReturnFlight?.flightNumber})
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Renk Açıklamaları */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendBox, { backgroundColor: '#E2E8F0' }]} />
          <Text style={styles.legendText}>Boş</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendBox, { borderColor: '#F59E0B', borderWidth: 2 }]} />
          <Text style={styles.legendText}>Geniş (+250₺)</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendBox, { backgroundColor: '#2563EB' }]} />
          <Text style={styles.legendText}>Seçili</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendBox, { backgroundColor: '#CBD5E1', opacity: 0.4 }]} />
          <Text style={styles.legendText}>Dolu</Text>
        </View>
      </View>

      {/* Uçak Kabini */}
      <ScrollView contentContainerStyle={styles.cabin}>
        <Text style={styles.cockpitText}>
          ▲ {leg === 'outbound' ? 'GİDİŞ UÇAĞI ÖN KISMI' : 'DÖNÜŞ UÇAĞI ÖN KISMI'} ▲
        </Text>

        {ROWS.map((row) => (
          <View key={row} style={styles.seatRow}>
            <View style={styles.sideGroup}>
              {LEFT_COLS.map((col) => renderSeat(row, col))}
            </View>
            <Text style={styles.rowNumber}>{row}</Text>
            <View style={styles.sideGroup}>
              {RIGHT_COLS.map((col) => renderSeat(row, col))}
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Alt Onay Çubuğu */}
      <View style={styles.footer}>
        <View style={styles.summary}>
          <Text style={styles.footerLabel}>
            {leg === 'outbound' ? 'Gidiş Koltukları' : 'Dönüş Koltukları'} ({activeSelectedSeats.length}/{passengersCount})
          </Text>
          <Text style={styles.footerValue}>
            {activeSelectedSeats.length > 0
              ? activeSelectedSeats.map((seat) => seat.code).join(', ')
              : 'Henüz seçilmedi'}
          </Text>
          <Text style={styles.feeText}>
            Toplam ek koltuk ücreti: {totalSeatExtra} ₺
          </Text>
        </View>

        <TouchableOpacity style={styles.continueBtn} onPress={handleContinue}>
          <Text style={styles.continueText}>
            {isRoundTrip && leg === 'outbound' ? 'Dönüş Koltuğu ➔' : 'Ödemeye Geç'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  legBanner: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    padding: 4,
    margin: 10,
    marginBottom: 4,
    borderRadius: 10,
  },
  legTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  legTabActive: { backgroundColor: '#2563EB' },
  legTabText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  legTabTextActive: { color: '#FFFFFF' },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 12,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendBox: { width: 16, height: 16, borderRadius: 4 },
  legendText: { fontSize: 12, color: '#475569' },
  cabin: { padding: 20, alignItems: 'center' },
  cockpitText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 16,
  },
  seatRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  sideGroup: { flexDirection: 'row', gap: 6 },
  rowNumber: {
    width: 28,
    textAlign: 'center',
    fontWeight: '700',
    color: '#64748B',
  },
  seat: {
    width: 42,
    height: 42,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  extraSeat: {
    borderWidth: 2,
    borderColor: '#F59E0B',
    backgroundColor: '#FEF3C7',
  },
  occupiedSeat: { backgroundColor: '#CBD5E1', opacity: 0.35 },
  selectedSeat: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  seatText: { fontSize: 12, fontWeight: '700', color: '#1E293B' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  summary: { flex: 1, marginRight: 8 },
  footerLabel: { fontSize: 12, color: '#64748B' },
  footerValue: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  feeText: { fontSize: 12, color: '#64748B', marginTop: 3 },
  continueBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
  },
  continueText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
});