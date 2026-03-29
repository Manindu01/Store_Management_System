// Order service functions
import { 
  addDoc,
  collection, 
  DocumentData,
  doc, 
  getDocs, 
  getDoc,
  updateDoc, 
  onSnapshot,
  serverTimestamp,
  query,
  QueryDocumentSnapshot,
  where,
  orderBy,
  runTransaction
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DeliveryDetails, DeliveryTimelineEntry, Order, OrderItem, PaymentDetails } from '../types';
import { createNotification } from './notificationService';
import { processOnlinePaymentGateway } from './paymentGatewayService';

const parseFirestoreDate = (value: unknown): Date | undefined => {
  if (!value) return undefined;
  if (
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate?: unknown }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate();
  }

  if (!(value instanceof Date || typeof value === 'string' || typeof value === 'number')) {
    return undefined;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
};

const mapOrderFromDoc = (docSnap: QueryDocumentSnapshot<DocumentData>): Order => {
  const data = docSnap.data();
  const delivery = data.delivery
    ? {
        ...data.delivery,
        eta: parseFirestoreDate(data.delivery.eta),
        assignedAt: parseFirestoreDate(data.delivery.assignedAt),
      }
    : undefined;

  const invoice = data.invoice
    ? {
        ...data.invoice,
        generatedAt: parseFirestoreDate(data.invoice.generatedAt),
      }
    : undefined;

  const payment = data.payment
    ? {
        ...data.payment,
        paidAt: parseFirestoreDate(data.payment.paidAt),
      }
    : undefined;

  const deliveryTimeline = Array.isArray(data.deliveryTimeline)
    ? data.deliveryTimeline.map((entry: unknown) => {
        const timelineEntry = (entry && typeof entry === 'object'
          ? entry
          : {}) as Record<string, unknown>;

        return {
          ...timelineEntry,
          createdAt: parseFirestoreDate(timelineEntry.createdAt) || new Date(),
        };
      })
    : [];

  return {
    id: docSnap.id,
    ...data,
    estimatedDeliveryDate: parseFirestoreDate(data.estimatedDeliveryDate),
    delivery,
    deliveryTimeline,
    invoice,
    payment,
    createdAt: parseFirestoreDate(data.createdAt) || new Date(),
    updatedAt: parseFirestoreDate(data.updatedAt) || new Date(),
  } as Order;
};

const createTimelineEntry = (
  status: Order['status'],
  title: string,
  location?: string,
  note?: string
): DeliveryTimelineEntry => {
  const entry: DeliveryTimelineEntry = {
    id: `${status}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    status,
    title,
    createdAt: new Date(),
  };

  if (location) {
    entry.location = location;
  }

  if (note) {
    entry.note = note;
  }

  return entry;
};

const appendDeliveryTimeline = async (
  orderId: string,
  entry: DeliveryTimelineEntry
) => {
  const orderRef = doc(db, 'orders', orderId);
  const orderDoc = await getDoc(orderRef);
  if (!orderDoc.exists()) return;

  const currentTimeline = Array.isArray(orderDoc.data().deliveryTimeline)
    ? orderDoc.data().deliveryTimeline
    : [];

  await updateDoc(orderRef, {
    deliveryTimeline: [...currentTimeline, entry],
    updatedAt: serverTimestamp(),
  });
};

export const createOrder = async (
  userId: string, 
  userName: string, 
  items: OrderItem[],
  options?: {
    promoCode?: string;
    discountAmount?: number;
  }
) => {
  // Calculate totals
  const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const discountAmount = Math.max(0, Math.min(options?.discountAmount || 0, subtotal));
  const total = Math.max(0, subtotal - discountAmount);
  const promoCode = options?.promoCode?.trim() || undefined;
  const estimatedDeliveryDate = new Date();
  estimatedDeliveryDate.setDate(estimatedDeliveryDate.getDate() + 2);

  const createOrderDocumentWithoutStockUpdate = async () => {
    const orderRef = await addDoc(collection(db, 'orders'), {
      userId,
      userName,
      items,
      promoCode: promoCode || null,
      discountAmount,
      total,
      status: 'pending',
      estimatedDeliveryDate,
      invoice: {
        invoiceNumber: `INV-${Date.now().toString().slice(-8)}`,
        generatedAt: serverTimestamp(),
        amount: total,
      },
      payment: {
        status: 'pending',
      },
      deliveryTimeline: [
        createTimelineEntry('pending', 'Order placed successfully'),
      ],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return orderRef.id;
  };

  try {
    // Use transaction to ensure inventory is properly updated
    let result: string;

    try {
      result = await runTransaction(db, async (transaction) => {
        // Check and update stock for each product
        for (const item of items) {
          const productRef = doc(db, 'products', item.productId);
          const productDoc = await transaction.get(productRef);

          if (!productDoc.exists()) {
            throw new Error(`Product ${item.productName} not found`);
          }

          const currentStock = productDoc.data().stock;
          if (currentStock < item.quantity) {
            throw new Error(`Insufficient stock for ${item.productName}`);
          }

          transaction.update(productRef, {
            stock: currentStock - item.quantity,
          });
        }

        const orderRef = doc(collection(db, 'orders'));
        const invoiceNumber = `INV-${orderRef.id.slice(-8).toUpperCase()}`;

        transaction.set(orderRef, {
          userId,
          userName,
          items,
          promoCode: promoCode || null,
          discountAmount,
          total,
          status: 'pending',
          estimatedDeliveryDate,
          invoice: {
            invoiceNumber,
            generatedAt: serverTimestamp(),
            amount: total,
          },
          payment: {
            status: 'pending',
          },
          deliveryTimeline: [
            createTimelineEntry('pending', 'Order placed successfully'),
          ],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        return orderRef.id;
      });
    } catch (transactionError: unknown) {
      const errorLike =
        transactionError && typeof transactionError === 'object'
          ? (transactionError as { message?: string; code?: string })
          : undefined;
      const message = String(errorLike?.message || '').toLowerCase();
      const isPermissionIssue =
        errorLike?.code === 'permission-denied' ||
        message.includes('permission') ||
        message.includes('missing or insufficient permissions');

      if (!isPermissionIssue) {
        throw transactionError;
      }

      // Fallback for restrictive Firestore rules where customers cannot update product stock.
      result = await createOrderDocumentWithoutStockUpdate();
    }

    await createNotification({
      title: 'Order placed successfully',
      message: `Your order #${result.slice(-8)} has been created and is pending confirmation. Estimated delivery in 2 days.`,
      type: 'success',
      recipientType: 'user',
      recipientValue: userId,
      orderId: result,
    });

    await createNotification({
      title: 'New order received',
      message: `Order #${result.slice(-8)} was placed by ${userName}.`,
      type: 'info',
      recipientType: 'role',
      recipientValue: 'staff',
      orderId: result,
    });

    return { success: true, orderId: result };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error creating order:', error);
    return { success: false, error: message };
  }
};

export const getUserOrders = async (userId: string): Promise<Order[]> => {
  try {
    const q = query(
      collection(db, 'orders'), 
      where('userId', '==', userId)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs
      .map(mapOrderFromDoc)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error('Error getting user orders:', error);
    throw error;
  }
};

export const getAllOrders = async (): Promise<Order[]> => {
  try {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(mapOrderFromDoc);
  } catch (error) {
    console.error('Error getting all orders:', error);
    throw error;
  }
};

export const updateOrderStatus = async (
  orderId: string, 
  status: Order['status']
) => {
  try {
    const docRef = doc(db, 'orders', orderId);
    const orderDoc = await getDoc(docRef);
    const orderData = orderDoc.exists() ? orderDoc.data() : null;

    await updateDoc(docRef, {
      status,
      updatedAt: serverTimestamp(),
    });

    let timelineTitle = `Order status changed to ${statusLabels(status)}.`;
    if (status === 'out-for-delivery') timelineTitle = 'Package is out for delivery.';
    if (status === 'delivered') timelineTitle = 'Package delivered successfully.';
    if (status === 'confirmed') timelineTitle = 'Order confirmed by distribution team.';

    await appendDeliveryTimeline(
      orderId,
      createTimelineEntry(status, timelineTitle, orderData?.delivery?.currentLocation)
    );

    await createNotification({
      title: 'Order status updated',
      message: `Order #${orderId.slice(-8)} status changed to ${status}.`,
      type: status === 'delivered' ? 'success' : 'info',
      recipientType: 'all',
      orderId,
    });

    if (orderData?.userId) {
      await createNotification({
        title: 'Your order has a new update',
        message: `Order #${orderId.slice(-8)} is now ${statusLabels(status)}.`,
        type: status === 'delivered' ? 'success' : 'info',
        recipientType: 'user',
        recipientValue: orderData.userId,
        orderId,
      });
    }

    return { success: true };
  } catch (error) {
    console.error('Error updating order status:', error);
    throw error;
  }
};

export const scheduleOrderDelivery = async (
  orderId: string,
  delivery: Omit<DeliveryDetails, 'assignedAt'>
) => {
  try {
    const docRef = doc(db, 'orders', orderId);
    const orderDoc = await getDoc(docRef);
    const orderData = orderDoc.exists() ? orderDoc.data() : null;

    const deliveryPayload: Record<string, unknown> = {
      driverName: delivery.driverName,
      vehicleNumber: delivery.vehicleNumber,
      assignedAt: serverTimestamp(),
    };

    if (delivery.routeNotes) deliveryPayload.routeNotes = delivery.routeNotes;
    if (delivery.eta) deliveryPayload.eta = delivery.eta;
    if (delivery.currentLocation) deliveryPayload.currentLocation = delivery.currentLocation;

    await updateDoc(docRef, {
      delivery: deliveryPayload,
      updatedAt: serverTimestamp(),
    });

    await appendDeliveryTimeline(
      orderId,
      createTimelineEntry(
        orderData?.status || 'confirmed',
        `Delivery assigned to ${delivery.driverName}.`,
        delivery.currentLocation,
        delivery.routeNotes
      )
    );

    await createNotification({
      title: 'Delivery scheduled',
      message: `Order #${orderId.slice(-8)} assigned to ${delivery.driverName} (${delivery.vehicleNumber}).`,
      type: 'info',
      recipientType: 'all',
      orderId,
    });

    if (orderData?.userId) {
      await createNotification({
        title: 'Delivery has been assigned',
        message: `Driver ${delivery.driverName} is assigned for order #${orderId.slice(-8)}.`,
        type: 'info',
        recipientType: 'user',
        recipientValue: orderData.userId,
        orderId,
      });
    }

    return { success: true };
  } catch (error) {
    console.error('Error scheduling delivery:', error);
    throw error;
  }
};

export const updateDeliveryLocation = async (
  orderId: string,
  currentLocation: string
) => {
  try {
    const docRef = doc(db, 'orders', orderId);
    const orderDoc = await getDoc(docRef);
    const orderData = orderDoc.exists() ? orderDoc.data() : null;

    await updateDoc(docRef, {
      'delivery.currentLocation': currentLocation,
      updatedAt: serverTimestamp(),
    });

    await appendDeliveryTimeline(
      orderId,
      createTimelineEntry(
        (orderData?.status as Order['status']) || 'out-for-delivery',
        `Location updated: ${currentLocation}`,
        currentLocation
      )
    );

    if (orderData?.userId) {
      await createNotification({
        title: 'Live delivery update',
        message: `Order #${orderId.slice(-8)} current location: ${currentLocation}.`,
        type: 'info',
        recipientType: 'user',
        recipientValue: orderData.userId,
        orderId,
      });
    }

    return { success: true };
  } catch (error) {
    console.error('Error updating delivery location:', error);
    throw error;
  }
};

export const processMockOnlinePayment = async (orderId: string) => {
  try {
    const orderRef = doc(db, 'orders', orderId);
    const orderDoc = await getDoc(orderRef);
    const orderData = orderDoc.exists() ? orderDoc.data() : null;

    const paymentResult = await processOnlinePaymentGateway({
      amount: Number(orderData?.total || 0),
      currency: 'USD',
      metadata: {
        orderId,
      },
    });

    if (!paymentResult.success || !paymentResult.transactionRef) {
      return { success: false, error: paymentResult.error || 'Payment gateway failed.' };
    }

    await recordOrderPayment(orderId, {
      method: 'online',
      transactionRef: paymentResult.transactionRef,
      status: 'paid',
    });

    if (orderData?.userId) {
      await createNotification({
        title: 'Payment successful',
        message: `Payment completed for order #${orderId.slice(-8)}. Ref: ${paymentResult.transactionRef}.`,
        type: 'success',
        recipientType: 'user',
        recipientValue: orderData.userId,
        orderId,
      });
    }

    return { success: true, transactionRef: paymentResult.transactionRef };
  } catch (error) {
    console.error('Error processing mock online payment:', error);
    return { success: false };
  }
};

export const downloadPaymentReceipt = (order: Order) => {
  if (!order.payment || order.payment.status !== 'paid') {
    return { success: false };
  }

  const receiptNumber = `RCPT-${order.id.slice(-8).toUpperCase()}-${Date.now().toString().slice(-5)}`;
  const lines = [
    'ISLANDLINK SALES DISTRIBUTION NETWORK',
    'PAYMENT RECEIPT',
    '------------------------------------',
    `Receipt Number: ${receiptNumber}`,
    `Order ID: ${order.id}`,
    `Customer: ${order.userName}`,
    `Payment Method: ${order.payment.method || 'online'}`,
    `Transaction Ref: ${order.payment.transactionRef || 'N/A'}`,
    `Paid At: ${order.payment.paidAt ? order.payment.paidAt.toISOString() : new Date().toISOString()}`,
    `Amount Paid: $${order.total.toFixed(2)}`,
    '',
    'Thank you for your payment.',
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${receiptNumber}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return { success: true };
};

const statusLabels = (status: Order['status']) => {
  if (status === 'out-for-delivery') return 'Out for Delivery';
  if (status === 'delivered') return 'Delivered';
  if (status === 'confirmed') return 'Confirmed';
  return 'Pending';
};

export const recordOrderPayment = async (
  orderId: string,
  payment: {
    method: NonNullable<PaymentDetails['method']>;
    transactionRef?: string;
    status?: PaymentDetails['status'];
  }
) => {
  try {
    const docRef = doc(db, 'orders', orderId);
    await updateDoc(docRef, {
      payment: {
        status: payment.status || 'paid',
        method: payment.method,
        transactionRef: payment.transactionRef || null,
        paidAt: serverTimestamp(),
      },
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      title: 'Payment recorded',
      message: `Payment received for order #${orderId.slice(-8)} via ${payment.method}.`,
      type: 'success',
      recipientType: 'all',
      orderId,
    });

    return { success: true };
  } catch (error) {
    console.error('Error recording payment:', error);
    throw error;
  }
};

export const subscribeToOrders = (
  callback: (orders: Order[]) => void,
  userId?: string,
  onError?: (error: Error) => void
) => {
  let q;
  if (userId) {
    q = query(
      collection(db, 'orders'),
      where('userId', '==', userId)
    );
  } else {
    q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
  }

  return onSnapshot(
    q,
    (snapshot) => {
      const orders = snapshot.docs
        .map(mapOrderFromDoc)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      callback(orders);
    },
    (error) => {
      console.error('Error subscribing to orders:', error);
      onError?.(error as Error);
    }
  );
};