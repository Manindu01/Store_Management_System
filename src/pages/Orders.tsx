// Orders page component
import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Layout } from '../components/layout/Layout';
import { OrderCard } from '../components/orders/OrderCard';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Order } from '../types';
import { useAuthStore } from '../store/authStore';
import {
  processMockOnlinePayment,
  recordOrderPayment,
  scheduleOrderDelivery,
  subscribeToOrders,
  updateDeliveryLocation,
  updateOrderStatus,
} from '../services/orderService';
import { subscribeToUserFeedback, submitOrderFeedback } from '../services/feedbackService';

export const Orders: React.FC = () => {
  const { user } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [feedbackByOrder, setFeedbackByOrder] = useState<Record<string, { rating: number; comment?: string }>>({});

  const canUpdateStatus = user?.role === 'admin' || user?.role === 'staff';
  const isCustomer = user?.role === 'customer';

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const unsubscribe = subscribeToOrders(
      (orders) => {
        setOrders(orders);
        setLoadError(null);
        setLoading(false);
      },
      isCustomer ? user.id : undefined,
      (error) => {
        setLoadError(error.message || 'Failed to load orders.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user, isCustomer]);

  useEffect(() => {
    if (!user || !isCustomer) return;

    const unsubscribe = subscribeToUserFeedback(user.id, (items) => {
      const next: Record<string, { rating: number; comment?: string }> = {};
      items.forEach((item) => {
        next[item.orderId] = {
          rating: item.rating,
          comment: item.comment,
        };
      });
      setFeedbackByOrder(next);
    });

    return () => unsubscribe();
  }, [user, isCustomer]);

  const handleUpdateStatus = async (orderId: string, status: Order['status']) => {
    try {
      await updateOrderStatus(orderId, status);
    } catch (error) {
      console.error('Error updating order status:', error);
    }
  };

  const handleScheduleDelivery = async (
    orderId: string,
    delivery: NonNullable<Order['delivery']>
  ) => {
    try {
      await scheduleOrderDelivery(orderId, delivery);
    } catch (error) {
      console.error('Error scheduling delivery:', error);
    }
  };

  const handleUpdateLocation = async (orderId: string, location: string) => {
    try {
      await updateDeliveryLocation(orderId, location);
    } catch (error) {
      console.error('Error updating delivery location:', error);
    }
  };

  const handleRecordPayment = async (
    orderId: string,
    payment: { method: 'cash' | 'cheque' | 'card' | 'online'; transactionRef?: string }
  ) => {
    try {
      await recordOrderPayment(orderId, payment);
    } catch (error) {
      console.error('Error recording payment:', error);
    }
  };

  const handleProcessMockPayment = async (orderId: string) => {
    await processMockOnlinePayment(orderId);
  };

  const handleSubmitFeedback = async (orderId: string, rating: number, comment?: string) => {
    if (!user) return;
    await submitOrderFeedback({
      orderId,
      userId: user.id,
      userName: user.name,
      rating,
      comment,
    });
  };

  const handleExportOrdersCsv = () => {
    if (orders.length === 0) return;

    const headers = [
      'Order ID',
      'Customer',
      'Status',
      'Total',
      'Estimated Delivery Date',
      'Payment Status',
      'Payment Method',
      'Created At',
    ];

    const rows = orders.map((order) => [
      order.id,
      order.userName,
      order.status,
      order.total.toFixed(2),
      order.estimatedDeliveryDate ? order.estimatedDeliveryDate.toISOString() : '',
      order.payment?.status || 'pending',
      order.payment?.method || '',
      order.createdAt.toISOString(),
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Loading orders...</div>
        </div>
      </Layout>
    );
  }

  if (loadError) {
    return (
      <Layout>
        <Card>
          <CardContent className="p-12 text-center">
            <p className="text-red-600 font-medium">Unable to load orders</p>
            <p className="text-sm text-gray-600 mt-2">{loadError}</p>
          </CardContent>
        </Card>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {isCustomer ? 'My Orders' : 'All Orders'}
            </h1>
            <p className="text-gray-600">
              {isCustomer 
                ? 'Track your orders and delivery status' 
                : 'Manage customer orders and delivery tracking'
              }
            </p>
          </div>

          {orders.length > 0 && (
            <Button onClick={handleExportOrdersCsv} variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          )}
        </div>

        {orders.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-gray-500">
                {isCustomer ? 'You haven\'t placed any orders yet.' : 'No orders found.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {orders.map((order) => (
              <div key={order.id} className="hover:shadow-lg transition-shadow">
                <OrderCard
                key={order.id}
                order={order}
                onUpdateStatus={canUpdateStatus ? handleUpdateStatus : undefined}
                onScheduleDelivery={canUpdateStatus ? handleScheduleDelivery : undefined}
                onUpdateLocation={canUpdateStatus ? handleUpdateLocation : undefined}
                onRecordPayment={canUpdateStatus ? handleRecordPayment : undefined}
                onProcessMockPayment={isCustomer ? handleProcessMockPayment : undefined}
                feedback={feedbackByOrder[order.id]}
                onSubmitFeedback={isCustomer ? handleSubmitFeedback : undefined}
              />
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};