import React, { useEffect, useMemo, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Layout } from '../components/layout/Layout';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/authStore';
import {
  getReadNotificationIds,
  markNotificationsAsRead,
  subscribeToNotifications,
} from '../services/notificationService';
import { SystemNotification } from '../types';

export const Notifications: React.FC = () => {
  const { user } = useAuthStore();
  const [items, setItems] = useState<SystemNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [readIds, setReadIds] = useState<string[]>([]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    getReadNotificationIds(user.id).then((ids) => setReadIds(ids));

    const unsubscribe = subscribeToNotifications(user.id, user.role, (next) => {
      setItems(next);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const unreadCount = useMemo(
    () => items.filter((item) => !readIds.includes(item.id)).length,
    [items, readIds]
  );

  const markAllAsRead = () => {
    const next = items.map((item) => item.id);
    setReadIds(next);
    if (user) markNotificationsAsRead(user.id, next);
  };

  const markOneAsRead = (notificationId: string) => {
    if (readIds.includes(notificationId)) return;
    const next = [...readIds, notificationId];
    setReadIds(next);
    if (user) markNotificationsAsRead(user.id, next);
  };

  if (!user) {
    return null;
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center">
              <Bell className="w-7 h-7 mr-2 text-blue-600" />
              Notifications
            </h1>
            <p className="text-gray-600">Real-time system updates and order alerts.</p>
          </div>
          <Button variant="outline" onClick={markAllAsRead} disabled={items.length === 0}>
            <CheckCheck className="w-4 h-4 mr-2" />
            Mark all as read
          </Button>
        </div>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Inbox ({unreadCount} unread)</h2>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-gray-500">Loading notifications...</p>
            ) : items.length === 0 ? (
              <p className="text-gray-500">No notifications yet.</p>
            ) : (
              <div className="space-y-3">
                {items.map((item) => {
                  const isRead = readIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className={`border rounded-lg p-3 ${
                        isRead ? 'border-gray-200 bg-white' : 'border-blue-200 bg-blue-50'
                      }`}
                      onClick={() => markOneAsRead(item.id)}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium text-gray-900">{item.title}</p>
                          <p className="text-sm text-gray-600">{item.message}</p>
                          <p className="text-xs text-gray-500 mt-1">{item.createdAt.toLocaleString()}</p>
                        </div>
                        {!isRead && <span className="text-xs text-blue-700 font-medium">NEW</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};