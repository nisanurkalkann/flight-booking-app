import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { CommonActions } from '@react-navigation/native';
import { CreditCard, CheckCircle2, AlertCircle } from 'lucide-react-native';
import { useBooking } from '../context/BookingContext';

export default function CheckoutScreen({ navigation }) {
  const {
    selectedFlight,
    selectedSeats,
    setSelectedSeats,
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

  // Yolcu sayısı değişirse formu güncelle
  useEffect(() => {
    setPassengers((prev) =>
      Array.from({ length: passengersCount }, (_, i) => ({
        fullName: prev[i]?.fullName || '',
        email: prev[i]?.email || '',
      }))
    );
  }, [passengersCount]);

  // Kart bilgileri state'leri
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState(''); // Formatlı hali: "1234 5678 1234 5678"
  const [expiryDate, setExpiryDate] = useState(''); // Formatlı hali: "08/28"
  const [cvv, setCvv] = useState('');

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Yolcu bilgilerindeki değişiklikleri güncelle
  const updatePassenger = (index, field, value) => {
    setErrorMessage('');
    setPassengers((previousPassengers) =>
      previousPassengers.map((passenger, i) =>
        i === index
          ? { ...passenger, [field]: value }
          : passenger
      )
    );
  };

  // Kart numarasını 4'erli bloklar halinde otomatik ayır (1234 5678 1234 5678)
  const handleCardNumberChange = (text) => {
    setErrorMessage('');
    const digitsOnly = text.replace(/\D/g, '').slice(0, 16);
    const formatted = digitsOnly.replace(/(\d{4})(?=\d)/g, '$1 ');
    setCardNumber(formatted);
  };

  // Son kullanma tarihini otomatik AA/YY formatına çevir
  const handleExpiryChange = (text) => {
    setErrorMessage('');
    const cleaned = text.replace(/\D/g, '').slice(0, 4);
    if (cleaned.length >= 3) {
      setExpiryDate(`${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}`);
    } else {
      setExpiryDate(cleaned);
    }
  };

  // Sadece rakamlardan oluşan saf kart numarası uzunluğu
  const rawCardDigits = cardNumber.replace(/\s/g, '');

  // Toplam fiyat hesaplama
  const classMultiplier = cabinClass === 'Business' ? 1.8 : 1;

  const baseTotal = selectedFlight
    ? Math.round(
        selectedFlight.price * classMultiplier * passengersCount
      )
    : 0;

  const seatExtra = Array.isArray(selectedSeats)
    ? selectedSeats.reduce((total, seat) => total + (seat.extraFee || 0), 0)
    : 0;

  const grandTotal = baseTotal + seatExtra;

  // Ödeme işlemi
  const handlePayment = async () => {
    if (isProcessing) return;
    setErrorMessage('');

    if (!selectedFlight) {
      const msg = 'Uçuş bilgisi bulunamadı. Lütfen tekrar uçuş seçin.';
      setErrorMessage(msg);
      Alert.alert('Hata', msg);
      return;
    }

    if (!Array.isArray(selectedSeats) || selectedSeats.length !== passengersCount) {
      const msg = `Koltuk sayısı (${selectedSeats?.length || 0}) ile yolcu sayısı (${passengersCount}) eşleşmiyor.`;
      setErrorMessage(msg);
      Alert.alert('Koltuk Hatası', msg);
      return;
    }

    const invalidPassenger = passengers.some(
      (passenger) =>
        !passenger.fullName.trim() ||
        !passenger.email.trim().includes('@')
    );

    if (invalidPassenger) {
      const msg = 'Lütfen tüm yolcuların Ad Soyad ve geçerli E-posta bilgilerini doldurun.';
      setErrorMessage(msg);
      Alert.alert('Eksik Yolcu Bilgisi', msg);
      return;
    }

    if (!cardHolder.trim()) {
      const msg = 'Lütfen kart üzerindeki ad soyad bilgisini girin.';
      setErrorMessage(msg);
      Alert.alert('Kart Hatası', msg);
      return;
    }

    if (rawCardDigits.length !== 16) {
      const msg = `Lütfen 16 haneli kart numarasını eksiksiz girin (${rawCardDigits.length}/16).`;
      setErrorMessage(msg);
      Alert.alert('Kart Hatası', msg);
      return;
    }

    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiryDate)) {
      const msg = 'Son kullanma tarihini AA/YY formatında girin (Örn: 08/28).';
      setErrorMessage(msg);
      Alert.alert('Kart Hatası', msg);
      return;
    }

    if (cvv.length !== 3) {
      const msg = 'Lütfen 3 haneli CVV güvenlik kodunu girin.';
      setErrorMessage(msg);
      Alert.alert('Kart Hatası', msg);
      return;
    }

    try {
      setIsProcessing(true);

      // Kart bilgileri kaydedilmez, yalnızca rezervasyon tamamlanır
      const ticket = await completeBooking(passengers);

      // Sonraki rezervasyonlar için seçili koltukları sıfırla
      if (typeof setSelectedSeats === 'function') {
        setSelectedSeats([]);
      }

      Alert.alert(
        'Biletiniz Oluşturuldu!',
        `PNR Kodunuz: ${ticket.pnr}\nToplam Tutar: ${grandTotal.toLocaleString('tr-TR')} ₺`,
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
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 16 }}
      keyboardShouldPersistTaps="handled"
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
            autoCapitalize="words"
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

      {/* Kart Bilgileri */}
      <Text style={styles.sectionTitle}>
        Kart Bilgileri (Test Simülasyonu)
      </Text>

      <View style={styles.formCard}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.testInfo}>
            Gerçek ödeme yapılmaz. Test verisi girebilirsiniz.
          </Text>
          <Text style={styles.cardCounter}>{rawCardDigits.length}/16</Text>
        </View>

        {/* Kart Üzerindeki İsim */}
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

        {/* Kart Numarası (Otomatik 4'erli Ayrılmış) */}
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

        {/* Son Kullanma Tarihi ve CVV Yan Yana */}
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

      {/* Ekranda Canlı Hata Gösterimi */}
      {errorMessage ? (
        <View style={styles.errorBanner}>
          <AlertCircle size={18} color="#DC2626" />
          <Text style={styles.errorBannerText}>{errorMessage}</Text>
        </View>
      ) : null}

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
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 5,
  },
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
  rowInputs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  testInfo: {
    fontSize: 12,
    color: '#64748B',
    flex: 1,
  },
  cardCounter: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },
  cardInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
  },
  cardInput: {
    flex: 1,
    height: 46,
    paddingHorizontal: 10,
    fontSize: 15,
    letterSpacing: 1,
  },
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
  errorBannerText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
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