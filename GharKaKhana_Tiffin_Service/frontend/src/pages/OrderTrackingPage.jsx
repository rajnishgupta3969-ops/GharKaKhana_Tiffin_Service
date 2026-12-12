import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Phone, Truck } from 'lucide-react';
import { api } from '../api/client';
import OrderStatusTracker from '../components/OrderStatusTracker';
import UpiQrPaymentBox from '../components/UpiQrPaymentBox';

export default function OrderTrackingPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then((res) => setData(res))
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-sm text-red-700">{error}</p>
        <Link to="/account" className="mt-4 inline-block text-xs font-bold underline">
          Back to My Account
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-20 text-center text-sm text-[#77736b]">Loading order details...</div>
    );
  }

  const { order, upiQrDataUrl, paymentCapabilities } = data;

  return (
    <div className="bg-[#fdfbf7] py-12">
      <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
        <Link to="/account" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5c3d28] hover:text-[#c65d32]">
          <ArrowLeft className="h-4 w-4" /> Back to My Account
        </Link>

        <div className="border border-[#e6e0d5] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eee9e0] pb-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#c65d32]">
                ORDER TRACKING
              </span>
              <h1 className="font-editorial text-3xl font-bold text-[#29251f]">
                {order.orderNumber}
              </h1>
              <p className="mt-1 text-xs text-[#77736b]">
                Placed on {new Date(order.createdAt).toLocaleString()} • Slot: {order.deliveryDate} ({order.deliverySlotLabel})
              </p>
            </div>
            <div className="text-right">
              <span className="inline-block bg-[#354b37] px-3.5 py-1.5 text-xs font-bold text-white">
                {order.status}
              </span>
              <div className="mt-1 text-xs font-semibold text-[#29251f]">
                Total: ₹{order.totalAmount}
              </div>
            </div>
          </div>

          <div className="mt-6">
            <OrderStatusTracker currentStatus={order.status} statusHistory={order.statusHistory} />
          </div>

          <div className="mt-6 grid gap-4 border-t border-[#eee9e0] pt-5 sm:grid-cols-2">
            <div className="text-xs">
              <h4 className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#5c3d28]">
                <MapPin className="h-3.5 w-3.5 text-[#c65d32]" /> Delivery Address
              </h4>
              <p className="mt-1 text-[#29251f]">{order.deliveryAddress}</p>
              <p className="text-[#77736b]">{order.sectorName}, {order.city}</p>
            </div>
            <div className="text-xs">
              <h4 className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#5c3d28]">
                <Truck className="h-3.5 w-3.5 text-[#c65d32]" /> Delivery Status &amp; Partner
              </h4>
              <p className="mt-1 text-[#29251f]">Status: {order.deliveryStatus}</p>
              {order.deliveryPersonnelName ? (
                <p className="flex items-center gap-1.5 text-[#77736b]">
                  Partner: {order.deliveryPersonnelName}
                  {order.deliveryPersonnelPhone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3 w-3" /> {order.deliveryPersonnelPhone}
                    </span>
                  )}
                </p>
              ) : (
                <p className="text-[#77736b]">Delivery rider will be assigned upon preparation.</p>
              )}
            </div>
          </div>

          <div className="mt-6 border-t border-[#eee9e0] pt-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#5c3d28]">Items Ordered</h4>
            <div className="mt-2 divide-y divide-[#f2ede4]">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between py-2 text-xs">
                  <span>
                    <strong>{item.itemName}</strong> × {item.quantity}
                  </span>
                  <span className="font-semibold">₹{item.lineTotal}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <UpiQrPaymentBox
          order={order}
          upiQrDataUrl={upiQrDataUrl}
          paymentCapabilities={paymentCapabilities}
          onOrderUpdated={(updated) => setData((prev) => ({ ...prev, order: updated }))}
        />
      </div>
    </div>
  );
}
