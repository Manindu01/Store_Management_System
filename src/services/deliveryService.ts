import {
  collection,
  doc,
  updateDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Order, DeliveryDetails } from '../types';

export interface DeliveryStatus {
  status: 'not-assigned' | 'assigned' | 'picked-up' | 'in-transit' | 'delivered';
  driver?: string;
  vehicleNumber?: string;
  currentLocation?: string;
  eta?: Date;
  lastUpdate: Date;
}

/**
 * Assign delivery to an order (admin/staff only)
 */
export const assignDelivery = async (
  orderId: string,
  driverName: string,
  vehicleNumber: string,
  routeNotes?: string
) => {
  try {
    const delivery: DeliveryDetails = {
      driverName,
      vehicleNumber,
      routeNotes: routeNotes || undefined,
      eta: new Date(Date.now() + 48 * 60 * 60 * 1000), // 48 hours from now
      assignedAt: new Date(),
    };

    await updateDoc(doc(db, 'orders', orderId), {
      delivery,
      updatedAt: serverTimestamp(),
    });

    return { success: true };
  } catch (error) {
    console.error('Error assigning delivery:', error);
    return { success: false };
  }
};

/**
 * Update delivery status and location
 */
export const updateDeliveryStatus = async (
  orderId: string,
  status: 'picked-up' | 'in-transit' | 'delivered',
  currentLocation?: string
) => {
  try {
    const orderRef = doc(db, 'orders', orderId);
    const orderDoc = await (await import('firebase/firestore')).getDoc(orderRef);

    if (!orderDoc.exists()) {
      return { success: false, error: 'Order not found' };
    }

    const currentDelivery = orderDoc.data().delivery || {};

    await updateDoc(orderRef, {
      delivery: {
        ...currentDelivery,
        currentLocation: currentLocation || currentDelivery.currentLocation,
      },
      status,
      updatedAt: serverTimestamp(),
    });

    return { success: true };
  } catch (error) {
    console.error('Error updating delivery status:', error);
    return { success: false };
  }
};

/**
 * Get real-time delivery tracking for an order
 */
export const subscribeToOrderDelivery = (orderId: string, callback: (delivery: Order | null) => void) => {
  try {
    const orderRef = doc(db, 'orders', orderId);

    return onSnapshot(orderRef, (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.data() as Order);
      } else {
        callback(null);
      }
    });
  } catch (error) {
    console.error('Error subscribing to delivery:', error);
    return () => {};
  }
};

/**
 * Get delivery status for display
 */
export const getDeliveryStatusLabel = (status: string): string => {
  const labels: Record<string, string> = {
    'not-assigned': '⏳ Not Assigned',
    'assigned': '📦 Assigned to Driver',
    'picked-up': '🚚 Picked Up',
    'in-transit': '🚗 In Transit',
    'delivered': '✅ Delivered',
  };

  return labels[status] || status;
};

/**
 * Simulate location update (for demo purposes)
 */
export const simulateDeliveryUpdate = async (orderId: string) => {
  const locations = [
    'Central RDC',
    'North District Highway',
    'Suburban Area',
    'Customer Location',
  ];

  const statuses: Array<'picked-up' | 'in-transit' | 'delivered'> = ['picked-up', 'in-transit', 'delivered'];

  try {
    for (let i = 0; i < statuses.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 2000)); // 2 second delay

      await updateDeliveryStatus(orderId, statuses[i], locations[i + 1]);
    }

    return { success: true };
  } catch (error) {
    console.error('Error simulating delivery:', error);
    return { success: false };
  }
};

/**
 * Get all deliveries for a RDC (for staff tracking)
 */
export const subscribeToRdcDeliveries = (
  rdcName: string,
  callback: (deliveries: Array<Order & { assignedRdc: string }>) => void
) => {
  try {
    const q = query(
      collection(db, 'orders'),
      where('delivery.assignedAt', '!=', null),
      orderBy('delivery.assignedAt', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
      const deliveries = snapshot.docs
        .map((doc) => doc.data() as Order)
        .filter(
          (order) =>
            order.delivery && order.delivery.driverName && order.status !== 'delivered'
        )
        .map((order) => ({ ...order, assignedRdc: rdcName }));

      callback(deliveries);
    });
  } catch (error) {
    console.error('Error subscribing to RDC deliveries:', error);
    return () => {};
  }
};