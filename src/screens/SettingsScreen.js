import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {
  User,
  Mail,
  LogOut,
  Trash2,
  KeyRound,
  ShieldCheck,
  Ticket,
  Globe,
  Coins,
} from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { useBooking } from '../context/BookingContext';

const CURRENCY_OPTIONS = [
  { code: 'TRY', label: 'TRY (₺)' },
  { code: 'USD', label: 'USD ($)' },
  { code: 'EUR', label: 'EUR (€)' },
];

const LANGUAGE_OPTIONS = [
  { code: 'TR', label: 'Türkçe' },
  { code: 'EN', label: 'English' },
];

export default function SettingsScreen() {
  const { user, logout, resetPassword, deleteAccount } = useAuth();
  const { tickets, language, setLanguage, currency, setCurrency } = useBooking();
  const [processing, setProcessing] = useState(false);

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    try {
      setProcessing(true);
      await resetPassword(user.email);
      Alert.alert(
        'E-posta Gönderildi',
        `${user.email} adresine şifre sıfırlama bağlantısı gönderildi.`
      );
    } catch (error) {
      Alert.alert('Hata', 'Şifre sıfırlama e-postası gönderilemedi.');
    } finally {
      setProcessing(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Çıkış Yap', 'Hesabınızdan çıkış yapmak istediğinize emin misiniz?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Çıkış Yap',
        style: 'destructive',
        onPress: async () => {
          try {
            await logout();
          } catch (error) {
            Alert.alert('Hata', 'Çıkış yapılırken bir sorun oluştu.');
          }
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Hesabı Kalıcı Olarak Sil',
      'Bu işlem geri alınamaz! Hesabınız, tüm aktif biletleriniz ve seçtiğiniz koltuklar veritabanından kalıcı olarak silinecektir. Devam etmek istiyor musunuz?',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Evet, Hesabımı Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              setProcessing(true);
              await deleteAccount();
              Alert.alert('Hesap Silindi', 'Hesabınız ve tüm verileriniz silindi.');
            } catch (error) {
              if (error.code === 'auth/requires-recent-login') {
                Alert.alert(
                  'Güvenlik Doğrulaması Gerekli',
                  'Hesabınızı silebilmek için güvenlik gereği çıkış yapıp tekrar giriş yaptıktan hemen sonra bu işlemi denemelisiniz.'
                );
              } else {
                Alert.alert('Hata', 'Hesap silinirken bir sorun oluştu: ' + error.message);
              }
            } finally {
              setProcessing(false);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Profil Kartı */}
      <View style={styles.profileCard}>
        <View style={styles.avatarCircle}>
          <User size={32} color="#FFFFFF" />
        </View>
        <Text style={styles.userName}>
          {user?.displayName || 'SkyRoute Yolcusu'}
        </Text>
        <View style={styles.emailRow}>
          <Mail size={14} color="#64748B" />
          <Text style={styles.userEmail}>{user?.email}</Text>
        </View>

        <View style={styles.statsBadge}>
          <Ticket size={15} color="#2563EB" />
          <Text style={styles.statsText}>
            Aktif Bilet Sayısı: {tickets.length}
          </Text>
        </View>
      </View>

      {/* Uygulama Tercihleri: Dil ve Para Birimi */}
      <Text style={styles.sectionTitle}>Uygulama Tercihleri</Text>
      <View style={styles.menuCard}>
        <View style={styles.preferenceBlock}>
          <View style={styles.prefHeaderRow}>
            <View style={[styles.iconBox, { backgroundColor: '#EFF6FF' }]}>
              <Globe size={20} color="#2563EB" />
            </View>
            <View style={styles.menuTextBox}>
              <Text style={styles.menuTitle}>Dil Seçimi</Text>
              <Text style={styles.menuSubtitle}>Uygulama arayüz dilini belirleyin</Text>
            </View>
          </View>
          <View style={styles.pillGroup}>
            {LANGUAGE_OPTIONS.map((item) => {
              const active = language === item.code;
              return (
                <TouchableOpacity
                  key={item.code}
                  style={[styles.optionPill, active && styles.optionPillActive]}
                  onPress={() => setLanguage(item.code)}
                >
                  <Text style={[styles.optionPillText, active && styles.optionPillTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.preferenceBlock}>
          <View style={styles.prefHeaderRow}>
            <View style={[styles.iconBox, { backgroundColor: '#F0FDF4' }]}>
              <Coins size={20} color="#16A34A" />
            </View>
            <View style={styles.menuTextBox}>
              <Text style={styles.menuTitle}>Para Birimi</Text>
              <Text style={styles.menuSubtitle}>Bilet fiyatlarının gösterim birimi</Text>
            </View>
          </View>
          <View style={styles.pillGroup}>
            {CURRENCY_OPTIONS.map((item) => {
              const active = currency === item.code;
              return (
                <TouchableOpacity
                  key={item.code}
                  style={[styles.optionPill, active && styles.optionPillActive]}
                  onPress={() => setCurrency(item.code)}
                >
                  <Text style={[styles.optionPillText, active && styles.optionPillTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>

      {/* Hesap İşlemleri */}
      <Text style={styles.sectionTitle}>Hesap ve Güvenlik</Text>
      <View style={styles.menuCard}>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={handlePasswordReset}
          disabled={processing}
        >
          <View style={[styles.iconBox, { backgroundColor: '#EFF6FF' }]}>
            <KeyRound size={20} color="#2563EB" />
          </View>
          <View style={styles.menuTextBox}>
            <Text style={styles.menuTitle}>Şifre Sıfırlama Bağlantısı Gönder</Text>
            <Text style={styles.menuSubtitle}>E-posta adresinize sıfırlama linki yollar</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.divider} />

        <View style={styles.menuItem}>
          <View style={[styles.iconBox, { backgroundColor: '#F0FDF4' }]}>
            <ShieldCheck size={20} color="#16A34A" />
          </View>
          <View style={styles.menuTextBox}>
            <Text style={styles.menuTitle}>Bulut Senkronizasyonu Aktif</Text>
            <Text style={styles.menuSubtitle}>Biletleriniz Firebase Firestore ile korunuyor</Text>
          </View>
        </View>
      </View>

      {/* Oturum ve Tehlikeli Alan */}
      <Text style={styles.sectionTitle}>Oturum Yönetimi</Text>
      <View style={styles.menuCard}>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={handleLogout}
          disabled={processing}
        >
          <View style={[styles.iconBox, { backgroundColor: '#FFF7ED' }]}>
            <LogOut size={20} color="#EA580C" />
          </View>
          <View style={styles.menuTextBox}>
            <Text style={[styles.menuTitle, { color: '#EA580C' }]}>Çıkış Yap</Text>
            <Text style={styles.menuSubtitle}>Mevcut oturumu güvenli şekilde sonlandır</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity
          style={styles.menuItem}
          onPress={handleDeleteAccount}
          disabled={processing}
        >
          <View style={[styles.iconBox, { backgroundColor: '#FEF2F2' }]}>
            <Trash2 size={20} color="#DC2626" />
          </View>
          <View style={styles.menuTextBox}>
            <Text style={[styles.menuTitle, { color: '#DC2626' }]}>
              Hesabı Kalıcı Olarak Sil
            </Text>
            <Text style={styles.menuSubtitle}>
              Hesabı, biletleri ve koltuk kayıtlarını veritabanından siler
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {processing && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.loadingText}>İşlem gerçekleştiriliyor...</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 18, paddingBottom: 40 },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 22,
    alignItems: 'center',
    marginBottom: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  userName: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  userEmail: { fontSize: 13, color: '#64748B' },
  statsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 14,
  },
  statsText: { fontSize: 13, fontWeight: '700', color: '#2563EB' },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 8,
    marginLeft: 4,
    textTransform: 'uppercase',
  },
  menuCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 20,
    overflow: 'hidden',
  },
  preferenceBlock: {
    padding: 15,
  },
  prefHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 12,
  },
  pillGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  optionPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  optionPillActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  optionPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  optionPillTextActive: {
    color: '#2563EB',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    gap: 14,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuTextBox: { flex: 1 },
  menuTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  menuSubtitle: { fontSize: 12, color: '#64748B', marginTop: 2 },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginLeft: 15 },
  loadingOverlay: {
    marginTop: 10,
    alignItems: 'center',
    padding: 12,
  },
  loadingText: {
    marginTop: 6,
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
  },
});