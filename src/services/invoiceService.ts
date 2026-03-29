import {
  collection,
  DocumentData,
  doc,
  QueryDocumentSnapshot,
  QuerySnapshot,
  setDoc,
  updateDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Order, InvoiceDetails } from '../types';

export interface Invoice extends InvoiceDetails {
  id: string;
  orderId: string;
  userId: string;
  userName: string;
  customerEmail: string;
  items: Array<{
    productName: string;
    quantity: number;
    price: number;
    subtotal: number;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Generate invoice for an order
 */
export const generateInvoice = async (order: Order, customerEmail: string) => {
  try {
    const invoiceNumber = `INV-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`;

    const invoiceData = {
      orderId: order.id,
      userId: order.userId,
      userName: order.userName,
      customerEmail,
      invoiceNumber,
      amount: order.total,
      items: order.items.map((item) => ({
        productName: item.productName,
        quantity: item.quantity,
        price: item.price,
        subtotal: item.quantity * item.price,
      })),
      generatedAt: serverTimestamp(),
      sentToEmail: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    // Store invoice in Firestore
    const invoiceRef = collection(db, 'invoices');
    await setDoc(doc(invoiceRef), invoiceData);

    // Update order with invoice reference
    await updateDoc(doc(db, 'orders', order.id), {
      invoice: {
        invoiceNumber,
        generatedAt: new Date(),
        amount: order.total,
        sentToEmail: null,
      },
      updatedAt: serverTimestamp(),
    });

    return { success: true, invoiceNumber };
  } catch (error) {
    console.error('Error generating invoice:', error);
    return { success: false };
  }
};

/**
 * Get invoice by order ID
 */
export const getInvoiceByOrderId = async (orderId: string): Promise<Invoice | null> => {
  try {
    const q = query(collection(db, 'invoices'), where('orderId', '==', orderId));

    const snapshot = await new Promise<QuerySnapshot<DocumentData>>((resolve) => {
      const unsubscribe = onSnapshot(q, (snap) => {
        unsubscribe();
        resolve(snap);
      });
    });

    if (snapshot.empty) return null;

    const doc = snapshot.docs[0];
    return {
      id: doc.id,
      ...mapInvoiceData(doc),
    } as Invoice;
  } catch (error) {
    console.error('Error fetching invoice:', error);
    return null;
  }
};

/**
 * Get all invoices for a user
 */
export const subscribeToUserInvoices = (userId: string, callback: (invoices: Invoice[]) => void) => {
  try {
    const q = query(
      collection(db, 'invoices'),
      where('userId', '==', userId),
      orderBy('generatedAt', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
      const invoices = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...mapInvoiceData(doc),
      })) as Invoice[];

      callback(invoices);
    });
  } catch (error) {
    console.error('Error subscribing to invoices:', error);
    return () => {};
  }
};

/**
 * Mark invoice as sent via email
 */
export const markInvoiceAsSent = async (invoiceId: string, email: string) => {
  try {
    await updateDoc(doc(db, 'invoices', invoiceId), {
      sentToEmail: email,
      updatedAt: serverTimestamp(),
    });

    return { success: true };
  } catch (error) {
    console.error('Error marking invoice as sent:', error);
    return { success: false };
  }
};

/**
 * Generate PDF invoice (client-side using library like jsPDF)
 */
export const downloadInvoicePDF = (invoice: Invoice) => {
  try {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; }
          .header { text-align: center; margin-bottom: 30px; }
          .details { display: flex; justify-content: space-between; margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f5f5f5; font-weight: bold; }
          .total { font-size: 18px; font-weight: bold; text-align: right; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Invoice</h1>
          <p><strong>${invoice.invoiceNumber}</strong></p>
        </div>
        
        <div class="details">
          <div>
            <p><strong>Bill To:</strong></p>
            <p>${invoice.userName}</p>
            <p>${invoice.customerEmail}</p>
          </div>
          <div>
            <p><strong>Invoice Date:</strong> ${invoice.createdAt.toLocaleDateString()}</p>
            <p><strong>Order ID:</strong> ${invoice.orderId}</p>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Quantity</th>
              <th>Price</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            ${invoice.items
              .map(
                (item) => `
            <tr>
              <td>${item.productName}</td>
              <td>${item.quantity}</td>
              <td>$${item.price.toFixed(2)}</td>
              <td>$${item.subtotal.toFixed(2)}</td>
            </tr>
            `
              )
              .join('')}
          </tbody>
        </table>

        <div class="total">Total Amount: $${invoice.amount.toFixed(2)}</div>
      </body>
      </html>
    `;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${invoice.invoiceNumber}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    return { success: true };
  } catch (error) {
    console.error('Error downloading invoice:', error);
    return { success: false };
  }
};

// Helper function to map Firestore data to Invoice type
const mapInvoiceData = (doc: QueryDocumentSnapshot<DocumentData>): Omit<Invoice, 'id'> => {
  const data = doc.data();

  return {
    orderId: data.orderId,
    userId: data.userId,
    userName: data.userName,
    customerEmail: data.customerEmail,
    invoiceNumber: data.invoiceNumber,
    amount: data.amount,
    items: data.items || [],
    generatedAt: data.generatedAt?.toDate() || new Date(),
    sentToEmail: data.sentToEmail || undefined,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  };
};