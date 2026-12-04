
import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BookingContext = createContext();

export const BookingProvider = ({ children }) => {
  const [selectedFlight, setSelectedFlight] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [passengersCount, setPassengersCount] = useState(1);
  const [cabinClass, setCabinClass] = useState('Economy');
  const [tickets, setTickets] = useState([]);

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

  const completeBooking = async (passengerInfos) => {
    try {
      if (!selectedFlight) {
        throw new Error('Uçuş bilgisi bulunamadı.');
      }

      if (selectedSeats.length !== passengersCount) {
        throw new Error('Lütfen her yolcu için bir koltuk seçin.');
      }

      if (passengerInfos.length !== passengersCount) {
        throw new Error('Yolcu bilgileri eksik.');
      }

      const pnr = Math.random()
        .toString(36)
        .substring(2, 8)
        .toUpperCase();

      const classMultiplier = cabinClass === 'Business' ? 1.8 : 1;

      const seatExtra = selectedSeats.reduce(
        (total, seat) => total + seat.extraFee,
        0
      );

      const baseTotal = Math.round(
        selectedFlight.price * classMultiplier * passengersCount
      );

      const totalPrice = baseTotal + seatExtra;

      const newTicket = {
        pnr,
        flight: selectedFlight,
        seats: selectedSeats,
        passengers: passengerInfos,
        cabinClass,
        passengersCount,
        totalPrice,
        bookedAt: new Date().toLocaleDateString('tr-TR'),
      };

      const updatedTickets = [newTicket, ...tickets];

      await AsyncStorage.setItem(
        '@saved_tickets',
        JSON.stringify(updatedTickets)
      );

      setTickets(updatedTickets);

      return newTicket;

    } catch (error) {
      console.error('Bilet oluşturma hatası:', error);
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
