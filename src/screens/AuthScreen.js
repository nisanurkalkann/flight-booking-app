import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plane, Mail, Lock, User, AlertCircle } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';

export default function AuthScreen() {
  const { login, register } = useAuth();

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const mapFirebaseError = (code) => {
    switch (code) {
      case 'auth/invalid-email':
        return 'Geçersiz e-posta adresi formatı.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'E-posta adresi veya şifre hatalı.';
      case 'auth/email-already-in-use':
        return 'Bu e-posta adresi zaten kayıtlı.';
      case 'auth/weak-password':
        return 'Şifre en az 6 karakter olmalıdır.';
      default:
        return 'İşlem sırasında bir hata oluştu. Bilgilerinizi kontrol edin.';
    }
  };

  const handleSubmit = async () => {
    setError('');

    if (isRegisterMode && !fullName.trim()) {
      setError('Lütfen Ad Soyad bilginizi girin.');
      return;
    }
    if (!email.trim() || !password) {
      setError('Lütfen e-posta ve şifre alanlarını doldurun.');
      return;
    }
    if (isRegisterMode) {
      const strongPasswordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*.,_-]).{8,}$/;
      if (!strongPasswordRegex.test(password)) {
        setError(
          'Şifreniz en az 8 karakter olmalı; en az 1 büyük harf, 1 rakam ve 1 özel karakter (!@#$%^&*.,_-) içermelidir.'
        );
        return;
      }
    }
    try {
      setSubmitting(true);
      if (isRegisterMode) {
        await register(fullName, email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(mapFirebaseError(err.code));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandBox}>
            <View style={styles.logoCircle}>
              <Plane size={34} color="#FFFFFF" />
            </View>
            <Text style={styles.brandTitle}>SkyRoute Mobil</Text>
            <Text style={styles.brandSubtitle}>
              {isRegisterMode
                ? 'Yeni hesap oluşturarak biletlerini bulutta sakla'
                : 'Uçuş aramak ve biletlerine erişmek için giriş yap'}
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.tabRow}>
              <TouchableOpacity
                style={[styles.tabBtn, !isRegisterMode && styles.tabBtnActive]}
                onPress={() => {
                  setIsRegisterMode(false);
                  setError('');
                }}
              >
                <Text
                  style={[
                    styles.tabText,
                    !isRegisterMode && styles.tabTextActive,
                  ]}
                >
                  Giriş Yap
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabBtn, isRegisterMode && styles.tabBtnActive]}
                onPress={() => {
                  setIsRegisterMode(true);
                  setError('');
                }}
              >
                <Text
                  style={[
                    styles.tabText,
                    isRegisterMode && styles.tabTextActive,
                  ]}
                >
                  Kayıt Ol
                </Text>
              </TouchableOpacity>
            </View>

            {isRegisterMode && (
              <>
                <Text style={styles.label}>Ad Soyad</Text>
                <View style={styles.inputRow}>
                  <User size={18} color="#2563EB" />
                  <TextInput
                    style={styles.input}
                    placeholder="Örn: Nisa Nur Kalkan"
                    autoCapitalize="words"
                    value={fullName}
                    onChangeText={setFullName}
                  />
                </View>
              </>
            )}

            <Text style={styles.label}>E-posta</Text>
            <View style={styles.inputRow}>
              <Mail size={18} color="#2563EB" />
              <TextInput
                style={styles.input}
                placeholder="ornek@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <Text style={styles.label}>Şifre</Text>
            <View style={styles.inputRow}>
              <Lock size={18} color="#2563EB" />
              <TextInput
                style={styles.input}
                placeholder={
                  isRegisterMode
                    ? 'En az 8 karakter, büyük harf, sayı ve sembol'
                    : 'Şifrenizi girin'
                }
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <AlertCircle size={16} color="#DC2626" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.submitBtnText}>
                  {isRegisterMode ? 'Hesap Oluştur' : 'Giriş Yap'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  brandBox: { alignItems: 'center', marginBottom: 26 },
  logoCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    elevation: 4,
  },
  brandTitle: { fontSize: 26, fontWeight: '800', color: '#0F172A' },
  brandSubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    elevation: 3,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 4,
    marginBottom: 18,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabBtnActive: { backgroundColor: '#2563EB' },
  tabText: { fontSize: 14, fontWeight: '700', color: '#64748B' },
  tabTextActive: { color: '#FFFFFF' },
  label: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 48,
    backgroundColor: '#F8FAFC',
    marginBottom: 14,
  },
  input: { flex: 1, marginLeft: 10, fontSize: 15, color: '#0F172A' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
    gap: 8,
  },
  errorText: { color: '#DC2626', fontSize: 13, fontWeight: '600', flex: 1 },
  submitBtn: {
    backgroundColor: '#2563EB',
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});