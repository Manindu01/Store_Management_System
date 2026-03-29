// Custom hook for authentication
import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import { useAuthStore } from '../store/authStore';
import { User } from '../types';

const normalizeRole = (role: unknown): User['role'] => {
  if (typeof role !== 'string') {
    return 'customer';
  }

  const normalized = role.toLowerCase();
  if (normalized === 'admin' || normalized === 'staff' || normalized === 'customer') {
    return normalized;
  }

  return 'customer';
};

export const useAuth = () => {
  const { user, loading, setUser, setLoading } = useAuthStore();

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setUser(null);
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      
      if (firebaseUser) {
        try {
          // Get additional user data from Firestore
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            const fallbackName = firebaseUser.displayName || (firebaseUser.email?.split('@')[0] ?? 'User');
            const user: User = {
              id: firebaseUser.uid,
              name: typeof userData.name === 'string' && userData.name.trim() ? userData.name : fallbackName,
              email: firebaseUser.email || userData.email || '',
              role: normalizeRole(userData.role),
              createdAt: userData.createdAt?.toDate() || new Date(),
            };
            setUser(user);
          } else {
            // Fallback for accounts that exist in Auth but don't yet have a Firestore profile.
            const fallbackUser: User = {
              id: firebaseUser.uid,
              name: firebaseUser.displayName || (firebaseUser.email?.split('@')[0] ?? 'User'),
              email: firebaseUser.email || '',
              role: 'customer',
              createdAt: new Date(),
            };

            setUser(fallbackUser);

            // Best-effort profile bootstrap; ignore failure and keep user logged in.
            try {
              await setDoc(doc(db, 'users', firebaseUser.uid), {
                name: fallbackUser.name,
                email: fallbackUser.email,
                role: fallbackUser.role,
                createdAt: serverTimestamp(),
              }, { merge: true });
            } catch (profileError) {
              console.warn('Could not bootstrap user profile document:', profileError);
            }
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
          // Keep Auth user signed in with fallback data when Firestore read fails.
          const fallbackUser: User = {
            id: firebaseUser.uid,
            name: firebaseUser.displayName || (firebaseUser.email?.split('@')[0] ?? 'User'),
            email: firebaseUser.email || '',
            role: 'customer',
            createdAt: new Date(),
          };
          setUser(fallbackUser);
        }
      } else {
        setUser(null);
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, [setUser, setLoading]);

  return { user, loading };
};