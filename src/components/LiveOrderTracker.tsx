import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Home,
  KeyRound,
  MapPin,
  MessageSquare,
  Navigation,
  PackageCheck,
  Phone,
  ShoppingBag,
  Star,
  Truck,
  X,
} from 'lucide-react';
import type { OrderRecord, OrderStatus } from '../types.ts';
import { computeOrderEta } from '../utils/orderSupport.ts';

interface LiveOrderTrackerProps {
  order: OrderRecord;
  compact?: boolean;
}

const STAGES: Array<{ key: OrderStatus; label: string; shortLabel: string }> = [
  { key: 'placed', label: 'Order Placed', shortLabel: 'Placed' },
  { key: 'picking', label: 'Picking in Store', shortLabel: 'Picking' },
  { key: 'packed_ready', label: 'Packed & Ready', shortLabel: 'Packed' },
  { key: 'out_for_delivery', label: 'Out for Delivery', shortLabel: 'On the Way' },
  { key: 'delivered', label: 'Delivered', shortLabel: 'Delivered' },
];

export const LiveOrderTracker: React.FC<LiveOrderTrackerProps> = ({ order, compact = false }) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [contactOpen, setContactOpen] = useState<'call' | 'chat' | null>(null);
  const [quickNoteSent, setQuickNoteSent] = useState<string | null>(null);

  useEffect(() => {
    if (order.status === 'delivered' || order.status === 'cancelled') return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [order.status]);

  if (order.status === 'cancelled') {
    return (
      <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#991B1B]">
        Order #{order.id} was cancelled.
      </div>
    );
  }

  const eta = computeOrderEta(order, nowMs);
  const { stageIndex: stageIdx, riderProgress } = eta;

  // Smooth quadratic Bezier route: Store Hub (58, 128) -> Control (260, 26) -> Customer Drop Pin (462, 102)
  const p0 = { x: 58, y: 128 };
  const p1 = { x: 260, y: 26 };
  const p2 = { x: 462, y: 102 };
  const t = riderProgress;
  const riderX = Math.round(
    (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x,
  );
  const riderY = Math.round(
    (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y,
  );

  const isActive = order.status !== 'delivered';
  const riderName = order.riderName || 'Karthik Gowda';
  const riderVehicle = order.riderVehicle || 'TVS iQube EV · KA-03-EV-4821';
  const riderRating = order.riderRating ?? 4.9;
  const storeShort = order.darkStoreName || 'Indiranagar, Bengaluru';

  const handleQuickMessage = (msg: string) => {
    setQuickNoteSent(msg);
    setContactOpen(null);
  };

  return (
    <div
      data-testid={`live-order-tracker-${order.id}`}
      className="rounded-2xl border border-[#E3E7DF] bg-[#F7F8F5] p-4 sm:p-5 space-y-4"
    >
      {/* Top ETA Hero Banner + Delivery OTP */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {isActive ? (
              <span
                data-testid={`order-eta-mins-${order.id}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#2F6B4F] text-white text-xs font-extrabold tabular-nums"
              >
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{eta.etaBadgeLabel}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EEF4F0] text-[#2F6B4F] border border-[#2F6B4F]/20 text-xs font-bold">
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Delivered</span>
              </span>
            )}

            {isActive && (
              <span
                data-testid={`order-countdown-${order.id}`}
                className="font-mono-num text-xs font-bold text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-1 rounded-lg"
              >
                {eta.isDelayed ? 'Any moment now' : `${eta.countdownFormatted} left · ${eta.arrivalClockLabel}`}
              </span>
            )}

            <span className="text-xs text-[#526158]">{order.orderType || 'Standard Order'}</span>
          </div>

          <p className="font-display text-base sm:text-lg font-bold text-[#17211B]">
            {STAGES[stageIdx]?.label}
            {isActive && (
              <span className="font-sans text-xs font-medium text-[#526158] ml-2">
                {eta.distanceRemainingKm} km away
              </span>
            )}
          </p>
        </div>

        {/* 4-Digit Delivery OTP */}
        <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border border-[#D9DFD5] self-start sm:self-auto shrink-0">
          <KeyRound className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#526158] leading-none">
              Delivery OTP
            </p>
            <p
              data-testid={`order-otp-${order.id}`}
              className="font-mono-num text-base font-extrabold text-[#17211B] tracking-widest mt-0.5"
            >
              {order.deliveryOtp || '4829'}
            </p>
          </div>
        </div>
      </div>

      {/* 5-Stage Progress Stepper */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {STAGES.map((stage, idx) => {
          const done = idx < stageIdx || order.status === 'delivered';
          const current = idx === stageIdx && order.status !== 'delivered';
          return (
            <div key={stage.key} className="space-y-1.5">
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  done
                    ? 'bg-[#2F6B4F]'
                    : current
                      ? 'bg-[#F2A900]'
                      : 'bg-[#DCE2D8]'
                }`}
              />
              <div className="flex items-center gap-1">
                {done ? (
                  <Check className="w-3 h-3 text-[#2F6B4F] shrink-0" />
                ) : current ? (
                  <PackageCheck className="w-3 h-3 text-[#B45309] shrink-0" />
                ) : (
                  <ShoppingBag className="w-3 h-3 text-[#9BA89F] shrink-0" />
                )}
                <span
                  className={`text-[11px] font-semibold truncate ${
                    done
                      ? 'text-[#2F6B4F]'
                      : current
                        ? 'text-[#B45309]'
                        : 'text-[#7D8A82]'
                  }`}
                >
                  {stage.shortLabel}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Hyperlocal Live Location Route Map */}
      {!compact && (
        <div className="rounded-xl bg-white border border-[#E3E7DF] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#17211B]">
              <Navigation className="w-3.5 h-3.5 text-[#2F6B4F]" aria-hidden="true" />
              <span>{eta.statusHeadline}</span>
            </span>
            <span className="tabular-nums font-semibold text-[#526158]">
              {isActive
                ? `${eta.distanceRemainingKm} / ${eta.distanceTotalKm} km remaining`
                : `${eta.distanceTotalKm} km completed`}
            </span>
          </div>

          <div className="relative rounded-xl overflow-hidden border border-[#E3E7DF] bg-[#EEF2EA]">
            <svg
              viewBox="0 0 520 170"
              className="w-full h-44 sm:h-48 block"
              role="img"
              aria-label={`Live delivery route map for order ${order.id}, ${eta.etaBadgeLabel}`}
            >
              {/* Soft city blocks / parks */}
              <rect x="0" y="0" width="520" height="170" fill="#EEF2EA" />
              <rect x="20" y="18" width="90" height="42" rx="6" fill="#DFE7DA" />
              <rect x="140" y="102" width="110" height="48" rx="6" fill="#DFE7DA" />
              <rect x="330" y="16" width="84" height="44" rx="6" fill="#DFE7DA" />
              <rect x="392" y="122" width="96" height="32" rx="6" fill="#E3EAE0" />

              {/* Named neighborhood arterial roads */}
              <path
                d="M0 78 H520 M0 132 H520 M122 0 V170 M258 0 V170 M368 0 V170"
                stroke="#FFFFFF"
                strokeWidth="7"
              />
              <path
                d="M0 78 H520 M0 132 H520 M122 0 V170 M258 0 V170 M368 0 V170"
                stroke="#D9E0D4"
                strokeWidth="1"
              />
              <text x="16" y="72" fontSize="9" fontWeight="600" fill="#6F7D74">
                100 Feet Rd
              </text>
              <text x="192" y="126" fontSize="9" fontWeight="600" fill="#6F7D74">
                12th Main Rd
              </text>
              <text x="266" y="20" fontSize="9" fontWeight="600" fill="#6F7D74">
                CMH Rd
              </text>

              {/* Dashed planned route */}
              <path
                d={`M ${p0.x} ${p0.y} Q ${p1.x} ${p1.y} ${p2.x} ${p2.y}`}
                fill="none"
                stroke="#B8C7BD"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray="7 6"
              />
              {/* Completed route highlight */}
              <path
                d={`M ${p0.x} ${p0.y} Q ${p1.x} ${p1.y} ${p2.x} ${p2.y}`}
                fill="none"
                stroke="#2F6B4F"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray="480"
                strokeDashoffset={Math.round(480 * (1 - riderProgress))}
              />

              {/* Dark Store Hub Pin */}
              <g transform={`translate(${p0.x}, ${p0.y})`}>
                <circle r="11" fill="#2F6B4F" stroke="#FFFFFF" strokeWidth="2.5" />
                <text y="3.5" textAnchor="middle" fontSize="8" fontWeight="800" fill="#FFFFFF">
                  S
                </text>
                <rect x="-26" y="15" width="52" height="16" rx="4" fill="#17211B" />
                <text y="26" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF">
                  Dark Store
                </text>
              </g>

              {/* Customer Home Pin */}
              <g transform={`translate(${p2.x}, ${p2.y})`}>
                <circle r="11" fill="#B45309" stroke="#FFFFFF" strokeWidth="2.5" />
                <text y="3.5" textAnchor="middle" fontSize="8" fontWeight="800" fill="#FFFFFF">
                  H
                </text>
                <rect x="-28" y="15" width="56" height="16" rx="4" fill="#17211B" />
                <text y="26" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF">
                  Your Home
                </text>
              </g>

              {/* Live EV Rider Marker */}
              <g transform={`translate(${riderX}, ${riderY})`}>
                {isActive && (
                  <circle r="20" fill="#F2A900" opacity="0.28">
                    <animate
                      attributeName="r"
                      values="13;23;13"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0.4;0.08;0.4"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                  </circle>
                )}
                <circle r="13" fill="#F2A900" stroke="#17211B" strokeWidth="2.2" />
                <text y="3.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#17211B">
                  EV
                </text>
                {isActive && (
                  <>
                    <rect x="-32" y="-34" width="64" height="17" rx="4" fill="#17211B" />
                    <text y="-22.5" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF">
                      {eta.etaMinutes} min away
                    </text>
                  </>
                )}
              </g>
            </svg>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#526158]">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="w-3.5 h-3.5 text-[#2F6B4F] shrink-0" />
              <span className="truncate">{storeShort}</span>
            </span>
            <span className="inline-flex items-center gap-1 truncate">
              <Home className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
              <span className="truncate">{order.deliveryAddress}</span>
            </span>
          </div>

          {/* Assigned Delivery Partner Card */}
          <div className="pt-3 border-t border-[#F0F3EE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#EEF4F0] text-[#2F6B4F] flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#17211B] flex items-center gap-1.5">
                  <span className="truncate">{riderName}</span>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#B45309]">
                    <Star className="w-3 h-3 fill-[#F2A900] text-[#F2A900]" aria-hidden="true" />
                    {riderRating.toFixed(1)}
                  </span>
                </p>
                <p className="text-[11px] text-[#526158] truncate">{riderVehicle}</p>
              </div>
            </div>

            {isActive && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setContactOpen(contactOpen === 'call' ? null : 'call')}
                  className="px-3 py-1.5 rounded-lg border border-[#D9DFD5] bg-white hover:bg-[#F7F8F5] text-xs font-semibold text-[#17211B] inline-flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5 text-[#2F6B4F]" />
                  <span>Call</span>
                </button>
                <button
                  type="button"
                  onClick={() => setContactOpen(contactOpen === 'chat' ? null : 'chat')}
                  className="px-3 py-1.5 rounded-lg border border-[#D9DFD5] bg-white hover:bg-[#F7F8F5] text-xs font-semibold text-[#17211B] inline-flex items-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#2F6B4F]" />
                  <span>Message</span>
                </button>
              </div>
            )}
          </div>

          {contactOpen === 'call' && (
            <div className="p-3 rounded-xl bg-[#EEF4F0] border border-[#2F6B4F]/20 flex items-center justify-between gap-3 text-xs">
              <p className="text-[#17211B]">
                Masked rider number for <strong>{riderName}</strong>:{' '}
                <span className="font-mono-num font-bold">+91 80471 00428</span>
              </p>
              <button
                type="button"
                aria-label="Close rider contact info"
                onClick={() => setContactOpen(null)}
                className="text-[#526158] hover:text-[#17211B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {contactOpen === 'chat' && (
            <div className="p-3 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-[#17211B]">Quick delivery note for {riderName}</p>
                <button
                  type="button"
                  aria-label="Close rider message box"
                  onClick={() => setContactOpen(null)}
                  className="text-[#526158] hover:text-[#17211B]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  'Please leave bag at the security gate',
                  'Avoid ringing the doorbell',
                  'Call when you reach the main gate',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleQuickMessage(preset)}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-[#D9DFD5] hover:border-[#2F6B4F] text-[#17211B] font-medium"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          {quickNoteSent && (
            <p className="text-xs font-medium text-[#2F6B4F] bg-[#EEF4F0] px-3 py-2 rounded-lg">
              Note sent to {riderName}: &ldquo;{quickNoteSent}&rdquo;
            </p>
          )}
        </div>
      )}

      {(order.refundAmount ?? 0) > 0 && (
        <div className="px-3.5 py-2.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs font-semibold text-[#92400E]">
          Instant Refund Adjustment: ₹{order.refundAmount} credited back for returned / out-of-stock item(s).
        </div>
      )}
    </div>
  );
};
