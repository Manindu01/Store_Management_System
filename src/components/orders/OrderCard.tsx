// Order card component
import React from 'react';
import { format } from 'date-fns';
import { Clock, CircleCheck as CheckCircle, Truck, MapPin, CreditCard, ReceiptText, Star } from 'lucide-react';
import { DeliveryDetails, Order } from '../../types';
import { Card, CardContent, CardHeader } from '../ui/Card';
import { Button } from '../ui/Button';
import { useAuthStore } from '../../store/authStore';
import { downloadPaymentReceipt } from '../../services/orderService';

interface OrderCardProps {
  order: Order;
  onUpdateStatus?: (orderId: string, status: Order['status']) => void;
  onScheduleDelivery?: (orderId: string, delivery: Omit<DeliveryDetails, 'assignedAt'>) => Promise<void>;
  onUpdateLocation?: (orderId: string, location: string) => Promise<void>;
  onRecordPayment?: (
    orderId: string,
    payment: { method: 'cash' | 'cheque' | 'card' | 'online'; transactionRef?: string }
  ) => Promise<void>;
  onProcessMockPayment?: (orderId: string) => Promise<void>;
  feedback?: { rating: number; comment?: string };
  onSubmitFeedback?: (orderId: string, rating: number, comment?: string) => Promise<void>;
}

const statusConfig = {
  pending: { 
    icon: Clock, 
    color: 'text-yellow-600 bg-yellow-50 border-yellow-200',
    label: 'Pending'
  },
  confirmed: { 
    icon: CheckCircle, 
    color: 'text-blue-600 bg-blue-50 border-blue-200',
    label: 'Confirmed'
  },
  'out-for-delivery': { 
    icon: Truck, 
    color: 'text-orange-600 bg-orange-50 border-orange-200',
    label: 'Out for Delivery'
  },
  delivered: { 
    icon: MapPin, 
    color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    label: 'Delivered'
  },
};

const statusFlow: Order['status'][] = ['pending', 'confirmed', 'out-for-delivery', 'delivered'];
const statusLabels: Record<Order['status'], string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  'out-for-delivery': 'Out for Delivery',
  delivered: 'Delivered',
};

export const OrderCard: React.FC<OrderCardProps> = ({
  order,
  onUpdateStatus,
  onScheduleDelivery,
  onUpdateLocation,
  onRecordPayment,
  onProcessMockPayment,
  feedback,
  onSubmitFeedback,
}) => {
  const [showScheduleForm, setShowScheduleForm] = React.useState(false);
  const [driverName, setDriverName] = React.useState(order.delivery?.driverName || '');
  const [vehicleNumber, setVehicleNumber] = React.useState(order.delivery?.vehicleNumber || '');
  const [eta, setEta] = React.useState(order.delivery?.eta ? new Date(order.delivery.eta).toISOString().slice(0, 16) : '');
  const [routeNotes, setRouteNotes] = React.useState(order.delivery?.routeNotes || '');
  const [location, setLocation] = React.useState(order.delivery?.currentLocation || '');
  const [paymentMethod, setPaymentMethod] = React.useState<'cash' | 'cheque' | 'card' | 'online'>('cash');
  const [transactionRef, setTransactionRef] = React.useState('');
  const [isSavingDelivery, setIsSavingDelivery] = React.useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = React.useState(false);
  const [rating, setRating] = React.useState(5);
  const [comment, setComment] = React.useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = React.useState(false);

  const { user } = useAuthStore();
  const canUpdateStatus = user?.role === 'admin' || user?.role === 'staff';
  
  const statusInfo = statusConfig[order.status];
  const StatusIcon = statusInfo.icon;
  
  const currentStatusIndex = statusFlow.indexOf(order.status);
  const nextStatus = statusFlow[currentStatusIndex + 1];

  const handleScheduleDelivery = async () => {
    if (!onScheduleDelivery || !driverName.trim() || !vehicleNumber.trim()) {
      return;
    }

    setIsSavingDelivery(true);
    try {
      await onScheduleDelivery(order.id, {
        driverName: driverName.trim(),
        vehicleNumber: vehicleNumber.trim(),
        routeNotes: routeNotes.trim() || undefined,
        eta: eta ? new Date(eta) : undefined,
        currentLocation: location.trim() || undefined,
      });
      setShowScheduleForm(false);
    } finally {
      setIsSavingDelivery(false);
    }
  };

  const handleUpdateLocation = async () => {
    if (!onUpdateLocation || !location.trim()) return;

    setIsSavingDelivery(true);
    try {
      await onUpdateLocation(order.id, location.trim());
    } finally {
      setIsSavingDelivery(false);
    }
  };

  const handleRecordPayment = async () => {
    if (!onRecordPayment) return;

    setIsSavingDelivery(true);
    try {
      await onRecordPayment(order.id, {
        method: paymentMethod,
        transactionRef: transactionRef.trim() || undefined,
      });
      setTransactionRef('');
    } finally {
      setIsSavingDelivery(false);
    }
  };

  const handleMockPay = async () => {
    if (!onProcessMockPayment) return;

    setIsProcessingPayment(true);
    try {
      await onProcessMockPayment(order.id);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleSubmitFeedback = async () => {
    if (!onSubmitFeedback) return;
    setIsSubmittingFeedback(true);
    try {
      await onSubmitFeedback(order.id, rating, comment.trim() || undefined);
      setComment('');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const handleDownloadInvoice = () => {
    if (!order.invoice) return;

    const lines = [
      'ISLANDLINK SALES DISTRIBUTION NETWORK',
      '------------------------------------',
      `Invoice Number: ${order.invoice.invoiceNumber}`,
      `Order ID: ${order.id}`,
      `Customer: ${order.userName}`,
      `Date: ${format(order.createdAt, 'yyyy-MM-dd HH:mm')}`,
      '',
      'Items:',
      ...order.items.map(
        (item) => `- ${item.productName} x ${item.quantity} @ $${item.price.toFixed(2)} = $${(item.quantity * item.price).toFixed(2)}`
      ),
      '',
      `Subtotal: $${order.total.toFixed(2)}`,
      `Total: $${order.total.toFixed(2)}`,
      `Payment Status: ${(order.payment?.status || 'pending').toUpperCase()}`,
      order.payment?.method ? `Payment Method: ${order.payment.method}` : 'Payment Method: N/A',
      order.payment?.transactionRef ? `Transaction Ref: ${order.payment.transactionRef}` : 'Transaction Ref: N/A',
      '',
      'Thank you for your business.',
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${order.invoice.invoiceNumber}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Order #{order.id.slice(-8)}
            </h3>
            <p className="text-sm text-gray-600">
              {format(order.createdAt, 'MMM d, yyyy • h:mm a')}
            </p>
          </div>
          <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${statusInfo.color}`}>
            <StatusIcon className="w-4 h-4 mr-1" />
            {statusInfo.label}
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <div className="space-y-4">
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Customer</h4>
            <p className="text-sm text-gray-600">{order.userName}</p>
          </div>
          
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Items</h4>
            <div className="space-y-1">
              {order.items.map((item, index) => (
                <div key={index} className="flex justify-between text-sm">
                  <span>{item.productName} × {item.quantity}</span>
                  <span>${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
          
          <div className="border-t pt-3">
            <div className="flex justify-between items-center">
              <span className="font-medium text-gray-900">Total</span>
              <span className="font-bold text-lg text-blue-600">
                ${order.total.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="border-t pt-3 space-y-2">
            <h4 className="font-medium text-gray-900">Delivery Estimate</h4>
            <p className="text-sm text-gray-700">
              {order.estimatedDeliveryDate
                ? `Estimated delivery: ${format(order.estimatedDeliveryDate, 'MMM d, yyyy')}`
                : 'Estimated delivery date will be available after confirmation.'}
            </p>

            <div className="grid grid-cols-2 gap-2">
              {statusFlow.map((status, index) => {
                const isReached = index <= currentStatusIndex;

                return (
                  <div
                    key={status}
                    className={`text-xs px-2 py-1 rounded-full border text-center ${
                      isReached
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-gray-50 text-gray-500 border-gray-200'
                    }`}
                  >
                    {statusLabels[status]}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t pt-3 space-y-2">
            <h4 className="font-medium text-gray-900">Billing & Payment</h4>
            {order.invoice ? (
              <div className="text-sm text-gray-700 space-y-1">
                <p><span className="font-medium">Invoice:</span> {order.invoice.invoiceNumber}</p>
                <p><span className="font-medium">Amount:</span> ${order.invoice.amount.toFixed(2)}</p>
                {order.invoice.generatedAt && (
                  <p>
                    <span className="font-medium">Generated:</span> {format(order.invoice.generatedAt, 'MMM d, yyyy • h:mm a')}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-500">Invoice not generated yet.</p>
            )}

            <div className="text-sm">
              <span className="font-medium text-gray-900">Payment Status: </span>
              <span className={order.payment?.status === 'paid' ? 'text-emerald-600 font-medium' : 'text-amber-600 font-medium'}>
                {(order.payment?.status || 'pending').toUpperCase()}
              </span>
            </div>

            {order.payment?.paidAt && (
              <p className="text-sm text-gray-700">
                Paid on {format(order.payment.paidAt, 'MMM d, yyyy • h:mm a')}
                {order.payment.method ? ` via ${order.payment.method}` : ''}
              </p>
            )}

            {order.invoice && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleDownloadInvoice}
                className="w-full"
              >
                Download Invoice
              </Button>
            )}
          </div>

          <div className="border-t pt-3 space-y-2">
            <h4 className="font-medium text-gray-900">Delivery Tracking</h4>
            {order.delivery ? (
              <div className="text-sm text-gray-700 space-y-1">
                <p><span className="font-medium">Driver:</span> {order.delivery.driverName}</p>
                <p><span className="font-medium">Vehicle:</span> {order.delivery.vehicleNumber}</p>
                {order.delivery.eta && (
                  <p>
                    <span className="font-medium">ETA:</span> {format(order.delivery.eta, 'MMM d, yyyy • h:mm a')}
                  </p>
                )}
                {order.delivery.currentLocation && (
                  <p><span className="font-medium">Current location:</span> {order.delivery.currentLocation}</p>
                )}
                {order.delivery.routeNotes && (
                  <p><span className="font-medium">Notes:</span> {order.delivery.routeNotes}</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-500">Delivery not scheduled yet.</p>
            )}

            {order.deliveryTimeline && order.deliveryTimeline.length > 0 && (
              <div className="mt-3">
                <p className="text-sm font-medium text-gray-900 mb-2">Live Timeline</p>
                <div className="space-y-2 border-l-2 border-blue-100 pl-3">
                  {[...order.deliveryTimeline]
                    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
                    .slice(0, 6)
                    .map((event) => (
                      <div key={event.id} className="relative">
                        <span className="absolute -left-[18px] top-1 w-2 h-2 rounded-full bg-blue-500" />
                        <p className="text-sm text-gray-900">{event.title}</p>
                        <p className="text-xs text-gray-500">
                          {format(event.createdAt, 'MMM d, yyyy • h:mm a')}
                          {event.location ? ` • ${event.location}` : ''}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>

          {user?.role === 'customer' && order.payment?.status !== 'paid' && (
            <div className="border-t pt-3 space-y-2">
              <h4 className="font-medium text-gray-900">Online Payment Gateway (Mock)</h4>
              <Button
                type="button"
                className="w-full"
                onClick={handleMockPay}
                disabled={isProcessingPayment}
              >
                <CreditCard className="w-4 h-4 mr-2" />
                {isProcessingPayment ? 'Processing Payment...' : 'Pay Online (Mock)'}
              </Button>
            </div>
          )}

          {user?.role === 'customer' && order.payment?.status === 'paid' && (
            <div className="border-t pt-3">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() => downloadPaymentReceipt(order)}
              >
                <ReceiptText className="w-4 h-4 mr-2" />
                Download Payment Receipt
              </Button>
            </div>
          )}

          {user?.role === 'customer' && order.status === 'delivered' && (
            <div className="border-t pt-3 space-y-2">
              <h4 className="font-medium text-gray-900">Rate Your Experience</h4>

              {feedback ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                  <p className="text-sm text-emerald-700 flex items-center">
                    <Star className="w-4 h-4 mr-1" />
                    You rated this order {feedback.rating}/5
                  </p>
                  {feedback.comment && (
                    <p className="text-sm text-gray-700 mt-1">{feedback.comment}</p>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value) || 5)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  >
                    <option value={5}>5 - Excellent</option>
                    <option value={4}>4 - Good</option>
                    <option value={3}>3 - Average</option>
                    <option value={2}>2 - Poor</option>
                    <option value={1}>1 - Very Poor</option>
                  </select>
                  <input
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Optional comment"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                  <Button
                    type="button"
                    size="sm"
                    className="w-full"
                    onClick={handleSubmitFeedback}
                    disabled={isSubmittingFeedback}
                  >
                    {isSubmittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                  </Button>
                </div>
              )}
            </div>
          )}

          {canUpdateStatus && (
            <div className="border-t pt-3 space-y-3">
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowScheduleForm((prev) => !prev)}
                  className="flex-1"
                >
                  {order.delivery ? 'Edit Delivery Plan' : 'Schedule Delivery'}
                </Button>
              </div>

              {showScheduleForm && (
                <div className="space-y-2">
                  <input
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    placeholder="Driver name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                  <input
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value)}
                    placeholder="Vehicle number"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                  <input
                    type="datetime-local"
                    value={eta}
                    onChange={(e) => setEta(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                  <input
                    value={routeNotes}
                    onChange={(e) => setRouteNotes(e.target.value)}
                    placeholder="Route notes (optional)"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleScheduleDelivery}
                    disabled={isSavingDelivery || !driverName.trim() || !vehicleNumber.trim()}
                    className="w-full"
                  >
                    {isSavingDelivery ? 'Saving...' : 'Save Delivery Plan'}
                  </Button>
                </div>
              )}

              {order.delivery && (
                <div className="flex gap-2">
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Update current location"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleUpdateLocation}
                    disabled={isSavingDelivery || !location.trim()}
                  >
                    Update
                  </Button>
                </div>
              )}
            </div>
          )}

          {canUpdateStatus && order.payment?.status !== 'paid' && (
            <div className="border-t pt-3 space-y-2">
              <h4 className="font-medium text-gray-900">Record Payment</h4>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'cheque' | 'card' | 'online')}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="cash">Cash</option>
                  <option value="cheque">Cheque</option>
                  <option value="card">Card</option>
                  <option value="online">Online</option>
                </select>
                <input
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder="Ref (optional)"
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <Button
                type="button"
                size="sm"
                className="w-full"
                onClick={handleRecordPayment}
                disabled={isSavingDelivery}
              >
                {isSavingDelivery ? 'Saving...' : 'Mark as Paid'}
              </Button>
            </div>
          )}
          
          {canUpdateStatus && nextStatus && (
            <div className="pt-3">
              <Button
                onClick={() => onUpdateStatus?.(order.id, nextStatus)}
                size="sm"
                className="w-full"
              >
                Mark as {statusConfig[nextStatus].label}
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};