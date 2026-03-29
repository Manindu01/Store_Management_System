import {
  addDoc,
  collection,
  DocumentData,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  QueryDocumentSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { PromoCode } from '../types';

const parseDate = (value: unknown): Date => {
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

const mapPromo = (docSnap: QueryDocumentSnapshot<DocumentData>): PromoCode => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    code: String(data.code || '').toUpperCase(),
    type: data.type === 'fixed' ? 'fixed' : 'percentage',
    value: Number(data.value || 0),
    active: Boolean(data.active),
    description: data.description || undefined,
    createdAt: parseDate(data.createdAt),
    updatedAt: parseDate(data.updatedAt),
  };
};

export const subscribeToPromoCodes = (callback: (items: PromoCode[]) => void) => {
  const q = query(collection(db, 'promoCodes'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => callback(snapshot.docs.map(mapPromo)),
    (error) => {
      console.error('Error subscribing promo codes:', error);
      callback([]);
    }
  );
};

export const createPromoCode = async (input: {
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  description?: string;
}) => {
  const code = input.code.trim().toUpperCase();
  if (!code) {
    return { success: false, error: 'Promo code is required.' };
  }

  const existsQuery = query(collection(db, 'promoCodes'), where('code', '==', code));
  const existsSnapshot = await getDocs(existsQuery);
  if (!existsSnapshot.empty) {
    return { success: false, error: 'Promo code already exists.' };
  }

  await addDoc(collection(db, 'promoCodes'), {
    code,
    type: input.type,
    value: input.value,
    active: true,
    description: input.description || null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return { success: true };
};

export const togglePromoCode = async (id: string, active: boolean) => {
  await updateDoc(doc(db, 'promoCodes', id), {
    active,
    updatedAt: serverTimestamp(),
  });
};

export const updatePromoCode = async (
  id: string,
  payload: Partial<Pick<PromoCode, 'type' | 'value' | 'description' | 'active'>>
) => {
  await updateDoc(doc(db, 'promoCodes', id), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
};

const fallbackPromos: Array<Omit<PromoCode, 'id' | 'createdAt' | 'updatedAt'>> = [
  { code: 'SAVE10', type: 'percentage', value: 10, active: true, description: '10% off' },
  { code: 'SAVE20', type: 'percentage', value: 20, active: true, description: '20% off' },
  { code: 'FREESHIP', type: 'fixed', value: 5, active: true, description: 'Flat $5 off' },
];

export const getActivePromoByCode = async (codeInput: string) => {
  const code = codeInput.trim().toUpperCase();
  if (!code) return null;

  const q = query(
    collection(db, 'promoCodes'),
    where('code', '==', code),
    where('active', '==', true)
  );
  const snapshot = await getDocs(q);

  if (!snapshot.empty) {
    return mapPromo(snapshot.docs[0]);
  }

  const fallback = fallbackPromos.find((item) => item.code === code && item.active);
  if (!fallback) return null;

  return {
    id: `fallback-${fallback.code}`,
    ...fallback,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as PromoCode;
};

export const seedDefaultPromoCodes = async () => {
  const snapshot = await getDocs(collection(db, 'promoCodes'));
  if (!snapshot.empty) return;

  for (const item of fallbackPromos) {
    await addDoc(collection(db, 'promoCodes'), {
      ...item,
      description: item.description || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
};
