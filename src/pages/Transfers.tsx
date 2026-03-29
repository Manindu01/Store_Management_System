import React, { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { ArrowRightLeft, Download } from 'lucide-react';
import { Layout } from '../components/layout/Layout';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Product, StockTransfer, StockTransferStatus } from '../types';
import { useAuthStore } from '../store/authStore';
import { subscribeToProducts } from '../services/productService';
import {
  requestStockTransfer,
  subscribeToTransfers,
  updateTransferStatus,
} from '../services/transferService';

const RDC_OPTIONS = ['North', 'South', 'East', 'West', 'Central'];

const nextTransferStatus = (status: StockTransferStatus): StockTransferStatus | null => {
  if (status === 'requested') return 'approved';
  if (status === 'approved') return 'in-transit';
  if (status === 'in-transit') return 'received';
  return null;
};

export const Transfers: React.FC = () => {
  const { user } = useAuthStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [transfers, setTransfers] = useState<StockTransfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [fromRdc, setFromRdc] = useState('North');
  const [toRdc, setToRdc] = useState('South');
  const [notes, setNotes] = useState('');

  const canManageTransfers = user?.role === 'admin' || user?.role === 'staff';

  useEffect(() => {
    const unsubscribeProducts = subscribeToProducts((items) => {
      setProducts(items);
      if (!productId && items.length > 0) {
        setProductId(items[0].id);
      }
    });

    const unsubscribeTransfers = subscribeToTransfers((items) => {
      setTransfers(items);
      setLoading(false);
    });

    return () => {
      unsubscribeProducts();
      unsubscribeTransfers();
    };
  }, [productId]);

  const selectedProduct = useMemo(
    () => products.find((item) => item.id === productId),
    [products, productId]
  );

  const handleRequestTransfer = async () => {
    if (!user || !selectedProduct || quantity <= 0 || fromRdc === toRdc) {
      return;
    }

    setIsSubmitting(true);
    try {
      await requestStockTransfer({
        productId: selectedProduct.id,
        productName: selectedProduct.name,
        quantity,
        fromRdc,
        toRdc,
        notes: notes.trim() || undefined,
        requestedBy: user.id,
        requestedByName: user.name,
      });

      setQuantity(1);
      setNotes('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAdvanceStatus = async (item: StockTransfer) => {
    if (!user) return;
    const next = nextTransferStatus(item.status);
    if (!next) return;

    await updateTransferStatus({
      transferId: item.id,
      status: next,
      reviewedBy: user.id,
      reviewedByName: user.name,
    });
  };

  const handleReject = async (item: StockTransfer) => {
    if (!user) return;

    await updateTransferStatus({
      transferId: item.id,
      status: 'rejected',
      reviewedBy: user.id,
      reviewedByName: user.name,
    });
  };

  const handleExportTransfersCsv = () => {
    if (transfers.length === 0) return;

    const headers = [
      'Transfer ID',
      'Product',
      'Quantity',
      'From RDC',
      'To RDC',
      'Status',
      'Requested By',
      'Reviewed By',
      'Requested At',
      'Updated At',
    ];

    const rows = transfers.map((item) => [
      item.id,
      item.productName,
      item.quantity,
      item.fromRdc,
      item.toRdc,
      item.status,
      item.requestedByName,
      item.reviewedByName || '',
      item.requestedAt.toISOString(),
      item.updatedAt.toISOString(),
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stock-transfers-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!canManageTransfers) {
    return (
      <Layout>
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-gray-600">Only admin and staff can access stock transfers.</p>
          </CardContent>
        </Card>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Inter-RDC Stock Transfers</h1>
            <p className="text-gray-600">Request, approve, and track transfers between regional distribution centres.</p>
          </div>

          {transfers.length > 0 && (
            <Button onClick={handleExportTransfersCsv} variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          )}
        </div>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Create Transfer Request</h2>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Product</label>
                <select
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  {products.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Quantity"
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value) || 1)}
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">From RDC</label>
                <select
                  value={fromRdc}
                  onChange={(e) => setFromRdc(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  {RDC_OPTIONS.map((rdc) => (
                    <option key={rdc} value={rdc}>{rdc}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">To RDC</label>
                <select
                  value={toRdc}
                  onChange={(e) => setToRdc(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  {RDC_OPTIONS.map((rdc) => (
                    <option key={rdc} value={rdc}>{rdc}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <Input
                  label="Notes (optional)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Reason or route details"
                />
              </div>
            </div>

            <div className="mt-4">
              <Button
                onClick={handleRequestTransfer}
                disabled={isSubmitting || !selectedProduct || fromRdc === toRdc || quantity <= 0}
              >
                <ArrowRightLeft className="w-4 h-4 mr-2" />
                {isSubmitting ? 'Submitting...' : 'Submit Transfer Request'}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Transfer Queue</h2>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-gray-500">Loading transfers...</p>
            ) : transfers.length === 0 ? (
              <p className="text-gray-500">No transfer requests yet.</p>
            ) : (
              <div className="space-y-4">
                {transfers.map((item) => {
                  const nextStatus = nextTransferStatus(item.status);

                  return (
                    <div key={item.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-gray-900">{item.productName}</p>
                        <span className="text-xs font-medium px-2 py-1 rounded-full bg-blue-50 text-blue-700 capitalize">
                          {item.status.replace('-', ' ')}
                        </span>
                      </div>

                      <p className="text-sm text-gray-600 mt-1">
                        {item.quantity} units: {item.fromRdc} → {item.toRdc}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Requested by {item.requestedByName} • {format(item.requestedAt, 'MMM d, yyyy • h:mm a')}
                      </p>

                      {item.notes && (
                        <p className="text-sm text-gray-700 mt-2">Note: {item.notes}</p>
                      )}

                      {item.reviewedByName && (
                        <p className="text-xs text-gray-500 mt-2">Last updated by {item.reviewedByName}</p>
                      )}

                      <div className="flex flex-wrap gap-2 mt-3">
                        {nextStatus && item.status !== 'rejected' && (
                          <Button size="sm" onClick={() => handleAdvanceStatus(item)}>
                            Mark as {nextStatus.replace('-', ' ')}
                          </Button>
                        )}
                        {item.status === 'requested' && (
                          <Button size="sm" variant="danger" onClick={() => handleReject(item)}>
                            Reject
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};
