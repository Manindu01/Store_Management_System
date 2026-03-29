// Shopping cart page component
import React, { useState } from 'react';
import { Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import { Layout } from '../components/layout/Layout';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { useCartStore } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import { createOrder } from '../services/orderService';
import { useNavigate } from 'react-router-dom';
import { getActivePromoByCode } from '../services/promoService';

export const Cart: React.FC = () => {
  const { items, updateQuantity, removeItem, clearCart, getTotalPrice } = useCartStore();
  const { user } = useAuthStore();
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const navigate = useNavigate();

  const subtotal = getTotalPrice();
  const totalAfterDiscount = Math.max(0, subtotal - discountAmount);

  const applyPromoCode = async () => {
    const code = promoCodeInput.trim().toUpperCase();
    if (!code) {
      setPromoMessage('Enter a promo code.');
      return;
    }

    const promo = await getActivePromoByCode(code);
    if (!promo) {
      setPromoMessage('Invalid promo code or currently inactive.');
      return;
    }

    const discount = promo.type === 'percentage'
      ? subtotal * (promo.value / 100)
      : promo.value;

    setAppliedPromoCode(promo.code);
    setDiscountAmount(Number(Math.min(discount, subtotal).toFixed(2)));
    setPromoMessage(`Promo code ${promo.code} applied successfully.`);
  };

  const handleCheckout = async () => {
    if (!user || items.length === 0) return;

    setIsCheckingOut(true);
    try {
      const orderItems = items.map(item => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        price: item.price,
      }));

      const result = await createOrder(user.id, user.name, orderItems, {
        promoCode: appliedPromoCode || undefined,
        discountAmount,
      });
      
      if (result.success) {
        clearCart();
        setAppliedPromoCode(null);
        setPromoCodeInput('');
        setDiscountAmount(0);
        setPromoMessage(null);
        navigate('/orders');
      } else {
        alert('Error creating order: ' + result.error);
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('An error occurred during checkout');
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Shopping Cart</h1>
          <p className="text-gray-600">Review your items before checkout</p>
        </div>

        {items.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <ShoppingBag className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-lg font-semibold text-gray-900 mb-2">Your cart is empty</h2>
              <p className="text-gray-500 mb-4">Add some products to get started</p>
              <Button onClick={() => navigate('/products')}>
                Browse Products
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => (
                <Card key={item.productId}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">{item.productName}</h3>
                        <p className="text-sm text-gray-600">${item.price.toFixed(2)} each</p>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center border border-gray-300 rounded-lg">
                          <button
                            onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                            className="p-2 hover:bg-gray-50 rounded-l-lg"
                            disabled={item.quantity <= 1}
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="px-3 py-2 border-x border-gray-300 min-w-[3rem] text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                            className="p-2 hover:bg-gray-50 rounded-r-lg"
                            disabled={item.quantity >= item.stock}
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                        
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">
                            ${(item.price * item.quantity).toFixed(2)}
                          </p>
                          <p className="text-sm text-gray-500">
                            {item.stock} available
                          </p>
                        </div>
                        
                        <button
                          onClick={() => removeItem(item.productId)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <h2 className="text-lg font-semibold">Order Summary</h2>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span>Items ({items.length})</span>
                      <span>${subtotal.toFixed(2)}</span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <input
                          value={promoCodeInput}
                          onChange={(e) => setPromoCodeInput(e.target.value)}
                          placeholder="Promo code"
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        />
                        <Button type="button" variant="outline" onClick={applyPromoCode}>
                          Apply
                        </Button>
                      </div>
                      {promoMessage && (
                        <p className="text-xs text-gray-600">{promoMessage}</p>
                      )}
                    </div>

                    {discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-600">
                        <span>Discount {appliedPromoCode ? `(${appliedPromoCode})` : ''}</span>
                        <span>-${discountAmount.toFixed(2)}</span>
                      </div>
                    )}
                    
                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <span>Free</span>
                    </div>
                    
                    <div className="border-t pt-3">
                      <div className="flex justify-between font-semibold text-lg">
                        <span>Total</span>
                        <span className="text-blue-600">${totalAfterDiscount.toFixed(2)}</span>
                      </div>
                    </div>
                    
                    <Button
                      onClick={handleCheckout}
                      disabled={isCheckingOut || items.length === 0}
                      className="w-full"
                    >
                      {isCheckingOut ? 'Processing...' : 'Checkout'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};