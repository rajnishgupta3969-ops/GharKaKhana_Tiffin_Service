import { CheckCircle2, Clock, XCircle } from 'lucide-react';

export const TRACKING_STAGES = [
  'Order Received',
  'Payment Pending',
  'Payment Confirmed',
  'Food Preparation',
  'Ready for Dispatch',
  'Out for Delivery',
  'Delivered',
];

export default function OrderStatusTracker({ currentStatus, statusHistory = [] }) {
  const isCancelled = currentStatus === 'Cancelled';
  const activeIdx = TRACKING_STAGES.indexOf(currentStatus);

  const historyByStatus = new Map();
  for (const h of statusHistory) {
    historyByStatus.set(h.status, h);
  }

  return (
    <div className="space-y-4">
      {isCancelled && (
        <div className="flex items-center gap-3 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          <XCircle className="h-5 w-5 shrink-0 text-red-600" />
          <div>
            <strong className="block">Order Cancelled</strong>
            <span>{historyByStatus.get('Cancelled')?.note || 'This order has been cancelled.'}</span>
          </div>
        </div>
      )}

      <div className="grid gap-2.5 sm:grid-cols-7">
        {TRACKING_STAGES.map((stage, idx) => {
          const completed = !isCancelled && activeIdx >= idx;
          const isCurrent = !isCancelled && activeIdx === idx;
          const log = historyByStatus.get(stage);

          return (
            <div
              key={stage}
              className={`border p-3 transition ${
                isCurrent
                  ? 'border-[#c65d32] bg-[#fff8f3]'
                  : completed
                  ? 'border-[#354b37]/40 bg-[#f3f7f3]'
                  : 'border-[#e6e0d5] bg-white opacity-60'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {completed ? (
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      isCurrent ? 'text-[#c65d32]' : 'text-[#354b37]'
                    }`}
                  />
                ) : (
                  <Clock className="h-4 w-4 shrink-0 text-[#9c968b]" />
                )}
                <span className="text-[10px] font-bold text-[#8a847a]">0{idx + 1}</span>
              </div>
              <div className="mt-1.5 text-xs font-bold leading-tight text-[#29251f]">{stage}</div>
              {log && (
                <div className="mt-1 text-[10px] text-[#77736b]">
                  {new Date(log.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {statusHistory.length > 0 && (
        <div className="border border-[#e6e0d5] bg-[#f7f4ed] p-4">
          <h5 className="text-[11px] font-bold uppercase tracking-wider text-[#5c3d28]">
            Order Timeline Updates
          </h5>
          <ul className="mt-2.5 space-y-2 text-xs">
            {statusHistory.map((item) => (
              <li key={item.id} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#e6e0d5] pb-1.5 last:border-none last:pb-0">
                <div>
                  <strong className="text-[#29251f]">{item.status}</strong>
                  {item.note && <span className="ml-2 text-[#6f6b62]">— {item.note}</span>}
                </div>
                <span className="text-[10px] text-[#8a847a]">
                  {new Date(item.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
