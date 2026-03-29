// Header component for mobile responsiveness
import React, { useState } from 'react';
import { Menu, X, ShoppingCart } from 'lucide-react';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { signOut } from '../../services/authService';

export const Header: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { getTotalItems } = useCartStore();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const isCustomer = user?.role === 'customer';

  const navigation = [
    { name: 'Dashboard', href: user?.role === 'customer' ? '/customer/dashboard' : '/admin/dashboard', roles: ['admin', 'staff', 'customer'] },
    { name: 'Products', href: '/products', roles: ['admin', 'staff', 'customer'] },
    { name: 'Orders', href: '/orders', roles: ['admin', 'staff', 'customer'] },
    { name: 'Transfers', href: '/transfers', roles: ['admin', 'staff'] },
    { name: 'Deliveries', href: '/deliveries', roles: ['admin', 'staff'] },
    { name: 'Cart', href: '/cart', roles: ['customer'] },
    { name: 'Users', href: '/users', roles: ['admin'] },
    { name: 'Promotions', href: '/promotions', roles: ['admin'] },
    { name: 'Feedback', href: '/feedbacks', roles: ['admin', 'staff'] },
    { name: 'Profile', href: '/profile', roles: ['admin', 'staff', 'customer'] },
    { name: 'Notifications', href: '/notifications', roles: ['admin', 'staff', 'customer'] },
  ];

  const filteredNavigation = navigation.filter((item) =>
    item.roles.includes(user?.role || 'customer')
  );

  const handleSignOut = async () => {
    await signOut();
    logout();
    navigate('/login');
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 lg:hidden relative z-20">
      <div className="flex items-center justify-between px-4 py-3">
        <h1 className="text-lg font-bold text-blue-600">IslandLink ISDN</h1>

        <div className="flex items-center space-x-4">
          {isCustomer && (
            <Link
              to="/cart"
              className="relative p-2 text-gray-400 hover:text-gray-500"
            >
              <ShoppingCart className="w-6 h-6" />
              {getTotalItems() > 0 && (
                <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {getTotalItems()}
                </span>
              )}
            </Link>
          )}

          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 text-gray-400 hover:text-gray-500"
            aria-label="Toggle navigation menu"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="absolute left-0 right-0 top-full bg-white border-b border-gray-200 shadow-lg">
          <nav className="px-4 py-3 space-y-2">
            {filteredNavigation.map((item) => (
              <NavLink
                key={item.name}
                to={item.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}

            <button
              onClick={handleSignOut}
              className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Sign out
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};