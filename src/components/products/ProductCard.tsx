// Product card component
import React from 'react';
import { ShoppingCart, Package } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Product } from '../../types';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { createOrder } from '../../services/orderService';

interface ProductCardProps {
  product: Product;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onEdit, onDelete }) => {
  const { addItem } = useCartStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [isOrdering, setIsOrdering] = React.useState(false);

  const price = Number.isFinite(Number(product.price)) ? Number(product.price) : 0;
  const stock = Number.isFinite(Number(product.stock)) ? Number(product.stock) : 0;
  
  const isCustomer = user?.role === 'customer';
  const isAdmin = user?.role === 'admin';

  const handleAddToCart = () => {
    if (stock > 0) {
      addItem({
        productId: product.id,
        productName: product.name,
        quantity: 1,
        price,
        stock,
      });
    }
  };

  const handleDirectOrder = async () => {
    if (!user || stock <= 0) return;

    setIsOrdering(true);
    try {
      const result = await createOrder(user.id, user.name, [
        {
          productId: product.id,
          productName: product.name,
          quantity: 1,
          price,
        },
      ]);

      if (result.success) {
        navigate('/orders');
      } else {
        alert(result.error || 'Could not place order. Please try again.');
      }
    } catch (error) {
      console.error('Direct order error:', error);
      alert('Could not place order. Please try again.');
    } finally {
      setIsOrdering(false);
    }
  };

  return (
    <Card className="h-full flex flex-col">
      <CardContent className="p-4 flex-1">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">{product.name}</h3>
            <p className="text-sm text-gray-600 mb-2">{product.category}</p>
          </div>
          <Package className="w-5 h-5 text-gray-400" />
        </div>
        
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-2xl font-bold text-blue-600">
              ${price.toFixed(2)}
            </span>
            <div className="text-right">
              <div className={`text-sm font-medium ${
                stock > 0 ? 'text-emerald-600' : 'text-red-600'
              }`}>
                {stock > 0 ? `${stock} in stock` : 'Out of stock'}
              </div>
            </div>
          </div>
          
          {product.description && (
            <p className="text-sm text-gray-600 line-clamp-2">
              {product.description}
            </p>
          )}
        </div>
        
        <div className="mt-4 space-y-2">
          {isCustomer && (
            <div className="grid grid-cols-2 gap-2">
              <Button
                onClick={handleAddToCart}
                disabled={stock === 0 || isOrdering}
                className="w-full"
                variant="outline"
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                Add to Cart
              </Button>
              <Button
                onClick={handleDirectOrder}
                disabled={stock === 0 || isOrdering}
                className="w-full"
              >
                {isOrdering ? 'Ordering...' : 'Order Now'}
              </Button>
            </div>
          )}
          
          {isAdmin && (
            <div className="flex space-x-2">
              <Button
                onClick={onEdit}
                variant="outline"
                size="sm"
                className="flex-1"
              >
                Edit
              </Button>
              <Button
                onClick={onDelete}
                variant="danger"
                size="sm"
                className="flex-1"
              >
                Delete
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};