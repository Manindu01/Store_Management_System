// Type definitions for the application
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'staff' | 'customer';
  createdAt: Date;
}

export interface CustomerAddress {
  id: string;
  label: string;
  line1: string;
  city: string;
  province?: string;
  postalCode?: string;
  isDefault?: boolean;
}

export interface UserProfile extends User {
  phone?: string;
  addresses?: CustomerAddress[];
}

export interface PromoCode {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  active: boolean;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderFeedback {
  id: string;
  orderId: string;
  userId: string;
  userName: string;
  rating: number;
  comment?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  description?: string;
  createdAt: Date;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
}

export interface DeliveryDetails {
  driverName: string;
  vehicleNumber: string;
  routeNotes?: string;
  eta?: Date;
  currentLocation?: string;
  assignedAt?: Date;
}

export interface DeliveryTimelineEntry {
  id: string;
  status: 'pending' | 'confirmed' | 'out-for-delivery' | 'delivered';
  title: string;
  location?: string;
  note?: string;
  createdAt: Date;
}

export interface InvoiceDetails {
  invoiceNumber: string;
  generatedAt?: Date;
  amount: number;
  sentToEmail?: string;
}

export interface PaymentDetails {
  status: 'pending' | 'paid' | 'failed';
  method?: 'cash' | 'cheque' | 'card' | 'online';
  transactionRef?: string;
  paidAt?: Date;
}

export interface Order {
  id: string;
  userId: string;
  userName: string;
  items: OrderItem[];
  promoCode?: string;
  discountAmount?: number;
  total: number;
  status: 'pending' | 'confirmed' | 'out-for-delivery' | 'delivered';
  estimatedDeliveryDate?: Date;
  delivery?: DeliveryDetails;
  deliveryTimeline?: DeliveryTimelineEntry[];
  invoice?: InvoiceDetails;
  payment?: PaymentDetails;
  createdAt: Date;
  updatedAt: Date;
}

export interface CartItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  stock: number;
}

export interface DashboardStats {
  totalOrders: number;
  totalRevenue: number;
  totalProducts: number;
  pendingOrders: number;
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  recipientType: 'all' | 'role' | 'user';
  recipientValue?: string;
  orderId?: string;
  createdAt: Date;
}

export type StockTransferStatus =
  | 'requested'
  | 'approved'
  | 'in-transit'
  | 'received'
  | 'rejected';

export interface StockTransfer {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  fromRdc: string;
  toRdc: string;
  status: StockTransferStatus;
  requestedBy: string;
  requestedByName: string;
  reviewedBy?: string;
  reviewedByName?: string;
  notes?: string;
  requestedAt: Date;
  updatedAt: Date;
}