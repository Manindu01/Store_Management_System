import React, { useEffect, useState } from 'react';
import { Truck, MapPin, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../ui/Card';
import { Order } from '../../types';
import { subscribeToOrderDelivery } from '../../services/deliveryService';
import { format } from 'date-fns';

interface DeliveryTrackingProps {
  order: Order;
}

export const DeliveryTracking: React.FC<DeliveryTrackingProps> = ({ order }) => {
  const [trackingData, setTrackingData] = useState<Order | null>(order);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToOrderDelivery(order.id, (updatedOrder) => {
      if (updatedOrder) {
        setTrackingData(updatedOrder);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [order.id]);

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-gray-500">Loading tracking information...</p>
        </CardContent>
      </Card>
    );
  }

  const delivery = trackingData?.delivery;
  const isDelivered = trackingData?.status === 'delivered';

  // Timeline statuses
  const timeline = [
    { status: 'pending', label: 'Order Placed', icon: Clock, completed: !!trackingData },
    { status: 'confirmed', label: 'Confirmed', icon: CheckCircle, completed: trackingData?.status !== 'pending' },
    {
      status: 'out-for-delivery',
      label: 'Out for Delivery',
      icon: Truck,
      completed: trackingData?.status === 'out-for-delivery' || isDelivered,
    },
    { status: 'delivered', label: 'Delivered', icon: CheckCircle, completed: isDelivered },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold">Order Status: {trackingData?.status}</h3>
        </CardHeader>
        <CardContent className="p-6">
          {/* Timeline */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              {timeline.map((item, index) => {
                const Icon = item.icon;
                const isActive = trackingData?.status === item.status;

                return (
                  <div key={item.status} className="flex flex-col items-center flex-1">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center mb-2 transition-all ${
                        item.completed
                          ? 'bg-green-100 text-green-600'
                          : isActive
                          ? 'bg-blue-100 text-blue-600 Ring ring-2 ring-blue-300'
                          : 'bg-gray-100 text-gray-400'
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <p className={`text-xs font-medium text-center ${item.completed ? 'text-green-600' : 'text-gray-600'}`}>
                      {item.label}
                    </p>

                    {/* Connection line */}
                    {index < timeline.length - 1 && (
                      <div
                        className={`h-1 flex-1 ${
                          item.completed ? 'bg-green-300' : 'bg-gray-200'
                        } mt-4 absolute`}
                        style={{
                          width: `calc((100% / ${timeline.length}) - 20px)`,
                          left: `calc((100% / ${timeline.length}) * (${index + 1}) - 10px)`,
                          top: '50px',
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Delivery Details Card */}
          {delivery && (
            <Card className="bg-blue-50 border-blue-200">
              <CardHeader>
                <h4 className="font-semibold text-blue-900">Delivery Information</h4>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-1">Driver</p>
                  <p className="text-gray-900 font-semibold">{delivery.driverName}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-1">Vehicle</p>
                  <p className="text-gray-900 font-semibold">{delivery.vehicleNumber}</p>
                </div>
                {delivery.currentLocation && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-1 flex items-center">
                      <MapPin className="w-4 h-4 mr-1" />
                      Current Location
                    </p>
                    <p className="text-gray-900 font-semibold">{delivery.currentLocation}</p>
                  </div>
                )}
                {delivery.eta && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-1">Estimated Arrival</p>
                    <p className="text-gray-900 font-semibold">
                      {format(new Date(delivery.eta), 'MMM d, yyyy • h:mm a')}
                    </p>
                  </div>
                )}
                {delivery.routeNotes && (
                  <div className="md:col-span-2">
                    <p className="text-sm font-medium text-gray-700 mb-1">Route Notes</p>
                    <p className="text-gray-900">{delivery.routeNotes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {!delivery && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start">
              <AlertCircle className="w-5 h-5 text-yellow-600 mr-3 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-yellow-800">
                Delivery has not been assigned yet. Your order will be processed and assigned to a driver shortly.
              </p>
            </div>
          )}

          {/* Order Details */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <h4 className="font-semibold text-gray-900 mb-4">Order Details</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-gray-600">Order ID</p>
                <p className="font-semibold text-gray-900">{trackingData?.id.slice(-8)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Amount</p>
                <p className="font-semibold text-gray-900">${trackingData?.total.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Order Date</p>
                <p className="font-semibold text-gray-900">
                  {trackingData?.createdAt && format(trackingData.createdAt, 'MMM d, yyyy')}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Items</p>
                <p className="font-semibold text-gray-900">{trackingData?.items.length} product(s)</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};