import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import {
  Plane,
  Calendar,
  Clock,
  QrCode,
  Trash2,
  X,
  Search,
  User,
  Luggage,
} from 'lucide-react-native';
import { useBooking } from '../context/BookingContext';

export default function MyTicketsScreen() {
  const { tickets, cancelTicket } = useBooking();

  const [filterTab, setFilterTab] = useState('upcoming'); // 'upcoming' | 'past'
  const [searchPnr, setSearchPnr] = useState('');
  const [selectedBoardingPass, setSelectedBoardingPass] = useState(null);

  const todayStr = new Date().toISOString().split('T')[0];

  const filteredTickets = useMemo(() => {
    return (tickets || []).filter((item) => {
      const flightDate = item?.flight?.date || '';
      const matchesTab =
        filterTab === 'upcoming' ? flightDate >= todayStr : flightDate < todayStr;

      const query = searchPnr.trim().toUpperCase();
      const matchesSearch =
        !query ||
        item.pnr?.toUpperCase().includes(query) ||
        item.flight?.toCity?.toUpperCase().includes(query) ||
        item.flight?.fromCity?.toUpperCase().includes(query);

      return matchesTab && matchesSearch;
    });
  }, [tickets, filterTab, searchPnr, todayStr]);

  const handleCancelPress = (pnr) => {
    Alert.alert(
      'Bileti İptal Et',
      `${pnr} PNR kodlu biletinizi iptal etmek istediğinize emin misiniz? Seçtiğiniz koltuklar yeniden satışa açılacaktır.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Bileti İptal Et',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelTicket(pnr);
              if (selectedBoardingPass?.pnr === pnr) {
                setSelectedBoardingPass(null);
              }
            } catch (error) {
              Alert.alert('Hata', 'Bilet iptal edilirken bir sorun oluştu.');
            }
          },
        },
      ]
    );
  };

  const renderTicketCard = ({ item }) => {
    const isUpcoming = (item?.flight?.date || '') >= todayStr;
    const seatList = (item.seats || []).map((s) => s.code).join(', ');
    const returnSeatList = (item.returnSeats || []).map((s) => s.code).join(', ');

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        style={styles.ticketCard}
        onPress={() => setSelectedBoardingPass(item)}
      >
        {/* Üst Başlık: Havayolu ve PNR */}
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.airlineName}>
              {item.flight?.airline || 'SkyRoute Airlines'}
            </Text>
            <Text style={styles.flightNo}>{item.flight?.flightNumber}</Text>
          </View>
          <View style={styles.pnrBadge}>
            <Text style={styles.pnrLabel}>PNR</Text>
            <Text style={styles.pnrCode}>{item.pnr}</Text>
          </View>
        </View>

        {/* Rota Bilgisi */}
        <View style={styles.routeRow}>
          <View style={styles.cityBlock}>
            <Text style={styles.iataCode}>{item.flight?.fromCode || 'IST'}</Text>
            <Text style={styles.cityName}>{item.flight?.fromCity || 'İstanbul'}</Text>
          </View>

          <View style={styles.planeLine}>
            <View style={styles.dot} />
            <View style={styles.dashedLine} />
            <Plane size={20} color="#2563EB" />
            <View style={styles.dashedLine} />
            <View style={styles.dot} />
          </View>

          <View style={[styles.cityBlock, { alignItems: 'flex-end' }]}>
            <Text style={styles.iataCode}>{item.flight?.toCode || 'ESB'}</Text>
            <Text style={styles.cityName}>{item.flight?.toCity || 'Ankara'}</Text>
          </View>
        </View>

        {/* Tarih, Saat ve Koltuk */}
        <View style={styles.infoGrid}>
          <View style={styles.infoItem}>
            <Calendar size={14} color="#64748B" />
            <Text style={styles.infoText}>{item.flight?.date}</Text>
          </View>
          <View style={styles.infoItem}>
            <Clock size={14} color="#64748B" />
            <Text style={styles.infoText}>{item.flight?.departureTime || '10:30'}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.seatBadgeText}>Koltuk: {seatList || '-'}</Text>
          </View>
        </View>

        {returnSeatList ? (
          <Text style={styles.returnInfoText}>
            Dönüş ({item.returnFlight?.flightNumber}): {item.returnFlight?.date} • Koltuk: {returnSeatList}
          </Text>
        ) : null}

        {/* Alt Aksiyonlar */}
        <View style={styles.cardFooter}>
          <TouchableOpacity
            style={styles.boardingPassBtn}
            onPress={() => setSelectedBoardingPass(item)}
          >
            <QrCode size={16} color="#2563EB" />
            <Text style={styles.boardingPassBtnText}>Biniş Kartı</Text>
          </TouchableOpacity>

          {isUpcoming && (
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => handleCancelPress(item.pnr)}
            >
              <Trash2 size={15} color="#DC2626" />
              <Text style={styles.cancelBtnText}>İptal Et</Text>
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* PNR / Şehir Arama Kutusu */}
      <View style={styles.searchBox}>
        <Search size={18} color="#64748B" />
        <TextInput
          style={styles.searchInput}
          placeholder="PNR kodu veya şehir ara..."
          value={searchPnr}
          onChangeText={setSearchPnr}
          autoCapitalize="characters"
        />
        {searchPnr.length > 0 && (
          <TouchableOpacity onPress={() => setSearchPnr('')}>
            <X size={18} color="#94A3B8" />
          </TouchableOpacity>
        )}
      </View>

      {/* Yaklaşan / Geçmiş Uçuş Sekmeleri */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterTab, filterTab === 'upcoming' && styles.filterTabActive]}
          onPress={() => setFilterTab('upcoming')}
        >
          <Text
            style={[
              styles.filterTabText,
              filterTab === 'upcoming' && styles.filterTabTextActive,
            ]}
          >
            Yaklaşan Uçuşlar
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterTab, filterTab === 'past' && styles.filterTabActive]}
          onPress={() => setFilterTab('past')}
        >
          <Text
            style={[
              styles.filterTabText,
              filterTab === 'past' && styles.filterTabTextActive,
            ]}
          >
            Geçmiş Uçuşlar
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredTickets}
        keyExtractor={(item) => item.pnr}
        renderItem={renderTicketCard}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Plane size={42} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>
              {filterTab === 'upcoming'
                ? 'Yaklaşan uçuşunuz bulunmuyor'
                : 'Geçmiş uçuş kaydı bulunamadı'}
            </Text>
            <Text style={styles.emptySubtitle}>
              Uçuş Ara sekmesinden yeni bir bilet oluşturabilirsiniz.
            </Text>
          </View>
        }
      />

      {/* Tam Ekran Dijital Biniş Kartı Modalı */}
      <Modal
        visible={Boolean(selectedBoardingPass)}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedBoardingPass(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.passContainer}>
            <View style={styles.passTopBar}>
              <Text style={styles.passHeaderTitle}>DİJİTAL BİNİŞ KARTI</Text>
              <TouchableOpacity onPress={() => setSelectedBoardingPass(null)}>
                <X size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {selectedBoardingPass && (
              <View style={styles.passBody}>
                <View style={styles.passRouteRow}>
                  <View>
                    <Text style={styles.passBigCode}>
                      {selectedBoardingPass.flight?.fromCode || 'IST'}
                    </Text>
                    <Text style={styles.passSmallCity}>
                      {selectedBoardingPass.flight?.fromCity}
                    </Text>
                  </View>
                  <Plane size={28} color="#2563EB" />
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.passBigCode}>
                      {selectedBoardingPass.flight?.toCode || 'ESB'}
                    </Text>
                    <Text style={styles.passSmallCity}>
                      {selectedBoardingPass.flight?.toCity}
                    </Text>
                  </View>
                </View>

                <View style={styles.passGrid}>
                  <View style={styles.passCell}>
                    <Text style={styles.passCellLabel}>YOLCU</Text>
                    <View style={styles.inlineIcon}>
                      <User size={14} color="#0F172A" />
                      <Text style={styles.passCellValue}>
                        {selectedBoardingPass.passengerName || 'Yolcu'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.passCell}>
                    <Text style={styles.passCellLabel}>PNR KODU</Text>
                    <Text style={[styles.passCellValue, { color: '#2563EB' }]}>
                      {selectedBoardingPass.pnr}
                    </Text>
                  </View>
                  <View style={styles.passCell}>
                    <Text style={styles.passCellLabel}>TARİH / SAAT</Text>
                    <Text style={styles.passCellValue}>
                      {selectedBoardingPass.flight?.date} •{' '}
                      {selectedBoardingPass.flight?.departureTime || '10:30'}
                    </Text>
                  </View>
                  <View style={styles.passCell}>
                    <Text style={styles.passCellLabel}>KAPI / BİNİŞ</Text>
                    <Text style={styles.passCellValue}>G14 • 09:50</Text>
                  </View>
                  <View style={styles.passCell}>
                    <Text style={styles.passCellLabel}>KOLTUK</Text>
                    <Text style={styles.passCellValue}>
                      {(selectedBoardingPass.seats || []).map((s) => s.code).join(', ')}
                    </Text>
                  </View>
                  <View style={styles.passCell}>
                    <Text style={styles.passCellLabel}>BAGAJ HAKKI</Text>
                    <View style={styles.inlineIcon}>
                      <Luggage size={14} color="#0F172A" />
                      <Text style={styles.passCellValue}>15 kg + 8 kg</Text>
                    </View>
                  </View>
                </View>

                {/* QR Kod Alanı */}
                <View style={styles.qrSection}>
                  <QrCode size={110} color="#0F172A" />
                  <Text style={styles.qrCaption}>
                    {selectedBoardingPass.pnr}-{selectedBoardingPass.flight?.flightNumber}
                  </Text>
                  <Text style={styles.qrHint}>
                    Uçağa biniş kapısında bu kodu görevliye okutunuz
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    margin: 14,
    marginBottom: 8,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#0F172A' },
  filterRow: {
    flexDirection: 'row',
    marginHorizontal: 14,
    marginBottom: 10,
    backgroundColor: '#E2E8F0',
    borderRadius: 10,
    padding: 4,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  filterTabActive: { backgroundColor: '#2563EB' },
  filterTabText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  filterTabTextActive: { color: '#FFFFFF' },
  listContent: { padding: 14, paddingTop: 4, paddingBottom: 30 },
  ticketCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  airlineName: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  flightNo: { fontSize: 12, color: '#64748B', marginTop: 2 },
  pnrBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    alignItems: 'center',
  },
  pnrLabel: { fontSize: 10, fontWeight: '700', color: '#3B82F6' },
  pnrCode: { fontSize: 14, fontWeight: '800', color: '#1D4ED8' },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  cityBlock: { width: 85 },
  iataCode: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  cityName: { fontSize: 12, color: '#64748B' },
  planeLine: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#2563EB' },
  dashedLine: { flex: 1, height: 1, backgroundColor: '#CBD5E1' },
  infoGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 10,
  },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  infoText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  seatBadgeText: { fontSize: 12, fontWeight: '800', color: '#2563EB' },
  returnInfoText: {
    fontSize: 12,
    color: '#475569',
    marginTop: 8,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  boardingPassBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  boardingPassBtnText: { fontSize: 13, fontWeight: '700', color: '#2563EB' },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  cancelBtnText: { fontSize: 13, fontWeight: '700', color: '#DC2626' },
  emptyBox: { alignItems: 'center', marginTop: 60, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#334155', marginTop: 12 },
  emptySubtitle: { fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: 4 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  passContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    overflow: 'hidden',
  },
  passTopBar: {
    backgroundColor: '#2563EB',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
  },
  passHeaderTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', letterSpacing: 1 },
  passBody: { padding: 20 },
  passRouteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  passBigCode: { fontSize: 30, fontWeight: '900', color: '#0F172A' },
  passSmallCity: { fontSize: 13, color: '#64748B' },
  passGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 16,
    rowGap: 14,
  },
  passCell: { width: '50%' },
  passCellLabel: { fontSize: 10, fontWeight: '700', color: '#94A3B8', marginBottom: 3 },
  passCellValue: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  inlineIcon: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  qrSection: {
    alignItems: 'center',
    marginTop: 22,
    paddingTop: 18,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
  },
  qrCaption: { fontSize: 14, fontWeight: '800', color: '#0F172A', marginTop: 8 },
  qrHint: { fontSize: 11, color: '#64748B', marginTop: 3 },
});