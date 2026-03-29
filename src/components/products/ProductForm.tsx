// Product form component for adding/editing products
import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Product } from '../../types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

interface ProductFormProps {
  product?: Product;
  onSubmit: (data: Omit<Product, 'id' | 'createdAt'>) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export const ProductForm: React.FC<ProductFormProps> = ({
  product,
  onSubmit,
  onCancel,
  isLoading = false
}) => {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Omit<Product, 'id' | 'createdAt'>>();

  useEffect(() => {
    if (product) {
      reset({
        name: product.name,
        price: product.price,
        stock: product.stock,
        category: product.category,
        description: product.description || '',
      });
    }
  }, [product, reset]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input
        label="Product Name"
        {...register('name', { required: 'Product name is required' })}
        error={errors.name?.message}
      />
      
      <Input
        label="Price"
        type="number"
        step="0.01"
        {...register('price', { 
          required: 'Price is required',
          valueAsNumber: true,
          min: { value: 0, message: 'Price must be positive' }
        })}
        error={errors.price?.message}
      />
      
      <Input
        label="Stock Quantity"
        type="number"
        {...register('stock', { 
          required: 'Stock quantity is required',
          valueAsNumber: true,
          min: { value: 0, message: 'Stock must be positive' }
        })}
        error={errors.stock?.message}
      />
      
      <Input
        label="Category"
        {...register('category', { required: 'Category is required' })}
        error={errors.category?.message}
      />
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <textarea
          {...register('description')}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Optional product description"
        />
      </div>
      
      <div className="flex space-x-3">
        <Button type="submit" disabled={isLoading} className="flex-1">
          {isLoading ? 'Saving...' : product ? 'Update Product' : 'Add Product'}
        </Button>
        <Button type="button" onClick={onCancel} variant="outline" className="flex-1">
          Cancel
        </Button>
      </div>
    </form>
  );
};