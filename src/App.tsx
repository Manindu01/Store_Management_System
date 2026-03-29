// Main App component with routing
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { LoginForm } from './components/auth/LoginForm';
import { RegisterForm } from './components/auth/RegisterForm';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Dashboard } from './pages/Dashboard';
import { Products } from './pages/Products';
import { Orders } from './pages/Orders';
import { Cart } from './pages/Cart';
import { Transfers } from './pages/Transfers';
import { Users } from './pages/Users';
import { Profile } from './pages/Profile';
import { Notifications } from './pages/Notifications';
import { Promotions } from './pages/Promotions';
import { Feedbacks } from './pages/Feedbacks';
import { Deliveries } from './pages/Deliveries';
import { useAuth } from './hooks/useAuth';
import { isFirebaseConfigured, missingFirebaseEnvVars } from './lib/firebase';

function App() {
  const { user, loading } = useAuth();

  if (!isFirebaseConfigured) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="w-full max-w-2xl bg-white border border-amber-200 rounded-xl shadow-sm p-6 space-y-4">
          <h1 className="text-2xl font-bold text-gray-900">Firebase configuration required</h1>
          <p className="text-gray-700">
            The app is running, but required Firebase environment variables are missing.
          </p>
          <div>
            <p className="text-sm font-medium text-gray-900 mb-2">Missing variables:</p>
            <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
              {missingFirebaseEnvVars.map((envVar) => (
                <li key={envVar}>{envVar}</li>
              ))}
            </ul>
          </div>
          <div className="text-sm text-gray-700 space-y-1">
            <p>1) Create a .env file in the project root.</p>
            <p>2) Add your Firebase web app credentials.</p>
            <p>3) Restart the dev server.</p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-500">Loading application...</div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        {/* Public routes */}
        <Route 
          path="/login" 
          element={<LoginForm />} 
        />
        <Route 
          path="/register" 
          element={<RegisterForm />} 
        />
        
        {/* Protected routes */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin', 'staff']}>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/customer/dashboard"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Navigate
                to={user?.role === 'customer' ? '/customer/dashboard' : '/admin/dashboard'}
                replace
              />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/products"
          element={
            <ProtectedRoute>
              <Products />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <Orders />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/cart"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <Cart />
            </ProtectedRoute>
          }
        />

        <Route
          path="/transfers"
          element={
            <ProtectedRoute allowedRoles={['admin', 'staff']}>
              <Transfers />
            </ProtectedRoute>
          }
        />

        <Route
          path="/users"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Users />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <Notifications />
            </ProtectedRoute>
          }
        />

        <Route
          path="/promotions"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Promotions />
            </ProtectedRoute>
          }
        />

        <Route
          path="/feedbacks"
          element={
            <ProtectedRoute allowedRoles={['admin', 'staff']}>
              <Feedbacks />
            </ProtectedRoute>
          }
        />

        <Route
          path="/deliveries"
          element={
            <ProtectedRoute allowedRoles={['admin', 'staff']}>
              <Deliveries />
            </ProtectedRoute>
          }
        />
        
        {/* Catch-all redirect */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;