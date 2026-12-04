
import React, {
  createContext,
  useState,
  useEffect,
  useContext,
} from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';

const BookingContext = createContext();

export const BookingProvider = ({ children }) => {
  const [selectedFlight, setSelectedFlight] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [passengersCount, setPassengersCount] = useState(1);
  const [cabinClass, setCabinClass] = useState('Economy');
  const [tickets, setTickets] = useState([]);

  // Kayıtlı biletleri uygulama açıldığında yükle
  useEffect(() => {
    loadSavedTickets();
  }, []);

  const loadSavedTickets = async () => {
    try {
      const saved = await AsyncStorage.getItem('@saved_tickets');

      if (saved) {
        setTickets(JSON.parse(saved));
      }
    } catch (error) {
      console.error('Biletler yüklenemedi:', error);
    }
  };

  // Rezervasyonu tamamla
  const completeBooking = async (passengerInfos) => {
    try {
      if (!selectedFlight) {
        throw new Error('Uçuş bilgisi bulunamadı.');
      }

      if (selectedSeats.length !== passengersCount) {
        throw new Error('Her yolcu için bir koltuk seçmelisiniz.');
      }

      if (
        !Array.isArray(passengerInfos) ||
        passengerInfos.length !== passengersCount
      ) {
        throw new Error('Yolcu bilgileri eksik.');
      }

      if (
        passengerInfos.some(
          (passenger) =>
            !passenger.fullName?.trim() ||
            !passenger.email?.trim()
        )
      ) {
        throw new Error('Lütfen tüm yolcuların bilgilerini doldurun.');
      }

      // Benzersiz rezervasyon kodu oluştur
      const pnr = Math.random()
        .toString(36)
        .substring(2, 8)
        .toUpperCase();

      // Business sınıfı fiyat çarpanı
      const classMultiplier =
        cabinClass === 'Business' ? 1.8 : 1;

      // Koltuk ek ücretlerini topla
      const seatExtra = selectedSeats.reduce(
        (total, seat) => total + (seat.extraFee || 0),
        0
      );

      // Toplam uçuş ücretini hesapla
      const baseTotal = Math.round(
        selectedFlight.price *
          classMultiplier *
          passengersCount
      );

      const totalPrice = baseTotal + seatExtra;

      // Yeni bilet oluştur
      const newTicket = {
        pnr,
        flight: selectedFlight,
        seats: selectedSeats,
        cabinClass,
        passengersCount,
        passengerInfos,
        totalPrice,
        bookedAt: new Date().toLocaleDateString('tr-TR'),
      };

      // Bileti kaydet
      const updatedTickets = [newTicket, ...tickets];

      await AsyncStorage.setItem(
        '@saved_tickets',
        JSON.stringify(updatedTickets)
      );

      setTickets(updatedTickets);

      return newTicket;

    } catch (error) {
      console.error('Rezervasyon hatası:', error);
      throw error;
    }
  };

  return (
    <BookingContext.Provider
      value={{
        selectedFlight,
        setSelectedFlight,

        selectedSeats,
        setSelectedSeats,

        passengersCount,
        setPassengersCount,

        cabinClass,
        setCabinClass,

        tickets,
        completeBooking,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
};

export const useBooking = () => useContext(BookingContext);
