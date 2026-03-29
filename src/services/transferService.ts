import {
  addDoc,
  collection,
  DocumentData,
  doc,
  onSnapshot,
  orderBy,
  QueryDocumentSnapshot,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { StockTransfer, StockTransferStatus } from '../types';
import { createNotification } from './notificationService';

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

const mapTransfer = (docSnap: QueryDocumentSnapshot<DocumentData>): StockTransfer => {
  const data = docSnap.data();

  return {
    id: docSnap.id,
    productId: data.productId,
    productName: data.productName,
    quantity: data.quantity,
    fromRdc: data.fromRdc,
    toRdc: data.toRdc,
    status: data.status,
    requestedBy: data.requestedBy,
    requestedByName: data.requestedByName,
    reviewedBy: data.reviewedBy || undefined,
    reviewedByName: data.reviewedByName || undefined,
    notes: data.notes || undefined,
    requestedAt: parseFirestoreDate(data.requestedAt),
    updatedAt: parseFirestoreDate(data.updatedAt),
  };
};

export const requestStockTransfer = async (input: {
  productId: string;
  productName: string;
  quantity: number;
  fromRdc: string;
  toRdc: string;
  notes?: string;
  requestedBy: string;
  requestedByName: string;
}) => {
  try {
    const ref = await addDoc(collection(db, 'stockTransfers'), {
      productId: input.productId,
      productName: input.productName,
      quantity: input.quantity,
      fromRdc: input.fromRdc,
      toRdc: input.toRdc,
      status: 'requested',
      notes: input.notes || null,
      requestedBy: input.requestedBy,
      requestedByName: input.requestedByName,
      requestedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      title: 'Stock transfer requested',
      message: `${input.quantity}x ${input.productName} requested from ${input.fromRdc} to ${input.toRdc}.`,
      type: 'info',
      recipientType: 'role',
      recipientValue: 'admin',
    });

    return { success: true, transferId: ref.id };
  } catch (error) {
    console.error('Error requesting stock transfer:', error);
    return { success: false };
  }
};

export const updateTransferStatus = async (input: {
  transferId: string;
  status: StockTransferStatus;
  reviewedBy: string;
  reviewedByName: string;
}) => {
  try {
    const transferRef = doc(db, 'stockTransfers', input.transferId);
    await updateDoc(transferRef, {
      status: input.status,
      reviewedBy: input.reviewedBy,
      reviewedByName: input.reviewedByName,
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      title: 'Stock transfer updated',
      message: `Transfer #${input.transferId.slice(-8)} changed to ${input.status}.`,
      type: input.status === 'received' ? 'success' : 'info',
      recipientType: 'all',
    });

    return { success: true };
  } catch (error) {
    console.error('Error updating transfer status:', error);
    return { success: false };
  }
};

export const subscribeToTransfers = (callback: (items: StockTransfer[]) => void) => {
  const q = query(collection(db, 'stockTransfers'), orderBy('requestedAt', 'desc'));

  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map(mapTransfer));
  });
};
