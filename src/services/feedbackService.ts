import {
  collection,
  DocumentData,
  doc,
  onSnapshot,
  orderBy,
  QueryDocumentSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { OrderFeedback } from '../types';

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

const mapFeedback = (docSnap: QueryDocumentSnapshot<DocumentData>): OrderFeedback => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    orderId: data.orderId,
    userId: data.userId,
    userName: data.userName || 'Customer',
    rating: Number(data.rating || 0),
    comment: data.comment || undefined,
    createdAt: parseDate(data.createdAt),
    updatedAt: parseDate(data.updatedAt),
  };
};

export const submitOrderFeedback = async (input: {
  orderId: string;
  userId: string;
  userName: string;
  rating: number;
  comment?: string;
}) => {
  const normalizedRating = Math.max(1, Math.min(5, Math.round(input.rating)));
  const docId = `${input.orderId}_${input.userId}`;

  await setDoc(
    doc(db, 'orderFeedback', docId),
    {
      orderId: input.orderId,
      userId: input.userId,
      userName: input.userName,
      rating: normalizedRating,
      comment: input.comment?.trim() || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
};

export const subscribeToUserFeedback = (
  userId: string,
  callback: (items: OrderFeedback[]) => void
) => {
  const q = query(collection(db, 'orderFeedback'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => callback(snapshot.docs.map(mapFeedback)),
    (error) => {
      console.error('Error subscribing user feedback:', error);
      callback([]);
    }
  );
};

export const subscribeToAllFeedback = (callback: (items: OrderFeedback[]) => void) => {
  const q = query(collection(db, 'orderFeedback'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => callback(snapshot.docs.map(mapFeedback)),
    (error) => {
      console.error('Error subscribing all feedback:', error);
      callback([]);
    }
  );
};
