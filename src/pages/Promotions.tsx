import React, { useEffect, useState } from 'react';
import { BadgePercent } from 'lucide-react';
import { Layout } from '../components/layout/Layout';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { PromoCode } from '../types';
import {
  createPromoCode,
  seedDefaultPromoCodes,
  subscribeToPromoCodes,
  togglePromoCode,
} from '../services/promoService';

export const Promotions: React.FC = () => {
  const [items, setItems] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);

  const [code, setCode] = useState('');
  const [type, setType] = useState<'percentage' | 'fixed'>('percentage');
  const [value, setValue] = useState(10);
  const [description, setDescription] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    seedDefaultPromoCodes().catch((error) => console.error(error));

    const unsubscribe = subscribeToPromoCodes((next) => {
      setItems(next);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleCreate = async () => {
    const result = await createPromoCode({
      code,
      type,
      value,
      description: description.trim() || undefined,
    });

    if (!result.success) {
      setMessage(result.error || 'Could not create promo code.');
      return;
    }

    setMessage('Promo code created.');
    setCode('');
    setType('percentage');
    setValue(10);
    setDescription('');
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <BadgePercent className="w-7 h-7 mr-2 text-blue-600" />
            Promotions
          </h1>
          <p className="text-gray-600">Create and manage promo codes for customer checkout.</p>
        </div>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Create Promo Code</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="SAVE15" />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  value={type}
                  onChange={(e) => setType(e.target.value as 'percentage' | 'fixed')}
                >
                  <option value="percentage">Percentage %</option>
                  <option value="fixed">Fixed Amount $</option>
                </select>
              </div>
              <Input label={type === 'percentage' ? 'Value (%)' : 'Value ($)'} type="number" value={value} onChange={(e) => setValue(Number(e.target.value) || 0)} />
              <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            {message && <p className="text-sm text-gray-600">{message}</p>}
            <Button onClick={handleCreate}>Create Promo</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Existing Promo Codes</h2>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-gray-500">Loading promo codes...</p>
            ) : items.length === 0 ? (
              <p className="text-gray-500">No promo codes available.</p>
            ) : (
              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.id} className="border border-gray-200 rounded-lg p-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-gray-900">{item.code}</p>
                      <p className="text-sm text-gray-600">
                        {item.type === 'percentage' ? `${item.value}% off` : `$${item.value.toFixed(2)} off`}
                        {item.description ? ` • ${item.description}` : ''}
                      </p>
                    </div>
                    <Button
                      variant={item.active ? 'outline' : 'primary'}
                      onClick={() => togglePromoCode(item.id, !item.active)}
                    >
                      {item.active ? 'Disable' : 'Enable'}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};