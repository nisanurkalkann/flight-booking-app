import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ticket, Plane, Armchair, Trash2 } from 'lucide-react-native';
import { useBooking } from '../context/BookingContext';

export default function MyTicketsScreen() {
  const { tickets, cancelTicket } = useBooking();

  const handleCancelPress = (ticket) => {
    Alert.alert(
      'Bilet İptali',
      `${ticket.pnr} PNR kodlu (${ticket.flight?.origin} ➔ ${ticket.flight?.destination}) biletinizi iptal etmek istediğinize emin misiniz?`,
      [
        {
          text: 'Vazgeç',
          style: 'cancel',
        },
        {
          text: 'Evet, İptal Et',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelTicket(ticket.pnr);
              Alert.alert(
                'Bilet İptal Edildi',
                `${ticket.pnr} kodlu rezervasyonunuz iptal edildi ve iade süreci başlatıldı.`
              );
            } catch (error) {
              Alert.alert('Hata', error.message);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>Biletlerim</Text>
      <Text style={styles.subtitle}>
        Satın aldığınız uçak biletlerini burada görebilir veya iptal edebilirsiniz.
      </Text>

      {tickets.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ticket size={45} color="#94A3B8" />
          <Text style={styles.emptyTitle}>
            Henüz biletiniz bulunmuyor
          </Text>
          <Text style={styles.emptyText}>
            Bir uçuş seçip rezervasyonunuzu tamamladığınızda
            biletiniz burada görüntülenecek.
          </Text>
        </View>
      ) : (
        tickets.map((ticket, index) => (
          <View style={styles.ticketCard} key={ticket.pnr || index}>
            <View style={styles.ticketHeader}>
              <View>
                <Text style={styles.airline}>
                  {ticket.flight?.airline || 'Havayolu'}
                </Text>
                <Text style={styles.flightNumber}>
                  {ticket.flight?.flightNumber || '-'}
                </Text>
              </View>

              <View style={styles.pnrBox}>
                <Text style={styles.pnrLabel}>PNR KODU</Text>
                <Text style={styles.pnr}>{ticket.pnr}</Text>
              </View>
            </View>

            <View style={styles.routeContainer}>
              <View style={styles.airport}>
                <Text style={styles.city}>
                  {ticket.flight?.origin || '-'}
                </Text>
                <Text style={styles.airportLabel}>Kalkış</Text>
              </View>

              <Plane size={22} color="#2563EB" />

              <View style={styles.airport}>
                <Text style={styles.city}>
                  {ticket.flight?.destination || '-'}
                </Text>
                <Text style={styles.airportLabel}>Varış</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Tarih</Text>
              <Text style={styles.detailValue}>
                {ticket.flight?.date || '-'}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Kalkış Saati</Text>
              <Text style={styles.detailValue}>
                {ticket.flight?.departureTime || '-'}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Kabin Sınıfı</Text>
              <Text style={styles.detailValue}>
                {ticket.cabinClass || '-'}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Yolcu Sayısı</Text>
              <Text style={styles.detailValue}>
                {ticket.passengersCount || 1}
              </Text>
            </View>

            <View style={styles.seatSection}>
              <View style={styles.sectionHeading}>
                <Armchair size={18} color="#2563EB" />
                <Text style={styles.sectionHeadingText}>
                  Koltuk ve Yolcu Bilgileri
                </Text>
              </View>

              {(ticket.seats || (ticket.seat ? [ticket.seat] : [])).map(
                (seat, seatIndex) => {
                  const passenger =
                    ticket.passengerInfos?.[seatIndex] ||
                    ticket.passengerInfo;

                  return (
                    <View
                      style={styles.passengerRow}
                      key={`${seat.code || 'seat'}-${seatIndex}`}
                    >
                      <View>
                        <Text style={styles.passengerName}>
                          {passenger?.fullName || 'Yolcu'}
                        </Text>
                        <Text style={styles.passengerEmail}>
                          {passenger?.email || ''}
                        </Text>
                      </View>

                      <View style={styles.seatBadge}>
                        <Text style={styles.seatText}>
                          {seat.code || '-'}
                        </Text>
                      </View>
                    </View>
                  );
                }
              )}
            </View>

            <View style={styles.totalContainer}>
              <Text style={styles.totalLabel}>Toplam Tutar</Text>
              <Text style={styles.totalPrice}>
                {(ticket.totalPrice || 0).toLocaleString('tr-TR')} ₺
              </Text>
            </View>

            <Text style={styles.bookingDate}>
              Rezervasyon tarihi: {ticket.bookedAt || '-'}
            </Text>

            {/* Bilet İptal Butonu */}
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => handleCancelPress(ticket)}
            >
              <Trash2 size={16} color="#DC2626" />
              <Text style={styles.cancelBtnText}>Bileti İptal Et</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  content: {
    padding: 16,
    paddingBottom: 30,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: '#1E293B',
  },
  subtitle: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 5,
    marginBottom: 20,
  },
  emptyCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    marginTop: 30,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#334155',
    marginTop: 15,
  },
  emptyText: {
    color: '#64748B',
    textAlign: 'center',
    fontSize: 13,
    marginTop: 8,
    lineHeight: 20,
  },
  ticketCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 18,
    elevation: 3,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  airline: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E293B',
  },
  flightNumber: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 4,
  },
  pnrBox: {
    backgroundColor: '#EFF6FF',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  pnrLabel: {
    fontSize: 9,
    color: '#64748B',
    fontWeight: '700',
  },
  pnr: {
    fontSize: 15,
    color: '#2563EB',
    fontWeight: '800',
    marginTop: 3,
  },
  routeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 22,
  },
  airport: {
    flex: 1,
  },
  city: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E293B',
  },
  airportLabel: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 3,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginBottom: 14,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 11,
  },
  detailLabel: {
    color: '#64748B',
    fontSize: 13,
  },
  detailValue: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '600',
  },
  seatSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    marginTop: 5,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 12,
  },
  sectionHeadingText: {
    color: '#334155',
    fontWeight: '700',
    fontSize: 13,
  },
  passengerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingVertical: 10,
  },
  passengerName: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '700',
  },
  passengerEmail: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 3,
  },
  seatBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 7,
  },
  seatText: {
    color: '#1D4ED8',
    fontWeight: '800',
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  totalLabel: {
    color: '#64748B',
    fontSize: 13,
  },
  totalPrice: {
    color: '#16A34A',
    fontSize: 19,
    fontWeight: '800',
  },
  bookingDate: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 12,
    textAlign: 'right',
  },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    paddingVertical: 11,
    marginTop: 14,
    gap: 6,
  },
  cancelBtnText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '700',
  },
});