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
import { Tag, Sparkles, CheckCircle2, Copy, Percent } from 'lucide-react-native';
import { useBooking } from '../context/BookingContext';

const CAMPAIGNS = [
  {
    id: 'newyear15',
    code: 'YILBASI15',
    discountRate: 0.15,
    title: 'Yılbaşı Özel %15 İndirim!',
    description:
      'Yeni yıla gökyüzünde girin! Tüm yurt içi ve yurt dışı uçuşlarda geçerli %15 anında indirim fırsatı.',
    validUntil: '31 Aralık 2026',
    badge: 'YILBAŞI ÖZEL',
    accentColor: '#DC2626',
    bgColor: '#FEF2F2',
  },
  {
    id: 'early10',
    code: 'ERKEN10',
    discountRate: 0.10,
    title: 'Erken Rezervasyon %10 İndirim',
    description:
      'Seyahat planını şimdiden yap, tüm uçuş paketlerinde %10 ekstra indirim kazan.',
    validUntil: '15 Ocak 2027',
    badge: 'FIRSAT',
    accentColor: '#2563EB',
    bgColor: '#EFF6FF',
  },
];

export default function CampaignsScreen({ navigation }) {
  const { appliedPromo, applyPromoCode, removePromoCode } = useBooking();
  const [couponInput, setCouponInput] = useState(appliedPromo?.code || '');

  const handleApplyInput = () => {
    const result = applyPromoCode(couponInput);
    if (result.success) {
      Alert.alert('Kupon Uygulandı', result.message);
    } else {
      Alert.alert('Geçersiz Kupon', result.message);
    }
  };

  const handleSelectCampaign = (code) => {
    setCouponInput(code);
    const result = applyPromoCode(code);
    if (result.success) {
      Alert.alert(
        'Kampanya Aktif!',
        `${code} kuponu sepetinize tanımlandı. Uçuş arayıp indirimi ödeme ekranında kullanabilirsiniz.`,
        [
          { text: 'Tamam' },
          {
            text: 'Uçuş Ara',
            onPress: () => navigation.navigate('SearchTab'),
          },
        ]
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Kampanyalar & Fırsatlar</Text>
          <Text style={styles.headerSubtitle}>
            Kupon kodunu uygula, uçuşlarında anında indirim kazan
          </Text>
        </View>

        {/* Kupon Kodu Giriş Kartı */}
        <View style={styles.couponBox}>
          <View style={styles.couponHeader}>
            <Tag size={18} color="#2563EB" />
            <Text style={styles.couponLabel}>Kupon Kodu Kullan</Text>
          </View>

          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={couponInput}
              onChangeText={(text) => setCouponInput(text.toUpperCase())}
              placeholder="Örn: YILBASI15"
              autoCapitalize="characters"
            />
            <TouchableOpacity style={styles.applyBtn} onPress={handleApplyInput}>
              <Text style={styles.applyBtnText}>Uygula</Text>
            </TouchableOpacity>
          </View>

          {appliedPromo && (
            <View style={styles.activePromoBanner}>
              <CheckCircle2 size={16} color="#16A34A" />
              <Text style={styles.activePromoText}>
                Aktif Kupon: <Text style={{ fontWeight: '800' }}>{appliedPromo.code}</Text> (%
                {Math.round(appliedPromo.rate * 100)} indirim)
              </Text>
              <TouchableOpacity
                onPress={() => {
                  removePromoCode();
                  setCouponInput('');
                }}
              >
                <Text style={styles.removeText}>Kaldır</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Kampanya Listesi */}
        <Text style={styles.sectionTitle}>Aktif Kampanyalar</Text>

        {CAMPAIGNS.map((item) => {
          const isSelected = appliedPromo?.code === item.code;
          return (
            <View
              key={item.id}
              style={[
                styles.campaignCard,
                { borderColor: isSelected ? '#16A34A' : '#E2E8F0' },
              ]}
            >
              <View style={styles.cardTopRow}>
                <View style={[styles.badge, { backgroundColor: item.bgColor }]}>
                  <Sparkles size={13} color={item.accentColor} />
                  <Text style={[styles.badgeText, { color: item.accentColor }]}>
                    {item.badge}
                  </Text>
                </View>
                <Text style={styles.validText}>Son: {item.validUntil}</Text>
              </View>

              <Text style={styles.campaignTitle}>{item.title}</Text>
              <Text style={styles.campaignDesc}>{item.description}</Text>

              <View style={styles.cardFooter}>
                <View style={styles.codePill}>
                  <Percent size={14} color="#0F172A" />
                  <Text style={styles.codeText}>{item.code}</Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.useBtn,
                    isSelected && { backgroundColor: '#16A34A' },
                  ]}
                  onPress={() => handleSelectCampaign(item.code)}
                >
                  <Copy size={14} color="#FFF" />
                  <Text style={styles.useBtnText}>
                    {isSelected ? 'Uygulandı' : 'Kuponu Seç'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  content: { padding: 20, paddingBottom: 40 },
  header: { marginBottom: 18, marginTop: 6 },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#0F172A' },
  headerSubtitle: { fontSize: 13, color: '#64748B', marginTop: 4 },
  couponBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  couponHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  couponLabel: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  inputRow: { flexDirection: 'row', gap: 10 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    backgroundColor: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  applyBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 10,
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  applyBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  activePromoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 8,
    padding: 10,
    marginTop: 12,
    gap: 6,
  },
  activePromoText: { flex: 1, fontSize: 12, color: '#15803D' },
  removeText: { fontSize: 12, fontWeight: '700', color: '#DC2626' },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 12,
  },
  campaignCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1.5,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: { fontSize: 11, fontWeight: '800' },
  validText: { fontSize: 11, color: '#64748B', fontWeight: '600' },
  campaignTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
  campaignDesc: { fontSize: 13, color: '#475569', lineHeight: 19, marginBottom: 14 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  codePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#94A3B8',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  codeText: { fontSize: 13, fontWeight: '800', color: '#0F172A', letterSpacing: 0.5 },
  useBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  useBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});