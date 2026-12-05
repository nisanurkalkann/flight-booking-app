import React, { createContext, useState, useEffect, useContext } from 'react';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDoc,
  onSnapshot,
  query,
  where,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from './AuthContext';

const BookingContext = createContext();

export const FARE_PACKAGES = [
  {
    id: 'eco',
    name: 'EcoFly',
    baggage: '15 kg Bagaj + 8 kg Kabin',
    changeRule: 'Değişiklik ücretli, iptal yok',
    extraPrice: 0,
  },
  {
    id: 'flex',
    name: 'ExtraFlex',
    baggage: '20 kg Bagaj + 8 kg Kabin',
    changeRule: 'Ücretsiz değişiklik + Koltuk seçimi',
    extraPrice: 450,
  },
  {
    id: 'plus',
    name: 'PrimePlus',
    baggage: '30 kg Bagaj + İkram',
    changeRule: 'Kesintisiz ücretsiz iptal & değişiklik',
    extraPrice: 950,
  },
];

// Uçuş ve tarihe göre benzersiz koltuk doküman anahtarı üretir (Örn: TK2150_2026-12-10)
export const buildFlightSeatKey = (flight) => {
  if (!flight) return '';
  const flightCode = (flight.flightNumber || flight.id || 'FLIGHT').replace(/[^a-zA-Z0-9]/g, '');
  const flightDate = (flight.date || 'NODATE').replace(/[^0-9-]/g, '');
  return `${flightCode}_${flightDate}`;
};

export const BookingProvider = ({ children }) => {
  const { user } = useAuth();

  // Yolculuk tipi ve tarihler
  const [tripType, setTripType] = useState('one-way'); // 'one-way' | 'round-trip'
  const [returnDate, setReturnDate] = useState('2026-12-15');

  // Gidiş uçuşu & koltukları
  const [selectedFlight, setSelectedFlight] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);

  // Dönüş uçuşu & koltukları
  const [selectedReturnFlight, setSelectedReturnFlight] = useState(null);
  const [selectedReturnSeats, setSelectedReturnSeats] = useState([]);

  // Yolcu, sınıf ve tarife paketi
  const [passengersCount, setPassengersCount] = useState(1);
  const [cabinClass, setCabinClass] = useState('Economy');
  const [farePackage, setFarePackage] = useState(FARE_PACKAGES[0]);

  // Buluttan gelen kullanıcı biletleri
  const [tickets, setTickets] = useState([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);

  // Giriş yapan kullanıcının biletlerini Firestore'dan gerçek zamanlı dinle
  useEffect(() => {
    if (!user?.uid) {
      setTickets([]);
      return;
    }

    setTicketsLoading(true);
    const bookingsRef = collection(db, 'bookings');
    const q = query(bookingsRef, where('userId', '==', user.uid));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetchedTickets = snapshot.docs
          .map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setTickets(fetchedTickets);
        setTicketsLoading(false);
      },
      (error) => {
        console.error('Firestore bilet dinleme hatası:', error);
        setTicketsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // Dinamik toplam fiyat hesaplayıcı
  const calculateTotalPrice = () => {
    if (!selectedFlight) return 0;

    const classMultiplier = cabinClass === 'Business' ? 1.8 : 1;
    const legCount = tripType === 'round-trip' && selectedReturnFlight ? 2 : 1;

    const outboundBase = Math.round(
      selectedFlight.price * classMultiplier * passengersCount
    );
    const returnBase =
      legCount === 2
        ? Math.round(selectedReturnFlight.price * classMultiplier * passengersCount)
        : 0;

    const outboundSeatExtra = selectedSeats.reduce(
      (sum, seat) => sum + (seat.extraFee || 0),
      0
    );
    const returnSeatExtra =
      legCount === 2
        ? selectedReturnSeats.reduce((sum, seat) => sum + (seat.extraFee || 0), 0)
        : 0;

    const packageExtra =
      (farePackage?.extraPrice || 0) * passengersCount * legCount;

    return (
      outboundBase +
      returnBase +
      outboundSeatExtra +
      returnSeatExtra +
      packageExtra
    );
  };

  // Seçilen uçuşun buluttaki dolu koltuklarını getir
  const getOccupiedSeatsForFlight = async (flight) => {
    const key = buildFlightSeatKey(flight);
    if (!key) return [];
    const seatDocRef = doc(db, 'occupiedSeats', key);
    const snap = await getDoc(seatDocRef);
    return snap.exists() ? snap.data().seats || [] : [];
  };

  // Rezervasyonu Firestore'a kaydet ve koltukları bulutta kilitle
  const completeBooking = async (passengerInfos) => {
    if (!user?.uid) throw new Error('Bilet almak için giriş yapmış olmalısınız.');
    if (!selectedFlight) throw new Error('Gidiş uçuşu bilgisi bulunamadı.');
    if (selectedSeats.length !== passengersCount) {
      throw new Error('Her yolcu için gidiş koltuğu seçmelisiniz.');
    }
    if (tripType === 'round-trip') {
      if (!selectedReturnFlight) throw new Error('Dönüş uçuşu seçilmedi.');
      if (selectedReturnSeats.length !== passengersCount) {
        throw new Error('Her yolcu için dönüş koltuğu seçmelisiniz.');
      }
    }

    // Son saniye koltuk çakışma kontrolü (başka kullanıcı aynı anda aldı mı?)
    const outboundKey = buildFlightSeatKey(selectedFlight);
    const alreadyOccupiedOutbound = await getOccupiedSeatsForFlight(selectedFlight);
    const requestedOutboundCodes = selectedSeats.map((s) => s.code);
    const conflictOutbound = requestedOutboundCodes.find((code) =>
      alreadyOccupiedOutbound.includes(code)
    );
    if (conflictOutbound) {
      throw new Error(
        `Üzgünüz, ${conflictOutbound} koltuğu az önce başka bir yolcu tarafından satın alındı. Lütfen farklı bir koltuk seçin.`
      );
    }

    const pnr = Math.random().toString(36).substring(2, 8).toUpperCase();
    const totalPrice = calculateTotalPrice();

    const newTicket = {
      pnr,
      userId: user.uid,
      userEmail: user.email || '',
      tripType,
      flight: selectedFlight,
      seats: selectedSeats,
      returnFlight: tripType === 'round-trip' ? selectedReturnFlight : null,
      returnSeats: tripType === 'round-trip' ? selectedReturnSeats : [],
      cabinClass,
      farePackage,
      passengersCount,
      passengerInfos,
      totalPrice,
      bookedAt: new Date().toLocaleDateString('tr-TR'),
      createdAt: Date.now(),
    };

    // 1. Bileti Firestore 'bookings' koleksiyonuna kaydet
    await setDoc(doc(db, 'bookings', pnr), newTicket);

    // 2. Gidiş koltuklarını 'occupiedSeats' koleksiyonunda kilitle
    if (outboundKey && requestedOutboundCodes.length > 0) {
      await setDoc(
        doc(db, 'occupiedSeats', outboundKey),
        {
          flightNumber: selectedFlight.flightNumber || '',
          date: selectedFlight.date || '',
          seats: arrayUnion(...requestedOutboundCodes),
        },
        { merge: true }
      );
    }

    // 3. Gidiş-dönüş ise dönüş koltuklarını da kilitle
    if (tripType === 'round-trip' && selectedReturnFlight) {
      const returnKey = buildFlightSeatKey(selectedReturnFlight);
      const requestedReturnCodes = selectedReturnSeats.map((s) => s.code);
      if (returnKey && requestedReturnCodes.length > 0) {
        await setDoc(
          doc(db, 'occupiedSeats', returnKey),
          {
            flightNumber: selectedReturnFlight.flightNumber || '',
            date: selectedReturnFlight.date || '',
            seats: arrayUnion(...requestedReturnCodes),
          },
          { merge: true }
        );
      }
    }

    return newTicket;
  };

  // Bilet iptali ve kilitli koltukları tekrar boşa çıkarma
  const cancelTicket = async (pnr) => {
    const targetTicket = tickets.find((t) => t.pnr === pnr);

    // Bileti Firestore'dan sil
    await deleteDoc(doc(db, 'bookings', pnr));

    // Kilitlenmiş gidiş koltuklarını serbest bırak
    if (targetTicket?.flight && targetTicket?.seats?.length > 0) {
      const outboundKey = buildFlightSeatKey(targetTicket.flight);
      const codesToFree = targetTicket.seats.map((s) => s.code);
      await setDoc(
        doc(db, 'occupiedSeats', outboundKey),
        { seats: arrayRemove(...codesToFree) },
        { merge: true }
      );
    }

    // Kilitlenmiş dönüş koltuklarını serbest bırak
    if (targetTicket?.returnFlight && targetTicket?.returnSeats?.length > 0) {
      const returnKey = buildFlightSeatKey(targetTicket.returnFlight);
      const returnCodesToFree = targetTicket.returnSeats.map((s) => s.code);
      await setDoc(
        doc(db, 'occupiedSeats', returnKey),
        { seats: arrayRemove(...returnCodesToFree) },
        { merge: true }
      );
    }
  };

  const resetBookingSelections = () => {
    setSelectedFlight(null);
    setSelectedSeats([]);
    setSelectedReturnFlight(null);
    setSelectedReturnSeats([]);
    setFarePackage(FARE_PACKAGES[0]);
  };

  return (
    <BookingContext.Provider
      value={{
        tripType,
        setTripType,
        returnDate,
        setReturnDate,
        selectedFlight,
        setSelectedFlight,
        selectedSeats,
        setSelectedSeats,
        selectedReturnFlight,
        setSelectedReturnFlight,
        selectedReturnSeats,
        setSelectedReturnSeats,
        passengersCount,
        setPassengersCount,
        cabinClass,
        setCabinClass,
        farePackage,
        setFarePackage,
        tickets,
        ticketsLoading,
        calculateTotalPrice,
        getOccupiedSeatsForFlight,
        completeBooking,
        cancelTicket,
        resetBookingSelections,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
};

export const useBooking = () => useContext(BookingContext);