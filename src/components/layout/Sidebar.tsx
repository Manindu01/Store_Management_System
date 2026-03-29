// Sidebar navigation component
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { ShoppingBag, Package, ShoppingCart, LogOut, Home, ArrowRightLeft, Users, UserRound, Bell, BadgePercent, MessageSquare, Truck } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { signOut } from '../../services/authService';

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const userInitial = (user?.name?.charAt(0) ?? 'U').toUpperCase();
  const userDisplayName = user?.name || user?.email || 'User';

  const handleSignOut = async () => {
    await signOut();
    logout();
    navigate('/login');
  };

  const navigation = [
    { name: 'Dashboard', href: user?.role === 'customer' ? '/customer/dashboard' : '/admin/dashboard', icon: Home, roles: ['admin', 'staff', 'customer'] },
    { name: 'Products', href: '/products', icon: Package, roles: ['admin', 'staff', 'customer'] },
    { name: 'Orders', href: '/orders', icon: ShoppingBag, roles: ['admin', 'staff', 'customer'] },
    { name: 'Transfers', href: '/transfers', icon: ArrowRightLeft, roles: ['admin', 'staff'] },
    { name: 'Deliveries', href: '/deliveries', icon: Truck, roles: ['admin', 'staff'] },
    { name: 'Cart', href: '/cart', icon: ShoppingCart, roles: ['customer'] },
    { name: 'Users', href: '/users', icon: Users, roles: ['admin'] },
    { name: 'Promotions', href: '/promotions', icon: BadgePercent, roles: ['admin'] },
    { name: 'Feedback', href: '/feedbacks', icon: MessageSquare, roles: ['admin', 'staff'] },
    { name: 'Profile', href: '/profile', icon: UserRound, roles: ['admin', 'staff', 'customer'] },
    { name: 'Notifications', href: '/notifications', icon: Bell, roles: ['admin', 'staff', 'customer'] },
  ];

  const filteredNavigation = navigation.filter(item => 
    item.roles.includes(user?.role || 'customer')
  );

  return (
    <div className="flex flex-col w-64 bg-white shadow-lg">
      <div className="flex items-center justify-center h-16 px-6 bg-blue-600">
        <h1 className="text-xl font-bold text-white">IslandLink ISDN</h1>
      </div>
      
      <nav className="flex-1 px-4 py-6 space-y-2">
        {filteredNavigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            className={({ isActive }) =>
              `flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`
            }
          >
            <item.icon className="w-5 h-5 mr-3" />
            {item.name}
          </NavLink>
        ))}
      </nav>
      
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center mb-3">
          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
            <span className="text-blue-600 font-medium text-sm">
              {userInitial}
            </span>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">{userDisplayName}</p>
            <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="flex items-center w-full px-3 py-2 text-sm font-medium text-gray-600 rounded-lg hover:bg-gray-50 hover:text-gray-900 transition-colors"
        >
          <LogOut className="w-5 h-5 mr-3" />
          Sign out
        </button>
      </div>
    </div>
  );
};