import axios from 'axios';

const API_KEY = process.env.EXPO_PUBLIC_AVIATION_API_KEY;
const BASE_URL = 'http://api.aviationstack.com/v1';

// Uçuş numarasına göre tutarlı ve gerçekçi TL fiyat üretici
const calculateTicketPrice = (flightNumber = 'TK101', depIata = 'IST', arrIata = 'ESB') => {
  const hash = flightNumber
    .split('')
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const isInternational = !['IST', 'SAW', 'ESB', 'ADB', 'AYT', 'TZX', 'ADA'].includes(arrIata);
  const basePrice = isInternational ? 4500 : 1250;
  return basePrice + (hash % 15) * 140;
};

// Canlı Uçuş Arama Fonksiyonu
export const searchFlights = async ({ origin, destination, departureDate }) => {
  try {
    const response = await axios.get(`${BASE_URL}/flights`, {
      params: {
        access_key: API_KEY,
        dep_iata: origin.trim().toUpperCase(),
        arr_iata: destination.trim().toUpperCase(),
        limit: 15,
      },
      timeout: 8000,
    });

    const rawFlights = response.data?.data || [];

    if (rawFlights.length === 0) {
      return getFallbackFlights(origin, destination, departureDate);
    }

    // API verisini uygulamamızın standart formatına dönüştür
    return rawFlights.map((item, index) => {
      const flightCode = item.flight?.iata || `FL${100 + index}`;
      const depTime = item.departure?.scheduled
        ? item.departure.scheduled.slice(11, 16)
        : '09:30';
      const arrTime = item.arrival?.scheduled
        ? item.arrival.scheduled.slice(11, 16)
        : '11:00';

      return {
        id: `${flightCode}-${index}`,
        flightNumber: flightCode,
        airline: item.airline?.name || 'Turkish Airlines',
        airlineCode: item.airline?.iata || 'TK',
        origin: item.departure?.iata || origin.toUpperCase(),
        originAirport: item.departure?.airport || `${origin.toUpperCase()} Havalimanı`,
        destination: item.arrival?.iata || destination.toUpperCase(),
        destinationAirport: item.arrival?.airport || `${destination.toUpperCase()} Havalimanı`,
        departureTime: depTime,
        arrivalTime: arrTime,
        date: departureDate,
        status: item.flight_status || 'scheduled',
        price: calculateTicketPrice(flightCode, origin, destination),
      };
    });
  } catch (error) {
    console.warn('API limit veya bağlantı uyarısı, yedek verilere geçiliyor:', error.message);
    return getFallbackFlights(origin, destination, departureDate);
  }
};

// Sunum ve çevrimdışı durumlar için gerçekçi yedek uçuş verisi
const getFallbackFlights = (origin, destination, date) => {
  const org = origin.trim().toUpperCase() || 'IST';
  const dst = destination.trim().toUpperCase() || 'ESB';

  return [
    {
      id: 'TK2124-1',
      flightNumber: 'TK2124',
      airline: 'Turkish Airlines',
      airlineCode: 'TK',
      origin: org,
      originAirport: `${org} Havalimanı`,
      destination: dst,
      destinationAirport: `${dst} Havalimanı`,
      departureTime: '08:15',
      arrivalTime: '09:30',
      date,
      status: 'scheduled',
      price: 1690,
    },
    {
      id: 'PC2662-2',
      flightNumber: 'PC2662',
      airline: 'Pegasus Airlines',
      airlineCode: 'PC',
      origin: org,
      originAirport: `${org} Havalimanı`,
      destination: dst,
      destinationAirport: `${dst} Havalimanı`,
      departureTime: '13:40',
      arrivalTime: '14:55',
      date,
      status: 'scheduled',
      price: 1340,
    },
    {
      id: 'VF3018-3',
      flightNumber: 'VF3018',
      airline: 'AJet',
      airlineCode: 'VF',
      origin: org,
      originAirport: `${org} Havalimanı`,
      destination: dst,
      destinationAirport: `${dst} Havalimanı`,
      departureTime: '19:20',
      arrivalTime: '20:35',
      date,
      status: 'scheduled',
      price: 1480,
    },
  ];
};