import React, { useEffect, useState } from 'react';
import { FileText, Download, Mail, Check } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../ui/Card';
import { Button } from '../ui/Button';
import { Invoice, getInvoiceByOrderId, downloadInvoicePDF, markInvoiceAsSent } from '../../services/invoiceService';
import { format } from 'date-fns';

interface InvoiceViewerProps {
  orderId: string;
  onInvoiceLoaded?: (invoice: Invoice | null) => void;
}

export const InvoiceViewer: React.FC<InvoiceViewerProps> = ({ orderId, onInvoiceLoaded }) => {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloaing, setDownloading] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  useEffect(() => {
    const loadInvoice = async () => {
      const foundInvoice = await getInvoiceByOrderId(orderId);
      setInvoice(foundInvoice);
      onInvoiceLoaded?.(foundInvoice);
      setLoading(false);
    };

    loadInvoice();
  }, [orderId, onInvoiceLoaded]);

  const handleDownload = async () => {
    if (!invoice) return;

    setDownloading(true);
    const result = downloadInvoicePDF(invoice);

    if (result.success) {
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    }

    setDownloading(false);
  };

  const handleEmailInvoice = async () => {
    if (!invoice) return;

    setSendingEmail(true);

    try {
      // Simulated email sending - in production, use backend API
      const result = await markInvoiceAsSent(invoice.id, invoice.customerEmail);

      if (result.success) {
        alert(`Invoice sent to ${invoice.customerEmail}`);
      }
    } catch (error) {
      console.error('Error sending invoice:', error);
      alert('Failed to send invoice');
    }

    setSendingEmail(false);
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-gray-500">Loading invoice...</p>
        </CardContent>
      </Card>
    );
  }

  if (!invoice) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-gray-500">Invoice has not been generated yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center">
          <FileText className="w-5 h-5 text-blue-600 mr-3" />
          <h3 className="text-lg font-semibold">Invoice</h3>
        </div>
        <span className="text-sm font-mono text-gray-600">{invoice.invoiceNumber}</span>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Invoice Header Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-xs font-medium text-gray-600 mb-2">BILL TO</p>
            <p className="font-semibold text-gray-900">{invoice.userName}</p>
            <p className="text-sm text-gray-600">{invoice.customerEmail}</p>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-xs font-medium text-gray-600 mb-2">INVOICE DETAILS</p>
            <p className="text-sm text-gray-900">
              <span className="font-medium">Invoice Date:</span>{' '}
              {format(invoice.createdAt, 'MMM d, yyyy')}
            </p>
            <p className="text-sm text-gray-900">
              <span className="font-medium">Order ID:</span> {invoice.orderId.slice(-8)}
            </p>
          </div>
        </div>

        {/* Invoice Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-blue-50 border-y border-blue-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-gray-900">Product</th>
                <th className="px-4 py-3 text-center font-semibold text-gray-900">Quantity</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-900">Unit Price</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-900">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, index) => (
                <tr key={index} className="border-b border-gray-200 hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-900">{item.productName}</td>
                  <td className="px-4 py-3 text-center text-gray-600">{item.quantity}</td>
                  <td className="px-4 py-3 text-right text-gray-600">${item.price.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900">
                    ${item.subtotal.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Total Amount */}
        <div className="flex justify-end">
          <div className="w-full md:w-64 bg-blue-50 p-4 rounded-lg border border-blue-200">
            <div className="flex justify-between items-center">
              <span className="text-lg font-semibold text-gray-900">Total Amount:</span>
              <span className="text-2xl font-bold text-blue-600">${invoice.amount.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Status Badge */}
        {invoice.sentToEmail && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center">
            <Check className="w-5 h-5 text-green-600 mr-3" />
            <p className="text-sm text-green-800">
              Invoice sent to <strong>{invoice.sentToEmail}</strong> on{' '}
              {format(invoice.updatedAt, 'MMM d, yyyy')}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200">
          <Button
            onClick={handleDownload}
            disabled={downloaing}
            className="flex items-center"
          >
            <Download className="w-4 h-4 mr-2" />
            {downloaing ? 'Downloading...' : 'Download PDF'}
          </Button>

          {!invoice.sentToEmail && (
            <Button
              onClick={handleEmailInvoice}
              disabled={sendingEmail}
              variant="outline"
              className="flex items-center"
            >
              <Mail className="w-4 h-4 mr-2" />
              {sendingEmail ? 'Sending...' : 'Send Email'}
            </Button>
          )}

          {downloadSuccess && (
            <div className="text-green-600 text-sm flex items-center">
              <Check className="w-4 h-4 mr-2" />
              Downloaded successfully
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};