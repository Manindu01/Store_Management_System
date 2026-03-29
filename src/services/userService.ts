import {
  collection,
  DocumentData,
  doc,
  getDocs,
  onSnapshot,
  QueryDocumentSnapshot,
  setDoc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { CustomerAddress, UserProfile } from '../types';

const parseFirestoreDate = (value: unknown): Date => {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate?: unknown }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate();
  }

  const parsed =
    value instanceof Date || typeof value === 'string' || typeof value === 'number'
      ? new Date(value)
      : new Date(NaN);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

const mapUserProfile = (docSnap: QueryDocumentSnapshot<DocumentData>): UserProfile => {
  const data = docSnap.data();

  return {
    id: docSnap.id,
    name: data.name || 'User',
    email: data.email || '',
    role: data.role || 'customer',
    phone: data.phone || undefined,
    addresses: Array.isArray(data.addresses) ? data.addresses : [],
    createdAt: parseFirestoreDate(data.createdAt),
  };
};

export const subscribeToUsers = (callback: (users: UserProfile[]) => void) => {
  const usersRef = collection(db, 'users');

  return onSnapshot(usersRef, (snapshot) => {
    const users = snapshot.docs.map(mapUserProfile);
    callback(users);
  });
};

export const getAllUsers = async (): Promise<UserProfile[]> => {
  const snapshot = await getDocs(collection(db, 'users'));
  return snapshot.docs.map(mapUserProfile);
};

export const updateUserRole = async (
  userId: string,
  role: 'admin' | 'staff' | 'customer'
) => {
  await updateDoc(doc(db, 'users', userId), {
    role,
    updatedAt: serverTimestamp(),
  });
};

export const updateUserProfile = async (
  userId: string,
  payload: {
    name?: string;
    phone?: string;
  }
) => {
  await setDoc(
    doc(db, 'users', userId),
    {
      ...payload,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
};

export const addUserAddress = async (userId: string, address: Omit<CustomerAddress, 'id'>) => {
  const snapshot = await getDocs(collection(db, 'users'));
  const userDoc = snapshot.docs.find((item) => item.id === userId);
  if (!userDoc) return;

  const data = userDoc.data();
  const current = Array.isArray(data.addresses) ? data.addresses : [];

  const nextAddress: CustomerAddress = {
    id: `addr-${Date.now()}`,
    ...address,
  };

  const updated = address.isDefault
    ? [
        ...current.map((item: CustomerAddress) => ({ ...item, isDefault: false })),
        nextAddress,
      ]
    : [...current, nextAddress];

  await updateDoc(doc(db, 'users', userId), {
    addresses: updated,
    updatedAt: serverTimestamp(),
  });
};

export const removeUserAddress = async (userId: string, addressId: string) => {
  const snapshot = await getDocs(collection(db, 'users'));
  const userDoc = snapshot.docs.find((item) => item.id === userId);
  if (!userDoc) return;

  const data = userDoc.data();
  const current = Array.isArray(data.addresses) ? data.addresses : [];

  await updateDoc(doc(db, 'users', userId), {
    addresses: current.filter((item: CustomerAddress) => item.id !== addressId),
    updatedAt: serverTimestamp(),
  });
};
