import { useMemo } from 'react';
import { Bike, CheckCircle2, MapPin, PackageCheck, Phone } from 'lucide-react';
import { PAYMENT_METHOD_LABELS } from '../../types';
import { DeliveryOrder, DeliveryStatus } from '../../typesPharma';
import { formatDateTimeFR, formatFCFA } from '../../lib/format';

interface DeliveriesSectionProps {
  deliveryOrders: DeliveryOrder[];
  onUpdateDeliveryStatus: (orderId: string, nextStatus: DeliveryStatus) => void;
}

const STATUS_BADGE: Record<
  DeliveryStatus,
  { label: string; classes: string }
> = {
  recue: {
    label: '✅ Commande reçue',
    classes:
      'bg-[#FEF3C7] text-[#92400E] dark:bg-[#3D2C13] dark:text-[#FCD34D]',
  },
  en_preparation: {
    label: '💊 En préparation',
    classes:
      'bg-[#FEF3C7] text-[#92400E] dark:bg-[#3D2C13] dark:text-[#FCD34D]',
  },
  en_route: {
    label: '🛵 Livreur en route',
    classes:
      'bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7]',
  },
  livree: {
    label: '🏠 Livré',
    classes:
      'bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7]',
  },
};

export function DeliveriesSection({
  deliveryOrders,
  onUpdateDeliveryStatus,
}: DeliveriesSectionProps) {
  const sortedOrders = useMemo(
    () =>
      [...deliveryOrders].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [deliveryOrders]
  );

  const activeCount = sortedOrders.filter((o) => o.status !== 'livree').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-title tracking-tight">
            🛵 Livraisons 30 min
          </h2>
          <p className="text-sm text-muted mt-1">
            Préparez les commandes clients reçues en ligne et lancez le livreur
            en 1 clic.
          </p>
        </div>

        <div className="bg-emerald-brand-soft border border-emerald-brand-border rounded-xl px-5 py-3">
          <div className="text-xs font-medium text-[#0E7A4D] dark:text-[#6EE7B7]">
            Commandes en cours
          </div>
          <div className="font-mono tabular-nums text-2xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
            {activeCount}
          </div>
        </div>
      </div>

      {sortedOrders.length === 0 ? (
        <div className="bg-card border border-line rounded-2xl p-8 text-center text-sm text-muted">
          Aucune commande de livraison enregistrée pour le moment.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {sortedOrders.map((order) => {
            const badge = STATUS_BADGE[order.status];
            return (
              <div
                key={order.id}
                className="bg-card border border-line rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-title">
                        {order.clientName}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <div className="text-xs text-muted flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Phone className="w-3.5 h-3.5" />
                        {order.clientPhone}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {order.district}, {order.street} · Repère :{' '}
                        <strong>{order.landmark}</strong>
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-muted">
                      Commandé le {formatDateTimeFR(order.createdAt)} ·{' '}
                      {order.paymentMethod === 'especes'
                        ? 'Espèces à la livraison'
                        : PAYMENT_METHOD_LABELS[order.paymentMethod]}
                    </div>
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <div className="font-mono tabular-nums text-xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                      {formatFCFA(order.totalAmount)}
                    </div>
                    <div className="text-[11px] text-muted">
                      dont {formatFCFA(order.deliveryFee)} livraison
                    </div>
                  </div>
                </div>

                <div className="bg-subtle border border-line rounded-xl p-3 text-xs space-y-1">
                  <div className="font-bold text-title">
                    Médicaments commandés :
                  </div>
                  {order.items.map((item, i) => (
                    <div
                      key={`${order.id}-${i}`}
                      className="flex justify-between font-mono text-body"
                    >
                      <span>
                        {item.quantity} × {item.medicineName}
                      </span>
                      <span>{formatFCFA(item.unitPrice * item.quantity)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="text-xs text-muted flex items-center gap-2">
                    <Bike className="w-4 h-4 text-[#0E7A4D] dark:text-[#6EE7B7]" />
                    <span>
                      Livreur : <strong className="text-title">{order.driverName}</strong>{' '}
                      ({order.driverPhone})
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(order.status === 'recue' ||
                      order.status === 'en_preparation') && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDeliveryStatus(order.id, 'en_route')
                        }
                        className="gold-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                      >
                        <PackageCheck className="w-4 h-4" />
                        Prêt à livrer
                      </button>
                    )}
                    {order.status === 'en_route' && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDeliveryStatus(order.id, 'livree')
                        }
                        className="emerald-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Marquer comme livré
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
