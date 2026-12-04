
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';

import { useBooking } from '../context/BookingContext';

const ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const LEFT_COLS = ['A', 'B', 'C'];
const RIGHT_COLS = ['D', 'E', 'F'];

const OCCUPIED_SEATS = [
  '1B', '2D', '3A', '4F',
  '5C', '6E', '8B', '9D',
];

export default function SeatSelectionScreen({ navigation }) {
  const {
    selectedSeats,
    setSelectedSeats,
    passengersCount,
  } = useBooking();

  // Koltuk seçme ve seçim kaldırma
  const handleSeatPress = (code, row) => {
    if (OCCUPIED_SEATS.includes(code)) return;

    const alreadySelected = selectedSeats.some(
      (seat) => seat.code === code
    );

    if (alreadySelected) {
      setSelectedSeats(
        selectedSeats.filter((seat) => seat.code !== code)
      );
      return;
    }

    if (selectedSeats.length >= passengersCount) {
      Alert.alert(
        'Koltuk Sınırı',
        `En fazla ${passengersCount} koltuk seçebilirsiniz.`
      );
      return;
    }

    const extraFee = row === 1 || row === 5 ? 250 : 0;

    setSelectedSeats([
      ...selectedSeats,
      { code, extraFee },
    ]);
  };

  // Devam etmeden önce koltuk sayısını kontrol et
  const handleContinue = () => {
    if (selectedSeats.length !== passengersCount) {
      Alert.alert(
        'Koltuk Seçimi',
        `${passengersCount} yolcu için ${passengersCount} koltuk seçmelisiniz.`
      );
      return;
    }

    navigation.navigate('Checkout');
  };

  // Koltukları ekrana çiz
  const renderSeat = (row, col) => {
    const code = `${row}${col}`;

    const isOccupied = OCCUPIED_SEATS.includes(code);

    const isSelected = selectedSeats.some(
      (seat) => seat.code === code
    );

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

  const totalSeatExtra = selectedSeats.reduce(
    (total, seat) => total + (seat.extraFee || 0),
    0
  );

  return (
    <View style={styles.container}>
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
          ▲ UÇAK ÖN KISMI ▲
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
            Seçilen Koltuklar ({selectedSeats.length}/{passengersCount})
          </Text>

          <Text style={styles.footerValue}>
            {selectedSeats.length > 0
              ? selectedSeats.map((seat) => seat.code).join(', ')
              : 'Henüz seçilmedi'}
          </Text>

          <Text style={styles.feeText}>
            Ek koltuk ücreti: {totalSeatExtra} ₺
          </Text>
        </View>

        <TouchableOpacity
          style={styles.continueBtn}
          onPress={handleContinue}
        >
          <Text style={styles.continueText}>
            Ödemeye Geç
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },

  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 12,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  legendBox: {
    width: 16,
    height: 16,
    borderRadius: 4,
  },

  legendText: { fontSize: 12, color: '#475569' },

  cabin: {
    padding: 20,
    alignItems: 'center',
  },

  cockpitText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 16,
  },

  seatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },

  sideGroup: {
    flexDirection: 'row',
    gap: 6,
  },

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

  occupiedSeat: {
    backgroundColor: '#CBD5E1',
    opacity: 0.35,
  },

  selectedSeat: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  seatText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },

  summary: {
    flex: 1,
    marginRight: 8,
  },

  footerLabel: {
    fontSize: 12,
    color: '#64748B',
  },

  footerValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },

  feeText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
  },

  continueBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
  },

  continueText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
