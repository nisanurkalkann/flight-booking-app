import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { CreditCard, ShieldCheck, Tag, IdCard, Phone } from 'lucide-react-native';
import { useBooking, FARE_PACKAGES } from '../context/BookingContext';

// Desteklenen Ülke Kodları ve Format Kuralları
const COUNTRY_CODES = [
  {
    code: '+90',
    flag: '🇹🇷',
    name: 'Türkiye',
    placeholder: '5XX XXX XX XX',
    maxLength: 10,
    format: (digits) => {
      const p1 = digits.slice(0, 3);
      const p2 = digits.slice(3, 6);
      const p3 = digits.slice(6, 8);
      const p4 = digits.slice(8, 10);
      return [p1, p2, p3, p4].filter(Boolean).join(' ');
    },
  },
  {
    code: '+1',
    flag: '🇺🇸',
    name: 'ABD / Kanada',
    placeholder: '(XXX) XXX-XXXX',
    maxLength: 10,
    format: (digits) => {
      if (digits.length <= 3) return digits;
      if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
    },
  },
  {
    code: '+44',
    flag: '🇬🇧',
    name: 'İngiltere',
    placeholder: '7XXX XXXXXX',
    maxLength: 10,
    format: (digits) => {
      if (digits.length <= 4) return digits;
      return `${digits.slice(0, 4)} ${digits.slice(4, 10)}`;
    },
  },
  {
    code: '+49',
    flag: '🇩🇪',
    name: 'Almanya',
    placeholder: '1XX XXXXXXXX',
    maxLength: 11,
    format: (digits) => {
      if (digits.length <= 3) return digits;
      return `${digits.slice(0, 3)} ${digits.slice(3, 11)}`;
    },
  },
  {
    code: '+33',
    flag: '🇫🇷',
    name: 'Fransa',
    placeholder: '6 XX XX XX XX',
    maxLength: 9,
    format: (digits) => {
      const p1 = digits.slice(0, 1);
      const rest = digits.slice(1, 9).match(/.{1,2}/g) || [];
      return [p1, ...rest].filter(Boolean).join(' ');
    },
  },
];

// 11 haneli T.C. Kimlik Numarası kontrolü (0 ile başlamayan 11 rakam)
const isValidTcKimlik = (tc) => {
  return /^[1-9][0-9]{10}$/.test(tc);
};

// Kart numarasına her 4 hanede bir otomatik boşluk ekler (Örn: 4543 1234 5678 9012)
const formatCardNumber = (text) => {
  const cleaned = text.replace(/\D/g, '').slice(0, 16);
  const groups = cleaned.match(/.{1,4}/g);
  return groups ? groups.join(' ') : '';
};

// Son kullanma tarihine otomatik '/' ayıracı ekler (Örn: 12/28)
const formatExpiry = (text) => {
  const cleaned = text.replace(/\D/g, '').slice(0, 4);
  if (cleaned.length >= 3) {
    return `${cleaned.slice(0, 2)}/${cleaned.slice(2)}`;
  }
  return cleaned;
};

export default function CheckoutScreen({ navigation }) {
  const {
    tripType,
    selectedFlight,
    selectedReturnFlight,
    farePackage,
    setFarePackage,
    selectedSeats,
    selectedReturnSeats,
    passengersCount,
    calculatePriceBreakdown,
    completeBooking,
    appliedPromo,
    applyPromoCode,
    removePromoCode,
    formatPrice,
  } = useBooking();

  const [passengers, setPassengers] = useState(
    Array.from({ length: passengersCount }, () => ({
      firstName: '',
      lastName: '',
      tcNo: '',
    }))
  );
  const [email, setEmail] = useState('');
  const [selectedCountry, setSelectedCountry] = useState(COUNTRY_CODES[0]); // Varsayılan: +90
  const [phone, setPhone] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [promoInput, setPromoInput] = useState(appliedPromo?.code || '');
  const [submitting, setSubmitting] = useState(false);

  const updatePassenger = (index, field, value) => {
    const updated = [...passengers];
    updated[index][field] = value;
    setPassengers(updated);
  };

  const handleCountrySelect = (country) => {
    setSelectedCountry(country);
    // Ülke değiştiğinde mevcut rakamları yeni ülkenin formatına ve uzunluğuna uyarla
    const rawDigits = phone.replace(/\D/g, '').slice(0, country.maxLength);
    setPhone(country.format(rawDigits));
  };

  const handlePhoneChange = (text) => {
    let digits = text.replace(/\D/g, '');
    // Türkiye için kullanıcı başına '0' koyarsa (örn: 0532...) baştaki 0'ı otomatik temizle
    if (selectedCountry.code === '+90' && digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    digits = digits.slice(0, selectedCountry.maxLength);
    setPhone(selectedCountry.format(digits));
  };

  const handleApplyPromo = () => {
    const res = applyPromoCode(promoInput);
    if (res.success) {
      Alert.alert('Kupon Uygulandı', res.message);
    } else {
      Alert.alert('Uyarı', res.message);
    }
  };

  const handlePayAndBook = async () => {
    for (let i = 0; i < passengers.length; i++) {
      const p = passengers[i];
      if (!p.firstName.trim() || !p.lastName.trim()) {
        Alert.alert('Eksik Yolcu Bilgisi', `${i + 1}. yolcunun ad ve soyadını girin.`);
        return;
      }
      if (!isValidTcKimlik(p.tcNo.trim())) {
        Alert.alert(
          'Geçersiz T.C. Kimlik No',
          `${i + 1}. yolcu için 0 ile başlamayan 11 haneli T.C. Kimlik Numarası girin.`
        );
        return;
      }
    }

    if (!email.includes('@')) {
      Alert.alert('İletişim Hatası', 'Geçerli bir e-posta adresi girin.');
      return;
    }

    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length !== selectedCountry.maxLength) {
      Alert.alert(
        'Geçersiz Telefon Numarası',
        `${selectedCountry.name} (${selectedCountry.code}) için ${selectedCountry.maxLength} haneli telefon numarası girmelisiniz. (Örn: ${selectedCountry.placeholder})`
      );
      return;
    }

    if (selectedCountry.code === '+90' && !phoneDigits.startsWith('5')) {
      Alert.alert(
        'Geçersiz Cep Telefonu',
        'Türkiye cep telefonu numarası 5 ile başlamalıdır (Örn: 532 123 45 67).'
      );
      return;
    }

    if (cardNumber.replace(/\s/g, '').length < 16 || expiry.length < 5 || cvv.length < 3) {
      Alert.alert('Ödeme Hatası', 'Kart bilgilerini eksiksiz doldurun.');
      return;
    }

    try {
      setSubmitting(true);
      const formattedFullPhone = `${selectedCountry.code} ${phone}`;
      const passengersWithContact = passengers.map((p) => ({
        ...p,
        contactPhone: formattedFullPhone,
        contactEmail: email.trim(),
      }));

      const ticket = await completeBooking(passengersWithContact);

      Alert.alert(
        'Biletiniz Hazır!',
        `PNR Kodunuz: ${ticket.pnr}\nToplam Ödenen: ${formatPrice(ticket.totalPrice)}`,
        [
          {
            text: 'Biletlerime Git',
            onPress: () => {
              navigation.popToTop();
              navigation.getParent()?.navigate('MyTickets');
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert('Rezervasyon Hatası', error.message || 'İşlem sırasında bir sorun oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  const breakdown = calculatePriceBreakdown();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Uçuş Özeti */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Uçuş Özeti</Text>
        <Text style={styles.summaryRoute}>
          Gidiş: {selectedFlight?.origin} → {selectedFlight?.destination} ({selectedFlight?.flightNumber})
        </Text>
        <Text style={styles.summarySeats}>
          Gidiş Koltukları: {selectedSeats.map((s) => s.code).join(', ')}
        </Text>

        {tripType === 'round-trip' && selectedReturnFlight && (
          <>
            <Text style={[styles.summaryRoute, { marginTop: 6 }]}>
              Dönüş: {selectedReturnFlight.origin} → {selectedReturnFlight.destination} ({selectedReturnFlight.flightNumber})
            </Text>
            <Text style={styles.summarySeats}>
              Dönüş Koltukları: {selectedReturnSeats.map((s) => s.code).join(', ')}
            </Text>
          </>
        )}
      </View>

      {/* Tarife Paketi Seçimi */}
      <Text style={styles.sectionTitle}>Tarife Paketi Seçin</Text>
      <View style={styles.packageRow}>
        {Object.values(FARE_PACKAGES).map((pkg) => {
          const active = farePackage === pkg.id;
          return (
            <TouchableOpacity
              key={pkg.id}
              style={[styles.packageCard, active && styles.packageCardActive]}
              onPress={() => setFarePackage(pkg.id)}
            >
              <Text style={[styles.pkgName, active && { color: '#2563EB' }]}>{pkg.name}</Text>
              <Text style={styles.pkgDetail}>{pkg.baggage}</Text>
              <Text style={styles.pkgRule}>{pkg.changeRule}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Kampanya / Kupon Kodu */}
      <Text style={styles.sectionTitle}>Kampanya / İndirim Kodu</Text>
      <View style={styles.card}>
        <View style={styles.promoRow}>
          <Tag size={18} color="#2563EB" />
          <TextInput
            style={styles.promoInput}
            placeholder="Kupon kodu (Örn: YILBASI15)"
            value={promoInput}
            onChangeText={(t) => setPromoInput(t.toUpperCase())}
            autoCapitalize="characters"
          />
          <TouchableOpacity style={styles.promoBtn} onPress={handleApplyPromo}>
            <Text style={styles.promoBtnText}>Uygula</Text>
          </TouchableOpacity>
        </View>
        {appliedPromo && (
          <View style={styles.promoAppliedRow}>
            <Text style={styles.promoAppliedText}>
              {appliedPromo.code} (%{Math.round(appliedPromo.rate * 100)} indirim) uygulandı
            </Text>
            <TouchableOpacity
              onPress={() => {
                removePromoCode();
                setPromoInput('');
              }}
            >
              <Text style={styles.promoRemoveText}>Kaldır</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Yolcu Bilgileri */}
      <Text style={styles.sectionTitle}>Yolcu Bilgileri</Text>
      {passengers.map((p, idx) => (
        <View key={idx} style={styles.card}>
          <Text style={styles.cardHeader}>
            {idx + 1}. Yolcu (Koltuk: {selectedSeats[idx]?.code || '-'})
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Ad"
            value={p.firstName}
            onChangeText={(t) => updatePassenger(idx, 'firstName', t)}
          />
          <TextInput
            style={styles.input}
            placeholder="Soyad"
            value={p.lastName}
            onChangeText={(t) => updatePassenger(idx, 'lastName', t)}
          />
          <View style={styles.tcInputRow}>
            <IdCard size={18} color="#64748B" />
            <TextInput
              style={styles.tcInput}
              placeholder="T.C. Kimlik No (11 Haneli)"
              keyboardType="numeric"
              maxLength={11}
              value={p.tcNo}
              onChangeText={(t) => updatePassenger(idx, 'tcNo', t.replace(/[^0-9]/g, ''))}
            />
          </View>
          <Text style={styles.tcHint}>SHGM gereği 11 haneli T.C. Kimlik No zorunludur</Text>
        </View>
      ))}

      {/* İletişim */}
      <Text style={styles.sectionTitle}>İletişim Bilgileri</Text>
      <View style={styles.card}>
        <TextInput
          style={styles.input}
          placeholder="E-posta (bilet@ornek.com)"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        {/* Ülke Kodu Seçici */}
        <Text style={styles.subLabel}>Ülke Kodu Seçin</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.countryList}
        >
          {COUNTRY_CODES.map((item) => {
            const active = selectedCountry.code === item.code;
            return (
              <TouchableOpacity
                key={item.code}
                style={[styles.countryPill, active && styles.countryPillActive]}
                onPress={() => handleCountrySelect(item)}
              >
                <Text style={styles.countryFlag}>{item.flag}</Text>
                <Text style={[styles.countryCodeText, active && styles.countryCodeTextActive]}>
                  {item.code}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Telefon Giriş Alanı */}
        <View style={styles.phoneInputRow}>
          <View style={styles.prefixBadge}>
            <Phone size={14} color="#2563EB" />
            <Text style={styles.prefixText}>
              {selectedCountry.flag} {selectedCountry.code}
            </Text>
          </View>
          <TextInput
            style={styles.phoneInput}
            placeholder={selectedCountry.placeholder}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={handlePhoneChange}
          />
        </View>
        <Text style={styles.tcHint}>
          {selectedCountry.name} formatı: {selectedCountry.code} {selectedCountry.placeholder}
        </Text>
      </View>

      {/* Ödeme */}
      <Text style={styles.sectionTitle}>Kart Bilgileri</Text>
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <CreditCard size={18} color="#2563EB" />
          <Text style={styles.cardHeader}>Kredi / Banka Kartı</Text>
        </View>
        <TextInput
          style={styles.input}
          placeholder="Kart Numarası (16 Hane)"
          keyboardType="numeric"
          maxLength={19}
          value={cardNumber}
          onChangeText={(t) => setCardNumber(formatCardNumber(t))}
        />
        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 1, marginRight: 8 }]}
            placeholder="AA/YY"
            keyboardType="numeric"
            maxLength={5}
            value={expiry}
            onChangeText={(t) => setExpiry(formatExpiry(t))}
          />
          <TextInput
            style={[styles.input, { flex: 1, marginLeft: 8 }]}
            placeholder="CVV"
            keyboardType="numeric"
            maxLength={3}
            secureTextEntry
            value={cvv}
            onChangeText={(t) => setCvv(t.replace(/\D/g, ''))}
          />
        </View>
      </View>

      {/* Fiyat Özeti ve Ödeme Butonu */}
      <View style={styles.priceBreakdownBox}>
        <View style={styles.priceLine}>
          <Text style={styles.priceLineLabel}>Ara Toplam</Text>
          <Text style={styles.priceLineValue}>{formatPrice(breakdown.subtotal)}</Text>
        </View>
        {breakdown.discount > 0 && (
          <View style={styles.priceLine}>
            <Text style={[styles.priceLineLabel, { color: '#16A34A' }]}>
              Kampanya İndirimi ({appliedPromo?.code})
            </Text>
            <Text style={[styles.priceLineValue, { color: '#16A34A' }]}>
              -{formatPrice(breakdown.discount)}
            </Text>
          </View>
        )}
        <View style={[styles.priceLine, styles.totalLine]}>
          <Text style={styles.totalLabel}>Ödenecek Toplam</Text>
          <Text style={styles.totalValue}>{formatPrice(breakdown.total)}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.payBtn, submitting && { opacity: 0.7 }]}
        onPress={handlePayAndBook}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <>
            <ShieldCheck size={20} color="#FFF" />
            <Text style={styles.payBtnText}>
              Öde ve Bileti Al ({formatPrice(breakdown.total)})
            </Text>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 40 },
  summaryCard: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    marginBottom: 18,
  },
  summaryTitle: { color: '#94A3B8', fontSize: 12, fontWeight: '700', marginBottom: 4 },
  summaryRoute: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  summarySeats: { color: '#38BDF8', fontSize: 13, fontWeight: '600', marginTop: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 8 },
  packageRow: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  packageCard: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  packageCardActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  pkgName: { fontSize: 14, fontWeight: '800', color: '#0F172A', marginBottom: 4 },
  pkgDetail: { fontSize: 11, color: '#475569', marginBottom: 4 },
  pkgRule: { fontSize: 10, color: '#16A34A', fontWeight: '700' },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  promoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  promoInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 42,
    backgroundColor: '#F8FAFC',
    fontWeight: '700',
    fontSize: 14,
  },
  promoBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 10,
    justifyContent: 'center',
  },
  promoBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  promoAppliedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  promoAppliedText: { fontSize: 12, color: '#16A34A', fontWeight: '700' },
  promoRemoveText: { fontSize: 12, color: '#DC2626', fontWeight: '700' },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  cardHeader: { fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 8 },
  subLabel: { fontSize: 12, fontWeight: '600', color: '#64748B', marginBottom: 6, marginTop: 2 },
  countryList: { gap: 8, paddingBottom: 10 },
  countryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  countryPillActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  countryFlag: { fontSize: 14 },
  countryCodeText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  countryCodeTextActive: { color: '#2563EB' },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    height: 46,
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
  },
  prefixBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    height: '100%',
    borderRightWidth: 1,
    borderRightColor: '#CBD5E1',
  },
  prefixText: { fontSize: 13, fontWeight: '800', color: '#1E293B' },
  phoneInput: {
    flex: 1,
    paddingHorizontal: 12,
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 10,
    backgroundColor: '#F8FAFC',
  },
  tcInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    backgroundColor: '#F8FAFC',
  },
  tcInput: { flex: 1, marginLeft: 8, fontSize: 14, color: '#0F172A' },
  tcHint: { fontSize: 11, color: '#64748B', marginTop: 5 },
  row: { flexDirection: 'row' },
  priceBreakdownBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  priceLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  priceLineLabel: { fontSize: 13, color: '#475569', fontWeight: '600' },
  priceLineValue: { fontSize: 13, color: '#0F172A', fontWeight: '700' },
  totalLine: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
    marginTop: 4,
    marginBottom: 0,
  },
  totalLabel: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  totalValue: { fontSize: 17, fontWeight: '900', color: '#2563EB' },
  payBtn: {
    flexDirection: 'row',
    backgroundColor: '#16A34A',
    borderRadius: 12,
    height: 54,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  payBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
});