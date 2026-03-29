// Dashboard page component
import React, { useEffect, useState } from 'react';
import { Package, ShoppingBag, DollarSign, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Layout } from '../components/layout/Layout';
import { AnalyticsDashboard } from '../components/dashboard/AnalyticsDashboard';
import { useAuthStore } from '../store/authStore';
import { getAllOrders, getUserOrders } from '../services/orderService';
import { getProducts } from '../services/productService';
import { DashboardStats, Order, SystemNotification } from '../types';
import { getRecentNotifications } from '../services/notificationService';

const CHART_COLORS = ['#f59e0b', '#3b82f6', '#f97316', '#10b981'];

const StatCard: React.FC<{
  title: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
}> = ({ title, value, icon: Icon, color }) => (
  <Card>
    <CardContent className="p-6">
      <div className="flex items-center">
        <div className={`p-2 rounded-lg ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </CardContent>
  </Card>
);

export const Dashboard: React.FC = () => {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats>({
    totalOrders: 0,
    totalRevenue: 0,
    totalProducts: 0,
    pendingOrders: 0,
  });
  const [statusChartData, setStatusChartData] = useState<{ name: string; value: number }[]>([]);
  const [fulfillmentRate, setFulfillmentRate] = useState(0);
  const [paymentRate, setPaymentRate] = useState(0);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const buildStats = (orders: Order[], totalProducts: number) => {
      const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
      const pendingOrders = orders.filter(order => order.status === 'pending').length;
      const deliveredOrders = orders.filter(order => order.status === 'delivered').length;
      const paidOrders = orders.filter(order => order.payment?.status === 'paid').length;

      const groupedStatus = ['pending', 'confirmed', 'out-for-delivery', 'delivered'].map((status) => ({
        name: status,
        value: orders.filter((order) => order.status === status).length,
      }));

      setStats({
        totalOrders: orders.length,
        totalRevenue,
        totalProducts,
        pendingOrders,
      });

      setStatusChartData(groupedStatus);

      const totalOrders = Math.max(orders.length, 1);
      setFulfillmentRate((deliveredOrders / totalOrders) * 100);
      setPaymentRate((paidOrders / totalOrders) * 100);
    };

    const fetchStats = async () => {
      try {
        if (!user) {
          return;
        }

        const [orders, products, recentNotifications] = await Promise.all([
          user.role === 'customer' ? getUserOrders(user.id) : getAllOrders(),
          getProducts(),
          getRecentNotifications(user.id, user.role, 8),
        ]);

        buildStats(orders, products.length);
        setNotifications(recentNotifications);
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchStats();
    } else {
      setLoading(false);
    }
  }, [user]);

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Loading dashboard...</div>
        </div>
      </Layout>
    );
  }

  if (user?.role === 'customer') {
    return (
      <Layout>
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-gray-900">Welcome, {user.name}!</h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <StatCard
              title="My Orders"
              value={stats.totalOrders}
              icon={ShoppingBag}
              color="bg-blue-500"
            />
            <StatCard
              title="My Total Spend"
              value={`$${stats.totalRevenue.toFixed(2)}`}
              icon={DollarSign}
              color="bg-emerald-500"
            />
          </div>
          
          <Card>
            <CardContent className="p-6">
              <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Link
                  to="/products"
                  className="flex items-center p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                >
                  <Package className="w-8 h-8 text-blue-600 mr-4" />
                  <div>
                    <h3 className="font-medium text-gray-900">Browse Products</h3>
                    <p className="text-sm text-gray-600">Explore our product catalog</p>
                  </div>
                </Link>
                
                <Link
                  to="/orders"
                  className="flex items-center p-4 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition-colors"
                >
                  <ShoppingBag className="w-8 h-8 text-emerald-600 mr-4" />
                  <div>
                    <h3 className="font-medium text-gray-900">My Orders</h3>
                    <p className="text-sm text-gray-600">View order history and status</p>
                  </div>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Recent Notifications</h2>
            </CardHeader>
            <CardContent>
              {notifications.length === 0 ? (
                <p className="text-sm text-gray-500">No notifications yet.</p>
              ) : (
                <div className="space-y-3">
                  {notifications.map((item) => (
                    <div key={item.id} className="border border-gray-200 rounded-lg p-3">
                      <p className="font-medium text-sm text-gray-900">{item.title}</p>
                      <p className="text-sm text-gray-600">{item.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">
            Welcome back, {user?.name}. Here's what's happening today.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total Orders"
            value={stats.totalOrders}
            icon={ShoppingBag}
            color="bg-blue-500"
          />
          <StatCard
            title="Total Revenue"
            value={`$${stats.totalRevenue.toFixed(2)}`}
            icon={DollarSign}
            color="bg-emerald-500"
          />
          <StatCard
            title="Total Products"
            value={stats.totalProducts}
            icon={Package}
            color="bg-purple-500"
          />
          <StatCard
            title="Pending Orders"
            value={stats.pendingOrders}
            icon={Clock}
            color="bg-orange-500"
          />
        </div>
        
        {/* Advanced Analytics Section */}
        <AnalyticsDashboard 
          orders={[]}
          loading={loading}
        />
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Order Status Distribution</h2>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={85}
                      label
                    >
                      {statusChartData.map((entry, index) => (
                        <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Performance & Notifications</h2>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 mb-6">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Fulfillment Rate</span>
                  <span className="text-sm font-medium text-blue-600">{fulfillmentRate.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Payment Completion</span>
                  <span className="text-sm font-medium text-emerald-600">{paymentRate.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">System Status</span>
                  <span className="text-sm font-medium text-emerald-600">Operational</span>
                </div>
              </div>

              <h3 className="text-sm font-semibold text-gray-900 mb-2">Recent Notifications</h3>
              {notifications.length === 0 ? (
                <p className="text-sm text-gray-500">No notifications yet.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-auto pr-1">
                  {notifications.map((item) => (
                    <div key={item.id} className="border border-gray-200 rounded-lg p-2">
                      <p className="text-sm font-medium text-gray-900">{item.title}</p>
                      <p className="text-xs text-gray-600">{item.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};