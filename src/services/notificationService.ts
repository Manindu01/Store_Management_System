import {
  addDoc,
  collection,
  DocumentData,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  QueryDocumentSnapshot,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { SystemNotification } from '../types';

interface CreateNotificationInput {
  title: string;
  message: string;
  type?: SystemNotification['type'];
  recipientType?: SystemNotification['recipientType'];
  recipientValue?: string;
  orderId?: string;
}

const mapNotification = (docSnap: QueryDocumentSnapshot<DocumentData>): SystemNotification => {
  const data = docSnap.data();

  return {
    id: docSnap.id,
    title: data.title,
    message: data.message,
    type: data.type || 'info',
    recipientType: data.recipientType || 'all',
    recipientValue: data.recipientValue,
    orderId: data.orderId,
    createdAt: data.createdAt?.toDate?.() || new Date(),
  };
};

export const createNotification = async ({
  title,
  message,
  type = 'info',
  recipientType = 'all',
  recipientValue,
  orderId,
}: CreateNotificationInput) => {
  try {
    await addDoc(collection(db, 'notifications'), {
      title,
      message,
      type,
      recipientType,
      recipientValue: recipientValue || null,
      orderId: orderId || null,
      createdAt: serverTimestamp(),
    });
    return { success: true };
  } catch (error) {
    console.error('Error creating notification:', error);
    return { success: false };
  }
};

export const getRecentNotifications = async (
  userId: string,
  role: string,
  maxItems = 8
): Promise<SystemNotification[]> => {
  try {
    const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(40));
    const snapshot = await getDocs(q);

    const allItems = snapshot.docs.map(mapNotification);

    return allItems
      .filter((item) => {
        if (item.recipientType === 'all') return true;
        if (item.recipientType === 'role') return item.recipientValue === role;
        if (item.recipientType === 'user') return item.recipientValue === userId;
        return false;
      })
      .slice(0, maxItems);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return [];
  }
};

export const subscribeToNotifications = (
  userId: string,
  role: string,
  callback: (items: SystemNotification[]) => void,
  maxItems = 50
) => {
  const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(maxItems));

  return onSnapshot(
    q,
    (snapshot) => {
      const allItems = snapshot.docs.map(mapNotification);
      const filtered = allItems.filter((item) => {
        if (item.recipientType === 'all') return true;
        if (item.recipientType === 'role') return item.recipientValue === role;
        if (item.recipientType === 'user') return item.recipientValue === userId;
        return false;
      });

      callback(filtered);
    },
    (error) => {
      console.error('Error subscribing notifications:', error);
      callback([]);
    }
  );
};

export const getReadNotificationIds = async (userId: string): Promise<string[]> => {
  try {
    const userDoc = await getDoc(doc(db, 'users', userId));
    if (!userDoc.exists()) return [];

    const ids = userDoc.data().readNotificationIds;
    return Array.isArray(ids) ? ids : [];
  } catch (error) {
    console.error('Error fetching read notifications:', error);
    return [];
  }
};

export const markNotificationsAsRead = async (userId: string, notificationIds: string[]) => {
  try {
    const uniqueIds = Array.from(new Set(notificationIds));
    await setDoc(
      doc(db, 'users', userId),
      {
        readNotificationIds: uniqueIds,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return { success: true };
  } catch (error) {
    console.error('Error marking notifications as read:', error);
    return { success: false };
  }
};
