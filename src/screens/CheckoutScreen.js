import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { CommonActions } from '@react-navigation/native';
import { CreditCard, CheckCircle2, AlertCircle, Luggage } from 'lucide-react-native';
import { useBooking, FARE_PACKAGES } from '../context/BookingContext';

export default function CheckoutScreen({ navigation }) {
  const {
    tripType,
    selectedFlight,
    selectedSeats,
    setSelectedSeats,
    selectedReturnFlight,
    selectedReturnSeats,
    setSelectedReturnSeats,
    passengersCount,
    cabinClass,
    farePackage,
    setFarePackage,
    calculateTotalPrice,
    completeBooking,
  } = useBooking();

  const [passengers, setPassengers] = useState(
    Array.from({ length: passengersCount }, () => ({
      fullName: '',
      email: '',
    }))
  );

  useEffect(() => {
    setPassengers((prev) =>
      Array.from({ length: passengersCount }, (_, i) => ({
        fullName: prev[i]?.fullName || '',
        email: prev[i]?.email || '',
      }))
    );
  }, [passengersCount]);

  useEffect(() => {
    if (
      tripType === 'round-trip' &&
      selectedReturnFlight &&
      selectedSeats.length === passengersCount &&
      selectedReturnSeats.length !== passengersCount
    ) {
      setSelectedReturnSeats(selectedSeats);
    }
  }, [tripType, selectedReturnFlight, selectedSeats, passengersCount]);

  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [cvv, setCvv] = useState('');

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const updatePassenger = (index, field, value) => {
    setErrorMessage('');
    setPassengers((previousPassengers) =>
      previousPassengers.map((passenger, i) =>
        i === index ? { ...passenger, [field]: value } : passenger
      )
    );
  };

  const handleCardNumberChange = (text) => {
    setErrorMessage('');
    const digitsOnly = text.replace(/\D/g, '').slice(0, 16);
    const formatted = digitsOnly.replace(/(\d{4})(?=\d)/g, '$1 ');
    setCardNumber(formatted);
  };

  const handleExpiryChange = (text) => {
    setErrorMessage('');
    const cleaned = text.replace(/\D/g, '').slice(0, 4);
    if (cleaned.length >= 3) {
      setExpiryDate(`${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}`);
    } else {
      setExpiryDate(cleaned);
    }
  };

  const rawCardDigits = cardNumber.replace(/\s/g, '');
  const grandTotal = calculateTotalPrice();

  const handlePayment = async () => {
    if (isProcessing) return;
    setErrorMessage('');

    if (!selectedFlight) {
      setErrorMessage('Uçuş bilgisi bulunamadı.');
      return;
    }

    if (!Array.isArray(selectedSeats) || selectedSeats.length !== passengersCount) {
      setErrorMessage('Lütfen tüm yolcular için koltuk seçin.');
      return;
    }

    const invalidPassenger = passengers.some(
      (p) => !p.fullName.trim() || !p.email.trim().includes('@')
    );
    if (invalidPassenger) {
      setErrorMessage('Lütfen tüm yolcuların Ad Soyad ve geçerli E-posta bilgilerini doldurun.');
      return;
    }

    if (!cardHolder.trim()) {
      setErrorMessage('Lütfen kart üzerindeki ad soyad bilgisini girin.');
      return;
    }

    if (rawCardDigits.length !== 16) {
      setErrorMessage(`Lütfen 16 haneli kart numarasını girin (${rawCardDigits.length}/16).`);
      return;
    }

    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiryDate)) {
      setErrorMessage('Son kullanma tarihini AA/YY formatında girin (Örn: 08/28).');
      return;
    }

    if (cvv.length !== 3) {
      setErrorMessage('Lütfen 3 haneli CVV güvenlik kodunu girin.');
      return;
    }

    try {
      setIsProcessing(true);
      const ticket = await completeBooking(passengers);

      if (typeof setSelectedSeats === 'function') setSelectedSeats([]);
      if (typeof setSelectedReturnSeats === 'function') setSelectedReturnSeats([]);

      Alert.alert(
        'Biletiniz Oluşturuldu!',
        `PNR Kodunuz: ${ticket.pnr}\nTarife: ${farePackage.name}\nToplam Tutar: ${grandTotal.toLocaleString('tr-TR')} ₺`,
        [
          {
            text: 'Biletlerime Git',
            onPress: () => {
              navigation.dispatch(
                CommonActions.reset({
                  index: 0,
                  routes: [{ name: 'Home' }],
                })
              );
              navigation.getParent()?.navigate('MyTickets');
            },
          },
        ],
        { cancelable: false }
      );
    } catch (error) {
      const detailedError = error?.message || String(error);
      setErrorMessage(`Hata: ${detailedError}`);
      Alert.alert('İşlem Başarısız', detailedError);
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
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#F1F5F9' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 92 : 24}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ padding: 16, paddingBottom: 140 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Uçuş Özeti */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLegLabel}>GİDİŞ UÇUŞU</Text>
          <Text style={styles.summaryTitle}>
            {selectedFlight.airline} ({selectedFlight.flightNumber})
          </Text>
          <Text style={styles.summaryRoute}>
            {selectedFlight.origin} ➔ {selectedFlight.destination} | {selectedFlight.date} • {selectedFlight.departureTime}
          </Text>
          <Text style={styles.summaryDetail}>
            Koltuklar: {selectedSeats.map((seat) => seat.code).join(', ')}
          </Text>

          {tripType === 'round-trip' && selectedReturnFlight && (
            <>
              <View style={styles.divider} />
              <Text style={[styles.summaryLegLabel, { color: '#4ADE80' }]}>DÖNÜŞ UÇUŞU</Text>
              <Text style={styles.summaryTitle}>
                {selectedReturnFlight.airline} ({selectedReturnFlight.flightNumber})
              </Text>
              <Text style={styles.summaryRoute}>
                {selectedReturnFlight.origin} ➔ {selectedReturnFlight.destination} | {selectedReturnFlight.date} • {selectedReturnFlight.departureTime}
              </Text>
              <Text style={styles.summaryDetail}>
                Koltuklar: {selectedReturnSeats.map((seat) => seat.code).join(', ')}
              </Text>
            </>
          )}

          <View style={styles.divider} />

          <View style={styles.priceRow}>
            <View>
              <Text style={styles.totalLabel}>
                {cabinClass} • {farePackage.name} ({passengersCount} Yolcu)
              </Text>
            </View>
            <Text style={styles.totalValue}>
              {grandTotal.toLocaleString('tr-TR')} ₺
            </Text>
          </View>
        </View>

        {/* Tarife Paketi Seçimi */}
        <Text style={styles.sectionTitle}>Tarife Paketi Seçimi</Text>
        <View style={styles.packageList}>
          {FARE_PACKAGES.map((pkg) => {
            const isSelected = farePackage?.id === pkg.id;
            return (
              <TouchableOpacity
                key={pkg.id}
                style={[styles.packageCard, isSelected && styles.packageCardActive]}
                onPress={() => setFarePackage(pkg)}
              >
                <View style={styles.packageHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Luggage size={17} color={isSelected ? '#2563EB' : '#475569'} />
                    <Text style={[styles.packageName, isSelected && styles.packageNameActive]}>
                      {pkg.name}
                    </Text>
                  </View>
                  <Text style={[styles.packagePrice, isSelected && styles.packageNameActive]}>
                    {pkg.extraPrice === 0 ? 'Dahil' : `+${pkg.extraPrice} ₺ / yolcu`}
                  </Text>
                </View>
                <Text style={styles.packageSpec}>• {pkg.baggage}</Text>
                <Text style={styles.packageSpec}>• {pkg.changeRule}</Text>
              </TouchableOpacity>
            );
          })}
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
              autoCapitalize="words"
              value={passenger.fullName}
              onChangeText={(value) => updatePassenger(index, 'fullName', value)}
            />
            <TextInput
              style={styles.input}
              placeholder="E-posta Adresi"
              keyboardType="email-address"
              autoCapitalize="none"
              value={passenger.email}
              onChangeText={(value) => updatePassenger(index, 'email', value)}
            />
          </View>
        ))}

        {/* Kart Bilgileri */}
        <Text style={styles.sectionTitle}>Kart Bilgileri (Test Simülasyonu)</Text>
        <View style={styles.formCard}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.testInfo}>Gerçek ödeme yapılmaz. Test verisi girebilirsiniz.</Text>
            <Text style={styles.cardCounter}>{rawCardDigits.length}/16</Text>
          </View>

          <Text style={styles.fieldLabel}>Kart Üzerindeki Ad Soyad</Text>
          <TextInput
            style={styles.input}
            placeholder="Örn: NİSA NUR KALKAN"
            autoCapitalize="characters"
            value={cardHolder}
            onChangeText={(value) => {
              setErrorMessage('');
              setCardHolder(value.toLocaleUpperCase('tr-TR'));
            }}
          />

          <Text style={styles.fieldLabel}>Kart Numarası</Text>
          <View style={[styles.cardInputRow, { marginBottom: 12 }]}>
            <CreditCard size={20} color="#2563EB" />
            <TextInput
              style={styles.cardInput}
              placeholder="1234 5678 1234 5678"
              keyboardType="numeric"
              maxLength={19}
              value={cardNumber}
              onChangeText={handleCardNumberChange}
            />
          </View>

          <View style={styles.rowInputs}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.fieldLabel}>Son Kullanma (AA/YY)</Text>
              <TextInput
                style={styles.input}
                placeholder="08/28"
                keyboardType="numeric"
                maxLength={5}
                value={expiryDate}
                onChangeText={handleExpiryChange}
              />
            </View>

            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.fieldLabel}>CVV</Text>
              <TextInput
                style={styles.input}
                placeholder="123"
                keyboardType="numeric"
                maxLength={3}
                secureTextEntry
                value={cvv}
                onChangeText={(value) => {
                  setErrorMessage('');
                  setCvv(value.replace(/\D/g, ''));
                }}
              />
            </View>
          </View>
        </View>

        {errorMessage ? (
          <View style={styles.errorBanner}>
            <AlertCircle size={18} color="#DC2626" />
            <Text style={styles.errorBannerText}>{errorMessage}</Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.payBtn, isProcessing && styles.disabledBtn]}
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  summaryCard: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    marginBottom: 18,
  },
  summaryLegLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#38BDF8',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  summaryTitle: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  summaryRoute: { color: '#93C5FD', fontSize: 13, fontWeight: '600', marginTop: 4 },
  summaryDetail: { color: '#CBD5E1', fontSize: 13, marginTop: 4 },
  divider: { height: 1, backgroundColor: '#334155', marginVertical: 12 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { color: '#94A3B8', fontSize: 13, fontWeight: '600' },
  totalValue: { color: '#38BDF8', fontSize: 20, fontWeight: '800' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#334155', marginBottom: 8 },
  packageList: { marginBottom: 16, gap: 10 },
  packageCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  packageCardActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  packageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  packageName: { fontSize: 15, fontWeight: '800', color: '#1E293B' },
  packageNameActive: { color: '#2563EB' },
  packagePrice: { fontSize: 13, fontWeight: '700', color: '#475569' },
  packageSpec: { fontSize: 12, color: '#475569', marginTop: 2 },
  formCard: { backgroundColor: '#FFF', borderRadius: 12, padding: 14, marginBottom: 16 },
  passengerTitle: { fontSize: 15, fontWeight: '700', color: '#2563EB', marginBottom: 12 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 46,
    marginBottom: 10,
    fontSize: 15,
    backgroundColor: '#F8FAFC',
  },
  rowInputs: { flexDirection: 'row', justifyContent: 'space-between' },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  testInfo: { fontSize: 12, color: '#64748B', flex: 1 },
  cardCounter: { fontSize: 12, fontWeight: '700', color: '#2563EB' },
  cardInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
  },
  cardInput: { flex: 1, height: 46, paddingHorizontal: 10, fontSize: 15, letterSpacing: 1 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    gap: 8,
  },
  errorBannerText: { color: '#DC2626', fontSize: 13, fontWeight: '600', flex: 1 },
  payBtn: {
    flexDirection: 'row',
    backgroundColor: '#16A34A',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
    marginBottom: 30,
  },
  disabledBtn: { opacity: 0.6 },
  payBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});