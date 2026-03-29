import React, { useEffect, useMemo, useState } from 'react';
import { Truck } from 'lucide-react';
import { Layout } from '../components/layout/Layout';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Order } from '../types';
import { subscribeToOrders, updateDeliveryLocation, updateOrderStatus } from '../services/orderService';
import { optimizeRouteOrder } from '../services/routeService';

export const Deliveries: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [locationByOrder, setLocationByOrder] = useState<Record<string, string>>({});

  useEffect(() => {
    const unsubscribe = subscribeToOrders((items) => {
      const active = items.filter(
        (order) =>
          order.status === 'out-for-delivery' ||
          (order.status === 'confirmed' && !!order.delivery)
      );
      setOrders(active);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const routeSuggestion = useMemo(() => {
    const stops = orders
      .map((order) => order.delivery?.currentLocation)
      .filter((value): value is string => Boolean(value));

    if (stops.length === 0) return [];
    return optimizeRouteOrder(stops, 'Central');
  }, [orders]);

  const handleLocationUpdate = async (orderId: string) => {
    const location = locationByOrder[orderId]?.trim();
    if (!location) return;

    await updateDeliveryLocation(orderId, location);
    setLocationByOrder((prev) => ({ ...prev, [orderId]: '' }));
  };

  const handleMarkOutForDelivery = async (orderId: string) => {
    await updateOrderStatus(orderId, 'out-for-delivery');
  };

  const handleMarkDelivered = async (orderId: string) => {
    await updateOrderStatus(orderId, 'delivered');
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <Truck className="w-7 h-7 mr-2 text-blue-600" />
            Delivery Operations
          </h1>
          <p className="text-gray-600">Track active deliveries and update locations in real time.</p>
        </div>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Suggested Route (Nearest-Stop)</h2>
          </CardHeader>
          <CardContent>
            {routeSuggestion.length === 0 ? (
              <p className="text-sm text-gray-500">No active route points available yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {routeSuggestion.map((stop, index) => (
                  <span key={`${stop}-${index}`} className="text-sm px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    {index + 1}. {stop}
                  </span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Active Deliveries</h2>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-gray-500">Loading active deliveries...</p>
            ) : orders.length === 0 ? (
              <p className="text-gray-500">No active deliveries at the moment.</p>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <div key={order.id} className="border border-gray-200 rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-gray-900">Order #{order.id.slice(-8)}</p>
                        <p className="text-sm text-gray-600">Customer: {order.userName}</p>
                        <p className="text-sm text-gray-600">
                          Status: <span className="font-medium capitalize">{order.status.replace('-', ' ')}</span>
                        </p>
                        {order.delivery?.driverName && (
                          <p className="text-sm text-gray-600">
                            Driver: {order.delivery.driverName} ({order.delivery.vehicleNumber})
                          </p>
                        )}
                        {order.delivery?.currentLocation && (
                          <p className="text-sm text-gray-700">
                            Current Location: {order.delivery.currentLocation}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500">Total</p>
                        <p className="font-semibold text-blue-600">${order.total.toFixed(2)}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <input
                        value={locationByOrder[order.id] || ''}
                        onChange={(e) =>
                          setLocationByOrder((prev) => ({ ...prev, [order.id]: e.target.value }))
                        }
                        placeholder="Update live location"
                        className="flex-1 min-w-[220px] px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      />
                      <Button variant="outline" onClick={() => handleLocationUpdate(order.id)}>
                        Save Location
                      </Button>
                      {order.status === 'confirmed' && (
                        <Button onClick={() => handleMarkOutForDelivery(order.id)}>
                          Mark Out for Delivery
                        </Button>
                      )}
                      {order.status === 'out-for-delivery' && (
                        <Button onClick={() => handleMarkDelivered(order.id)}>
                          Mark Delivered
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};