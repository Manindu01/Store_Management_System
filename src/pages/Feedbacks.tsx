import React, { useEffect, useMemo, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { Layout } from '../components/layout/Layout';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { OrderFeedback } from '../types';
import { subscribeToAllFeedback } from '../services/feedbackService';

export const Feedbacks: React.FC = () => {
  const [items, setItems] = useState<OrderFeedback[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToAllFeedback((next) => {
      setItems(next);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const averageRating = useMemo(() => {
    if (items.length === 0) return 0;
    return items.reduce((sum, item) => sum + item.rating, 0) / items.length;
  }, [items]);

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <MessageSquare className="w-7 h-7 mr-2 text-blue-600" />
            Customer Feedback
          </h1>
          <p className="text-gray-600">Ratings and comments submitted by customers.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-gray-600">Total Feedback</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{items.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-gray-600">Average Rating</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{averageRating.toFixed(1)} / 5</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Recent Feedback</h2>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-gray-500">Loading feedback...</p>
            ) : items.length === 0 ? (
              <p className="text-gray-500">No feedback submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.id} className="border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-gray-900">{item.userName}</p>
                      <p className="text-sm text-amber-600">{'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}</p>
                    </div>
                    <p className="text-sm text-gray-600">Order #{item.orderId.slice(-8)}</p>
                    {item.comment && <p className="text-sm text-gray-700 mt-2">{item.comment}</p>}
                    <p className="text-xs text-gray-500 mt-2">{item.createdAt.toLocaleString()}</p>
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