import React, { createContext, useState, useEffect, useContext } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  deleteUser,
  sendPasswordResetEmail,
} from 'firebase/auth';
import {
  collection,
  query,
  where,
  getDocs,
  deleteDoc,
  doc,
  setDoc,
  arrayRemove,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { buildFlightSeatKey } from './BookingContext';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const login = (email, password) => {
    return signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const register = async (fullName, email, password) => {
    const credential = await createUserWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );
    if (fullName?.trim()) {
      await updateProfile(credential.user, { displayName: fullName.trim() });
      setUser({ ...credential.user, displayName: fullName.trim() });
    }
    return credential;
  };

  const logout = () => {
    return signOut(auth);
  };

  const resetPassword = (email) => {
    return sendPasswordResetEmail(auth, email.trim());
  };

  const deleteAccount = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Aktif kullanıcı oturumu bulunamadı.');

    const bookingsRef = collection(db, 'bookings');
    const q = query(bookingsRef, where('userId', '==', currentUser.uid));
    const snapshot = await getDocs(q);

    for (const docSnap of snapshot.docs) {
      const ticket = docSnap.data();

      if (ticket?.flight && ticket?.seats?.length > 0) {
        const outboundKey = buildFlightSeatKey(ticket.flight);
        const codesToFree = ticket.seats.map((s) => s.code);
        await setDoc(
          doc(db, 'occupiedSeats', outboundKey),
          { seats: arrayRemove(...codesToFree) },
          { merge: true }
        );
      }

      if (ticket?.returnFlight && ticket?.returnSeats?.length > 0) {
        const returnKey = buildFlightSeatKey(ticket.returnFlight);
        const returnCodesToFree = ticket.returnSeats.map((s) => s.code);
        await setDoc(
          doc(db, 'occupiedSeats', returnKey),
          { seats: arrayRemove(...returnCodesToFree) },
          { merge: true }
        );
      }

      await deleteDoc(doc(db, 'bookings', docSnap.id));
    }

    await deleteUser(currentUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        resetPassword,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);