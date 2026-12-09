import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from './AuthContext';

const BookingContext = createContext();

export const FARE_PACKAGES = {
  EcoFly: {
    id: 'EcoFly',
    name: 'EcoFly',
    multiplier: 1,
    baggage: '15 kg Bagaj + 8 kg Kabin',
    changeRule: 'Değişiklik Ücretli',
  },
  ExtraFly: {
    id: 'ExtraFly',
    name: 'ExtraFly',
    multiplier: 1.25,
    baggage: '20 kg Bagaj + Koltuk Seçimi',
    changeRule: '1 Ücretsiz Değişiklik',
  },
  PrimeFly: {
    id: 'PrimeFly',
    name: 'PrimeFly',
    multiplier: 1.55,
    baggage: '30 kg Bagaj + İkram + İade Hakkı',
    changeRule: 'Esnek İade & Değişiklik',
  },
};

const PROMO_CODES = {
  YILBASI15: { code: 'YILBASI15', rate: 0.15, label: 'Yılbaşı Özel %15 İndirim' },
  ERKEN10: { code: 'ERKEN10', rate: 0.10, label: 'Erken Rezervasyon %10 İndirim' },
};

const CURRENCIES = {
  TRY: { code: 'TRY', symbol: '₺', rate: 1 },
  USD: { code: 'USD', symbol: '$', rate: 0.029 },
  EUR: { code: 'EUR', symbol: '€', rate: 0.027 },
};

export const buildFlightSeatKey = (flight) => {
  if (!flight) return 'UNKNOWN_FLIGHT';
  const flightCode = (flight.flightNumber || flight.id || 'FLIGHT').replace(/[^a-zA-Z0-9]/g, '');
  const flightDate = (flight.date || 'NODATE').replace(/[^0-9-]/g, '');
  return `${flightCode}_${flightDate}`;
};

export const BookingProvider = ({ children }) => {
  const { user } = useAuth();

  const [tripType, setTripType] = useState('one-way');
  const [returnDate, setReturnDate] = useState('2026-12-15');
  const [passengersCount, setPassengersCount] = useState(1);
  const [cabinClass, setCabinClass] = useState('Economy');

  const [selectedFlight, setSelectedFlight] = useState(null);
  const [selectedReturnFlight, setSelectedReturnFlight] = useState(null);
  const [farePackage, setFarePackage] = useState('EcoFly');
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [selectedReturnSeats, setSelectedReturnSeats] = useState([]);
  const [tickets, setTickets] = useState([]);

  // Kampanya, Dil ve Para Birimi State'leri
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [language, setLanguage] = useState('TR'); // 'TR' | 'EN'
  const [currency, setCurrency] = useState('TRY'); // 'TRY' | 'USD' | 'EUR'

  useEffect(() => {
    if (!user?.uid) {
      setTickets([]);
      return;
    }

    const bookingsRef = collection(db, 'bookings');
    const q = query(bookingsRef, where('userId', '==', user.uid));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetchedTickets = snapshot.docs
          .map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data(),
          }))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setTickets(fetchedTickets);
      },
      (error) => {
        console.error('Biletler dinlenirken hata:', error);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const applyPromoCode = (rawCode) => {
    const cleaned = (rawCode || '').trim().toUpperCase();
    if (!cleaned) {
      return { success: false, message: 'Lütfen bir kupon kodu girin.' };
    }
    const found = PROMO_CODES[cleaned];
    if (!found) {
      return {
        success: false,
        message: 'Geçersiz kupon kodu. Aktif kod: YILBASI15',
      };
    }
    setAppliedPromo(found);
    return {
      success: true,
      message: `${found.code} uygulandı! Toplam tutarda %${Math.round(found.rate * 100)} indirim sağlandı.`,
    };
  };

  const removePromoCode = () => {
    setAppliedPromo(null);
  };

  const formatPrice = (amountInTry) => {
    const curr = CURRENCIES[currency] || CURRENCIES.TRY;
    const converted = Math.round(amountInTry * curr.rate);
    return `${converted.toLocaleString('tr-TR')} ${curr.symbol}`;
  };

  const resetBookingSelections = () => {
    setSelectedFlight(null);
    setSelectedReturnFlight(null);
    setSelectedSeats([]);
    setSelectedReturnSeats([]);
    setFarePackage('EcoFly');
  };

  const getOccupiedSeatsForFlight = async (flight) => {
    if (!flight) return [];
    const key = buildFlightSeatKey(flight);
    const snap = await getDoc(doc(db, 'occupiedSeats', key));
    if (snap.exists()) {
      return snap.data().seats || [];
    }
    return [];
  };

  const calculatePriceBreakdown = () => {
    if (!selectedFlight) {
      return { subtotal: 0, discount: 0, total: 0 };
    }
    const pkgMultiplier = FARE_PACKAGES[farePackage]?.multiplier || 1;
    const classMultiplier = cabinClass === 'Business' ? 1.8 : 1;

    const outboundBase = selectedFlight.price * pkgMultiplier * classMultiplier;
    const outboundSeatExtra = selectedSeats.reduce((sum, s) => sum + (s.extraPrice || 0), 0);
    let subtotal = outboundBase * passengersCount + outboundSeatExtra;

    if (tripType === 'round-trip' && selectedReturnFlight) {
      const returnBase = selectedReturnFlight.price * pkgMultiplier * classMultiplier;
      const returnSeatExtra = selectedReturnSeats.reduce((sum, s) => sum + (s.extraPrice || 0), 0);
      subtotal += returnBase * passengersCount + returnSeatExtra;
    }

    subtotal = Math.round(subtotal);
    const discount = appliedPromo ? Math.round(subtotal * appliedPromo.rate) : 0;
    const total = Math.max(0, subtotal - discount);

    return { subtotal, discount, total };
  };

  const calculateTotalPrice = () => calculatePriceBreakdown().total;

  const generatePNR = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let pnr = '';
    for (let i = 0; i < 6; i++) {
      pnr += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pnr;
  };

  const completeBooking = async (passengerInfos) => {
    if (!user?.uid) {
      throw new Error('Bilet alabilmek için giriş yapmalısınız.');
    }

    // 1. Gidiş Uçuşu Son Saniye Koltuk Çakışma Kontrolü
    const alreadyOccupiedOutbound = await getOccupiedSeatsForFlight(selectedFlight);
    const requestedOutboundCodes = selectedSeats.map((s) => s.code);
    const conflictOutbound = requestedOutboundCodes.find((code) =>
      alreadyOccupiedOutbound.includes(code)
    );
    if (conflictOutbound) {
      throw new Error(
        `Üzgünüz, gidiş uçuşundaki ${conflictOutbound} koltuğu az önce başka bir yolcu tarafından satın alındı. Lütfen koltuk seçimine dönüp başka bir koltuk seçin.`
      );
    }

    // 2. Dönüş Uçuşu Son Saniye Koltuk Çakışma Kontrolü (Gidiş-Dönüş ise)
    let requestedReturnCodes = [];
    if (tripType === 'round-trip' && selectedReturnFlight) {
      const alreadyOccupiedReturn = await getOccupiedSeatsForFlight(selectedReturnFlight);
      requestedReturnCodes = selectedReturnSeats.map((s) => s.code);
      const conflictReturn = requestedReturnCodes.find((code) =>
        alreadyOccupiedReturn.includes(code)
      );
      if (conflictReturn) {
        throw new Error(
          `Üzgünüz, dönüş uçuşundaki ${conflictReturn} koltuğu az önce başka bir yolcu tarafından satın alındı. Lütfen dönüş koltuğunuzu değiştirin.`
        );
      }
    }

    const pnr = generatePNR();
    const breakdown = calculatePriceBreakdown();

    const newTicket = {
      pnr,
      userId: user.uid,
      userEmail: user.email || '',
      tripType,
      flight: selectedFlight,
      returnFlight: tripType === 'round-trip' ? selectedReturnFlight : null,
      farePackage: FARE_PACKAGES[farePackage],
      cabinClass,
      seats: selectedSeats,
      returnSeats: tripType === 'round-trip' ? selectedReturnSeats : [],
      passengersCount,
      passengerInfos,
      promoCode: appliedPromo?.code || null,
      discountAmount: breakdown.discount,
      totalPrice: breakdown.total,
      currency,
      createdAt: Date.now(),
      status: 'Onaylandı',
    };

    // 3. Bileti Firestore 'bookings' koleksiyonuna yaz
    await setDoc(doc(db, 'bookings', pnr), newTicket);

    // 4. Gidiş koltuklarını kilitle
    const outboundKey = buildFlightSeatKey(selectedFlight);
    if (requestedOutboundCodes.length > 0) {
      await setDoc(
        doc(db, 'occupiedSeats', outboundKey),
        {
          flightNumber: selectedFlight.flightNumber,
          date: selectedFlight.date,
          seats: arrayUnion(...requestedOutboundCodes),
        },
        { merge: true }
      );
    }

    // 5. Dönüş koltuklarını kilitle
    if (tripType === 'round-trip' && selectedReturnFlight && requestedReturnCodes.length > 0) {
      const returnKey = buildFlightSeatKey(selectedReturnFlight);
      await setDoc(
        doc(db, 'occupiedSeats', returnKey),
        {
          flightNumber: selectedReturnFlight.flightNumber,
          date: selectedReturnFlight.date,
          seats: arrayUnion(...requestedReturnCodes),
        },
        { merge: true }
      );
    }

    return newTicket;
  };

  const cancelTicket = async (pnr) => {
    const targetTicket = tickets.find((t) => t.pnr === pnr);

    await deleteDoc(doc(db, 'bookings', pnr));

    if (targetTicket?.flight && targetTicket?.seats?.length > 0) {
      const outboundKey = buildFlightSeatKey(targetTicket.flight);
      const codesToFree = targetTicket.seats.map((s) => s.code);
      await setDoc(
        doc(db, 'occupiedSeats', outboundKey),
        { seats: arrayRemove(...codesToFree) },
        { merge: true }
      );
    }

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

  return (
    <BookingContext.Provider
      value={{
        tripType,
        setTripType,
        returnDate,
        setReturnDate,
        passengersCount,
        setPassengersCount,
        cabinClass,
        setCabinClass,
        selectedFlight,
        setSelectedFlight,
        selectedReturnFlight,
        setSelectedReturnFlight,
        farePackage,
        setFarePackage,
        selectedSeats,
        setSelectedSeats,
        selectedReturnSeats,
        setSelectedReturnSeats,
        tickets,
        appliedPromo,
        applyPromoCode,
        removePromoCode,
        language,
        setLanguage,
        currency,
        setCurrency,
        formatPrice,
        resetBookingSelections,
        calculatePriceBreakdown,
        calculateTotalPrice,
        completeBooking,
        cancelTicket,
        getOccupiedSeatsForFlight,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
};

export const useBooking = () => useContext(BookingContext);