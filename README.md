# IslandLink Sales Distribution Management System (ISDN)

A comprehensive full-stack web application built with React, TypeScript, and Firebase for managing orders, inventory, deliveries, and users across multiple regional distribution centers.

## 🚀 Features

### Authentication & Authorization
- **Firebase Authentication** with email/password
- **Role-based access control** (Admin, Staff, Customer)
- **Protected routes** based on user roles
- **Automatic session management**

### Product Management
- **Real-time product catalog** with Firestore listeners
- **CRUD operations** for products (Admin only)
- **Inventory tracking** with stock levels
- **Product categorization** and search functionality
- **Responsive product cards** with modern UI

### Order Management
- **Shopping cart** functionality for customers
- **Order placement** with real-time inventory updates
- **Order status tracking** (Pending → Confirmed → Out for Delivery → Delivered)
- **Order history** for customers
- **Order management** for staff and admins

### Real-time Inventory
- **Live stock updates** using Firestore real-time listeners
- **Automatic stock reduction** when orders are placed
- **Stock validation** to prevent overselling
- **Real-time UI updates** across all connected clients

### Dashboard & Analytics
- **Role-specific dashboards** with relevant information
- **Real-time statistics** (total orders, revenue, products, pending orders)
- **Activity feeds** and system status
- **Responsive design** for all device sizes

## 🛠️ Tech Stack

- **Frontend**: React 18 + TypeScript
- **Backend**: Firebase (Firestore, Authentication)
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Routing**: React Router v6
- **Forms**: React Hook Form
- **Icons**: Lucide React
- **Date Handling**: date-fns

## 📁 Project Structure

```
src/
├── components/
│   ├── auth/           # Authentication components
│   ├── layout/         # Layout components (Sidebar, Header)
│   ├── products/       # Product-related components
│   ├── orders/         # Order management components
│   └── ui/            # Reusable UI components
├── hooks/             # Custom React hooks
├── lib/               # External library configurations
├── pages/             # Page components
├── services/          # API service functions
├── store/             # Zustand state stores
└── types/             # TypeScript type definitions
```

## 🔧 Setup Instructions

### 1. Firebase Configuration

1. Create a new Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Enable **Authentication** and **Firestore Database**
3. Configure authentication providers (Email/Password)
4. Set up Firestore security rules

### 2. Environment Variables

Create a `.env` file in the root directory:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=your_app_id
```

### 3. Firestore Database Structure

The application uses the following Firestore collections:

#### Users Collection
```javascript
users: {
  [userId]: {
    name: string,
    email: string,
    role: 'admin' | 'staff' | 'customer',
    createdAt: timestamp
  }
}
```

#### Products Collection
```javascript
products: {
  [productId]: {
    name: string,
    price: number,
    stock: number,
    category: string,
    description?: string,
    createdAt: timestamp
  }
}
```

#### Orders Collection
```javascript
orders: {
  [orderId]: {
    userId: string,
    userName: string,
    items: [{
      productId: string,
      productName: string,
      quantity: number,
      price: number
    }],
    total: number,
    status: 'pending' | 'confirmed' | 'out-for-delivery' | 'delivered',
    createdAt: timestamp,
    updatedAt: timestamp
  }
}
```

### 4. Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own user document
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      allow read: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['admin', 'staff'];
    }
    
    // Products - customers can read, admin can write
    match /products/{productId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // Orders - users can read their own, staff/admin can read all
    match /orders/{orderId} {
      allow read, create: if request.auth != null && 
        (resource.data.userId == request.auth.uid || 
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['admin', 'staff']);
      allow update: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['admin', 'staff'];
    }
  }
}
```

## 🚦 Getting Started

1. **Clone and install dependencies:**
```bash
git clone <repository-url>
cd islandlink-isdn
npm install
```

2. **Configure Firebase:**
   - Update `src/lib/firebase.ts` with your Firebase configuration
   - Set up your `.env` file with Firebase credentials

3. **Run the development server:**
```bash
npm run dev
```

4. **Create your first user and assign elevated roles securely:**
  - Navigate to `/register`
  - New registrations are created as `customer` by default
  - Assign `admin`/`staff` only through trusted admin/server workflows (never public self-registration)

## 👥 User Roles & Permissions

### Customer
- Browse products catalog
- Add products to cart
- Place orders
- View order history and status
- Track delivery progress

### Staff
- View all orders
- Update order status
- Manage delivery tracking
- Access dashboard analytics

### Admin
- Full system access
- Manage products (create, edit, delete)
- Manage all orders
- View comprehensive analytics
- User management capabilities

## 🔄 Real-time Features

The application leverages Firebase's real-time capabilities:

- **Live inventory updates** - Stock levels update across all clients instantly
- **Order status changes** - Real-time order tracking for customers
- **Product catalog sync** - New products appear immediately
- **Cart synchronization** - Cart state persists across sessions

## 📱 Responsive Design

- **Mobile-first approach** with Tailwind CSS
- **Adaptive layouts** for different screen sizes
- **Touch-friendly interfaces** for mobile devices
- **Consistent design language** across all platforms

## 🔐 Security Features

- **Role-based access control** at the application level
- **Firestore security rules** for backend protection
- **Input validation** and sanitization
- **Protected routes** based on authentication state
- **Session management** with automatic token refresh

## 🧪 Testing

The application includes comprehensive error handling and validation:

- **Form validation** with React Hook Form
- **API error handling** with user-friendly messages
- **Loading states** for all async operations
- **Fallback UI** for error scenarios

## 📈 Performance Optimizations

- **Efficient re-rendering** with Zustand state management
- **Optimized Firestore queries** with proper indexing
- **Lazy loading** of components where appropriate
- **Memoized calculations** for cart totals and statistics

This ISDN system provides a solid foundation for a production-ready distribution management platform with modern web technologies and best practices.