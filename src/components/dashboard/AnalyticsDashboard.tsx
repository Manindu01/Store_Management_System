import React, { useState } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Users, ShoppingBag, DollarSign, Clock, Truck } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../ui/Card';
import { Order } from '../../types';
import { format } from 'date-fns';

interface AnalyticsDashboardProps {
  orders: Order[];
  loading?: boolean;
}

interface ChartData {
  name: string;
  value: number;
  [key: string]: unknown;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  orders,
  loading = false,
}) => {
  const [dateRange, setDateRange] = useState<'week' | 'month' | 'all'>('month');

  // Filter orders by date range
  const filterOrdersByDateRange = (range: 'week' | 'month' | 'all') => {
    const now = new Date();
    const startDate =
      range === 'week'
        ? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        : range === 'month'
          ? new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())
          : new Date(0);

    return orders.filter((order) => new Date(order.createdAt) >= startDate);
  };

  const filteredOrders = filterOrdersByDateRange(dateRange);

  // Calculate KPIs
  const totalRevenue = filteredOrders.reduce((sum, order) => sum + order.total, 0);
  const deliveredOrders = filteredOrders.filter((order) => order.status === 'delivered');
  const deliveryRate = filteredOrders.length > 0 
    ? ((deliveredOrders.length / filteredOrders.length) * 100).toFixed(1) 
    : 0;
  const paidOrders = filteredOrders.filter((order) => order.payment?.status === 'paid');
  const paymentRate = filteredOrders.length > 0
    ? ((paidOrders.length / filteredOrders.length) * 100).toFixed(1)
    : 0;

  // Revenue trend data (daily)
  const revenueByDay: ChartData[] = [];
  const dayMap = new Map<string, number>();

  filteredOrders.forEach((order) => {
    const day = format(new Date(order.createdAt), 'MMM d');
    dayMap.set(day, (dayMap.get(day) || 0) + order.total);
  });

  Array.from(dayMap.entries()).forEach(([day, revenue]) => {
    revenueByDay.push({ name: day, value: Math.round(revenue) });
  });

  // Order status distribution
  const statusDistribution = [
    { name: 'Pending', value: filteredOrders.filter((o) => o.status === 'pending').length },
    { name: 'Confirmed', value: filteredOrders.filter((o) => o.status === 'confirmed').length },
    { name: 'Out for Delivery', value: filteredOrders.filter((o) => o.status === 'out-for-delivery').length },
    { name: 'Delivered', value: filteredOrders.filter((o) => o.status === 'delivered').length },
  ].filter((item) => item.value > 0);

  // Top products
  const productSales = new Map<string, { quantity: number; revenue: number }>();
  filteredOrders.forEach((order) => {
    order.items.forEach((item) => {
      const current = productSales.get(item.productName) || { quantity: 0, revenue: 0 };
      productSales.set(item.productName, {
        quantity: current.quantity + item.quantity,
        revenue: current.revenue + item.quantity * item.price,
      });
    });
  });

  const topProducts: ChartData[] = Array.from(productSales.entries())
    .map(([name, data]) => ({
      name,
      value: Math.round(data.revenue),
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  const KPICard = ({
    icon: Icon,
    label,
    value,
    change,
    color,
  }: {
    icon: React.ElementType;
    label: string;
    value: string | number;
    change?: string;
    color: string;
  }) => (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">{label}</p>
            <p className="text-2xl font-bold text-gray-900 mt-2">{value}</p>
            {change && <p className="text-xs text-green-600 mt-1">{change}</p>}
          </div>
          <div className={`p-3 rounded-lg ${color}`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">Loading analytics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Date Range Filter */}
      <div className="flex gap-2">
        {(['week', 'month', 'all'] as const).map((range) => (
          <button
            key={range}
            onClick={() => setDateRange(range)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              dateRange === range
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {range === 'week' ? 'Last 7 Days' : range === 'month' ? 'Last Month' : 'All Time'}
          </button>
        ))}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <KPICard
          icon={DollarSign}
          label="Total Revenue"
          value={`$${totalRevenue.toFixed(2)}`}
          color="bg-emerald-500"
        />
        <KPICard
          icon={ShoppingBag}
          label="Total Orders"
          value={filteredOrders.length}
          color="bg-blue-500"
        />
        <KPICard
          icon={Truck}
          label="Delivery Rate"
          value={`${deliveryRate}%`}
          change={`${deliveredOrders.length} delivered`}
          color="bg-orange-500"
        />
        <KPICard
          icon={DollarSign}
          label="Payment Rate"
          value={`${paymentRate}%`}
          change={`${paidOrders.length} paid`}
          color="bg-green-500"
        />
        <KPICard
          icon={Clock}
          label="Pending Orders"
          value={filteredOrders.filter((o) => o.status === 'pending').length}
          color="bg-yellow-500"
        />
        <KPICard
          icon={Users}
          label="Avg Order Value"
          value={`$${(filteredOrders.length > 0 ? totalRevenue / filteredOrders.length : 0).toFixed(2)}`}
          color="bg-purple-500"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Trend */}
        {revenueByDay.length > 0 && (
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold">Revenue Trend</h3>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={revenueByDay}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(value) => `$${value}`} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={{ fill: '#3b82f6' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Order Status Distribution */}
        {statusDistribution.length > 0 && (
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold">Order Status Distribution</h3>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name: itemName, value }) => `${itemName} (${value})`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {statusDistribution.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Top Products */}
        {topProducts.length > 0 && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <h3 className="text-lg font-semibold">Top Products by Revenue</h3>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={topProducts}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" fontSize={12} angle={-45} textAnchor="end" height={100} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(value) => `$${value}`} />
                  <Bar dataKey="value" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};