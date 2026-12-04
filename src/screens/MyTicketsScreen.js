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
  const { selectedFlight, selectedSeat, passengersCount, cabinClass, completeBooking } =
    useBooking();

  const [fullName, setFullName] = useState('');
  const [tcNo, setTcNo] = useState('');
  const [email, setEmail] = useState('');
  const [cardNumber, setCardNumber] = useState('');

  const classMultiplier = cabinClass === 'Business' ? 1.8 : 1;
  const baseTotal = Math.round(selectedFlight.price * classMultiplier * passengersCount);
  const seatExtra = selectedSeat?.extraFee || 0;
  const grandTotal = baseTotal + seatExtra;

  const handlePayment = async () => {
    if (!fullName.trim() || tcNo.length < 11 || !email.includes('@')) {
      Alert.alert('Eksik veya Hatalı Bilgi', 'Lütfen Ad Soyad, 11 haneli T.C. No ve E-posta girin.');
      return;
    }
    if (cardNumber.replace(/\s/g, '').length < 16) {
      Alert.alert('Kart Hatası', 'Lütfen 16 haneli kart numarasını girin.');
      return;
    }

    const ticket = await completeBooking({ fullName, tcNo, email });
    Alert.alert(
      'Biletiniz Oluşturuldu!',
      `PNR Kodunuz: ${ticket.pnr}\nBilet detayını Biletlerim sekmesinde görebilirsiniz.`,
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
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      {/* Uçuş Özet Kartı */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>
          {selectedFlight.airline} ({selectedFlight.flightNumber})
        </Text>
        <Text style={styles.summaryRoute}>
          {selectedFlight.origin} ➔ {selectedFlight.destination} | {selectedFlight.date}
        </Text>
        <Text style={styles.summaryDetail}>
          Saat: {selectedFlight.departureTime} • Koltuk: {selectedSeat?.code} • {cabinClass} (
          {passengersCount} Yolcu)
        </Text>
        <View style={styles.divider} />
        <View style={styles.priceRow}>
          <Text style={styles.totalLabel}>Toplam Tutar</Text>
          <Text style={styles.totalValue}>{grandTotal.toLocaleString('tr-TR')} ₺</Text>
        </View>
      </View>

      {/* Yolcu Bilgileri */}
      <Text style={styles.sectionTitle}>Yolcu Bilgileri</Text>
      <View style={styles.formCard}>
        <TextInput
          style={styles.input}
          placeholder="Ad Soyad"
          value={fullName}
          onChangeText={setFullName}
        />
        <TextInput
          style={styles.input}
          placeholder="T.C. Kimlik Numarası (11 Hane)"
          keyboardType="numeric"
          maxLength={11}
          value={tcNo}
          onChangeText={setTcNo}
        />
        <TextInput
          style={styles.input}
          placeholder="E-posta Adresi"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
      </View>

      {/* Ödeme Bilgileri */}
      <Text style={styles.sectionTitle}>Kart Bilgileri (Test Simülasyonu)</Text>
      <View style={styles.formCard}>
        <View style={styles.cardInputRow}>
          <CreditCard size={20} color="#2563EB" />
          <TextInput
            style={[styles.input, { borderWidth: 0, marginBottom: 0, flex: 1 }]}
            placeholder="4543 6000 0000 0000"
            keyboardType="numeric"
            maxLength={16}
            value={cardNumber}
            onChangeText={setCardNumber}
          />
        </View>
      </View>

      <TouchableOpacity style={styles.payBtn} onPress={handlePayment}>
        <CheckCircle2 size={20} color="#FFF" />
        <Text style={styles.payBtnText}>{grandTotal.toLocaleString('tr-TR')} ₺ Öde ve Bileti Al</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  summaryCard: { backgroundColor: '#1E293B', borderRadius: 14, padding: 16, marginBottom: 18 },
  summaryTitle: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  summaryRoute: { color: '#93C5FD', fontSize: 14, fontWeight: '600', marginTop: 4 },
  summaryDetail: { color: '#CBD5E1', fontSize: 13, marginTop: 4 },
  divider: { height: 1, backgroundColor: '#334155', marginVertical: 12 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { color: '#94A3B8', fontSize: 14 },
  totalValue: { color: '#38BDF8', fontSize: 20, fontWeight: '800' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#334155', marginBottom: 8 },
  formCard: { backgroundColor: '#FFF', borderRadius: 12, padding: 14, marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 46,
    marginBottom: 10,
    fontSize: 15,
  },
  cardInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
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
  payBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
});