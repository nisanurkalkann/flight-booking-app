
import React, { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';

import { CreditCard, CheckCircle2 } from 'lucide-react-native';

import { useBooking } from '../context/BookingContext';

export default function CheckoutScreen({ navigation }) {
  const {
    selectedFlight,
    selectedSeats,
    passengersCount,
    cabinClass,
    completeBooking,
  } = useBooking();

  // Her yolcu için ayrı bilgi alanları oluştur
  const [passengers, setPassengers] = useState(
    Array.from({ length: passengersCount }, () => ({
      fullName: '',
      email: '',
    }))
  );

  const [cardNumber, setCardNumber] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Yolcu bilgilerindeki değişiklikleri güncelle
  const updatePassenger = (index, field, value) => {
    setPassengers((previousPassengers) =>
      previousPassengers.map((passenger, i) =>
        i === index
          ? { ...passenger, [field]: value }
          : passenger
      )
    );
  };

  // Toplam fiyat hesaplama
  const classMultiplier = cabinClass === 'Business' ? 1.8 : 1;

  const baseTotal = selectedFlight
    ? Math.round(
        selectedFlight.price * classMultiplier * passengersCount
      )
    : 0;

  const seatExtra = selectedSeats.reduce(
    (total, seat) => total + (seat.extraFee || 0),
    0
  );

  const grandTotal = baseTotal + seatExtra;

  // Ödeme işlemi
  const handlePayment = async () => {
    if (isProcessing) return;

    if (!selectedFlight) {
      Alert.alert('Hata', 'Uçuş bilgisi bulunamadı.');
      return;
    }

    if (selectedSeats.length !== passengersCount) {
      Alert.alert('Koltuk Hatası', 'Her yolcu için bir koltuk seçmelisiniz.');
      return;
    }

    const invalidPassenger = passengers.some(
      (passenger) =>
        !passenger.fullName.trim() ||
        !passenger.email.includes('@')
    );

    if (invalidPassenger) {
      Alert.alert(
        'Eksik Bilgi',
        'Lütfen bütün yolcuların adını ve geçerli e-posta adresini girin.'
      );
      return;
    }

    if (!/^\d{16}$/.test(cardNumber)) {
      Alert.alert(
        'Kart Hatası',
        'Test için 16 haneli bir kart numarası girin.'
      );
      return;
    }

    try {
      setIsProcessing(true);

      // Kart numarası kaydedilmez ve gerçek ödeme yapılmaz.
      const ticket = await completeBooking(passengers);

      Alert.alert(
        'Biletiniz Oluşturuldu!',
        `PNR Kodunuz: ${ticket.pnr}\nToplam Tutar: ${grandTotal.toLocaleString('tr-TR')} ₺`,
        [
          {
            text: 'Biletlerime Git',
            onPress: () => {
              navigation.popToTop();
              navigation.navigate('MyTickets');
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        'İşlem Başarısız',
        error.message || 'Rezervasyon sırasında bir hata oluştu.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  if (!selectedFlight) {
    return (
      <View style={styles.errorContainer}>
        <Text>Uçuş bilgisi bulunamadı.</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 16 }}
    >
      {/* Uçuş Özeti */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>
          {selectedFlight.airline} ({selectedFlight.flightNumber})
        </Text>

        <Text style={styles.summaryRoute}>
          {selectedFlight.origin} ➔ {selectedFlight.destination} | {selectedFlight.date}
        </Text>

        <Text style={styles.summaryDetail}>
          Saat: {selectedFlight.departureTime}
          {'\n'}
          {cabinClass} | {passengersCount} Yolcu
        </Text>

        <Text style={styles.summaryDetail}>
          Koltuklar: {selectedSeats.map((seat) => seat.code).join(', ')}
        </Text>

        <View style={styles.divider} />

        <View style={styles.priceRow}>
          <Text style={styles.totalLabel}>Toplam Tutar</Text>
          <Text style={styles.totalValue}>
            {grandTotal.toLocaleString('tr-TR')} ₺
          </Text>
        </View>
      </View>

      {/* Yolcu Bilgileri */}
      <Text style={styles.sectionTitle}>Yolcu Bilgileri</Text>

      {passengers.map((passenger, index) => (
        <View style={styles.formCard} key={index}>
          <Text style={styles.passengerTitle}>
            Yolcu {index + 1} - Koltuk {selectedSeats[index]?.code || '-'}
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Ad Soyad"
            value={passenger.fullName}
            onChangeText={(value) =>
              updatePassenger(index, 'fullName', value)
            }
          />

          <TextInput
            style={styles.input}
            placeholder="E-posta Adresi"
            keyboardType="email-address"
            autoCapitalize="none"
            value={passenger.email}
            onChangeText={(value) =>
              updatePassenger(index, 'email', value)
            }
          />
        </View>
      ))}

      {/* Test Ödemesi */}
      <Text style={styles.sectionTitle}>
        Kart Bilgileri (Test Simülasyonu)
      </Text>

      <View style={styles.formCard}>
        <Text style={styles.testInfo}>
          Gerçek ödeme yapılmaz. Gerçek kart bilgisi girmeyin.
        </Text>

        <View style={styles.cardInputRow}>
          <CreditCard size={20} color="#2563EB" />

          <TextInput
            style={styles.cardInput}
            placeholder="1234567812345678"
            keyboardType="numeric"
            maxLength={16}
            value={cardNumber}
            onChangeText={(value) =>
              setCardNumber(value.replace(/\D/g, ''))
            }
          />
        </View>
      </View>

      {/* Ödeme Butonu */}
      <TouchableOpacity
        style={[
          styles.payBtn,
          isProcessing && styles.disabledBtn,
        ]}
        onPress={handlePayment}
        disabled={isProcessing}
      >
        <CheckCircle2 size={20} color="#FFF" />

        <Text style={styles.payBtnText}>
          {isProcessing
            ? 'İşlem Yapılıyor...'
            : `${grandTotal.toLocaleString('tr-TR')} ₺ Öde ve Bileti Al`}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },

  summaryCard: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    marginBottom: 18,
  },

  summaryTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },

  summaryRoute: {
    color: '#93C5FD',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },

  summaryDetail: {
    color: '#CBD5E1',
    fontSize: 13,
    marginTop: 6,
  },

  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 12,
  },

  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  totalLabel: {
    color: '#94A3B8',
    fontSize: 14,
  },

  totalValue: {
    color: '#38BDF8',
    fontSize: 20,
    fontWeight: '800',
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },

  formCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },

  passengerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2563EB',
    marginBottom: 12,
  },

  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 46,
    marginBottom: 10,
    fontSize: 15,
  },

  testInfo: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 12,
  },

  cardInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
  },

  cardInput: {
    flex: 1,
    height: 46,
    paddingHorizontal: 10,
    fontSize: 15,
  },

  payBtn: {
    flexDirection: 'row',
    backgroundColor: '#16A34A',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    marginBottom: 30,
  },

  disabledBtn: {
    opacity: 0.6,
  },

  payBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },

  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
