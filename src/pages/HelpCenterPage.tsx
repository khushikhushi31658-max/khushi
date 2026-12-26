import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Headphones,
  HelpCircle,
  Mail,
  MessageSquare,
  PhoneCall,
  RotateCcw,
  Search,
  Send,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { ReturnOrderModal } from '../components/ReturnOrderModal.tsx';
import type { OrderRecord, SupportTicketCategory } from '../types.ts';
import {
  computeOrderEta,
  filterHelpFaqs,
  isOrderReturnEligible,
  SUPPORT_CATEGORIES,
  validateSupportTicket,
} from '../utils/orderSupport.ts';

export const HelpCenterPage: React.FC = () => {
  const {
    orders,
    products,
    supportTickets,
    submitSupportTicket,
    submitOrderReturn,
    helpLinkedOrderId,
    setHelpLinkedOrderId,
    navigate,
  } = useApp();

  const [faqQuery, setFaqQuery] = useState('');
  const [faqCategory, setFaqCategory] = useState<SupportTicketCategory | 'All'>('All');
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-eta');

  const [ticketCategory, setTicketCategory] = useState<SupportTicketCategory>('Delivery & Tracking');
  const [ticketOrderId, setTicketOrderId] = useState<string>(helpLinkedOrderId || '');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketErrors, setTicketErrors] = useState<{ subject?: string; message?: string }>({});
  const [submittingTicket, setSubmittingTicket] = useState(false);

  const [returnTargetOrder, setReturnTargetOrder] = useState<OrderRecord | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (helpLinkedOrderId) {
      setTicketOrderId(helpLinkedOrderId);
      const linked = orders.find((o) => o.id === helpLinkedOrderId);
      if (linked?.status === 'delivered') {
        setTicketCategory('Returns & Refunds');
      } else if (linked) {
        setTicketCategory('Delivery & Tracking');
      }
      setHelpLinkedOrderId(null);
    }
  }, [helpLinkedOrderId, orders, setHelpLinkedOrderId]);

  const activeOrder = useMemo(
    () =>
      orders.find(
        (o) =>
          o.status === 'out_for_delivery' ||
          o.status === 'packed_ready' ||
          o.status === 'picking' ||
          o.status === 'placed',
      ) ?? null,
    [orders],
  );

  const activeEta = activeOrder ? computeOrderEta(activeOrder, nowMs) : null;

  const eligibleReturnOrders = useMemo(
    () => orders.filter((o) => isOrderReturnEligible(o, nowMs)),
    [orders, nowMs],
  );

  const filteredFaqs = useMemo(
    () => filterHelpFaqs(faqQuery, faqCategory),
    [faqQuery, faqCategory],
  );

  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateSupportTicket({
      subject: ticketSubject,
      message: ticketMessage,
      category: ticketCategory,
      orderId: ticketOrderId || undefined,
    });
    if (!validation.valid) {
      setTicketErrors(validation.errors);
      return;
    }
    setTicketErrors({});
    setSubmittingTicket(true);
    try {
      await submitSupportTicket({
        category: ticketCategory,
        orderId: ticketOrderId || undefined,
        subject: ticketSubject.trim(),
        message: ticketMessage.trim(),
      });
      setTicketSubject('');
      setTicketMessage('');
    } finally {
      setSubmittingTicket(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header + Search */}
      <section className="bg-white rounded-2xl border border-[#E3E7DF] p-6 sm:p-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#2F6B4F] inline-flex items-center gap-1.5">
              <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Dish2Cart Help Center · 24×7 Support</span>
            </p>
            <h1 className="font-display text-3xl font-extrabold text-[#17211B] mt-1">
              How can we help with your order?
            </h1>
            <p className="text-sm text-[#526158] mt-1">
              Track delivery minutes live, request a quick grocery return, or reach our care team.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-[#526158]">
            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF] font-semibold text-[#17211B]">
              <PhoneCall className="w-3.5 h-3.5 text-[#2F6B4F]" />
              1800-120-2478
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF] font-semibold text-[#17211B]">
              <Mail className="w-3.5 h-3.5 text-[#2F6B4F]" />
              care@dish2cart.local
            </span>
          </div>
        </div>

        <div className="relative max-w-2xl">
          <Search className="w-4 h-4 text-[#7D8A82] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <label htmlFor="help-faq-search" className="sr-only">
            Search help topics and FAQs
          </label>
          <input
            id="help-faq-search"
            type="text"
            value={faqQuery}
            onChange={(e) => setFaqQuery(e.target.value)}
            placeholder="Search: refund timing, return window, live ETA, OTP, FIRST50..."
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm text-[#17211B] focus:outline-none focus:border-[#2F6B4F]"
          />
        </div>
      </section>

      {/* Quick Action Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-[#E3E7DF] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-[#EEF4F0] text-[#2F6B4F] flex items-center justify-center">
              <Truck className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-base font-bold text-[#17211B]">Track Live Delivery</h2>
            {activeOrder && activeEta ? (
              <p className="text-xs text-[#526158]">
                Order <strong className="text-[#17211B]">#{activeOrder.id}</strong> is{' '}
                <strong className="text-[#2F6B4F]">{activeEta.etaBadgeLabel}</strong> ·{' '}
                {activeEta.distanceRemainingKm} km away.
              </p>
            ) : (
              <p className="text-xs text-[#526158]">
                No active deliveries right now. View all past orders and delivery timelines.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => navigate('orders')}
            className="w-full py-2 px-3 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] text-white text-xs font-semibold transition-colors"
          >
            {activeOrder ? 'Open Live Map Tracker' : 'View Orders'}
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-[#E3E7DF] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-[#FFFBEB] text-[#B45309] flex items-center justify-center">
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-base font-bold text-[#17211B]">Return / Refund Order</h2>
            <p className="text-xs text-[#526158]">
              {eligibleReturnOrders.length > 0
                ? `${eligibleReturnOrders.length} delivered order${eligibleReturnOrders.length === 1 ? '' : 's'} eligible for 48-hour easy return.`
                : 'Delivered orders within 48 hours qualify for free reverse pickup or instant refund.'}
            </p>
          </div>
          {eligibleReturnOrders.length > 0 ? (
            <button
              type="button"
              onClick={() => setReturnTargetOrder(eligibleReturnOrders[0])}
              className="w-full py-2 px-3 rounded-xl bg-[#FFFBEB] hover:bg-[#FEF3C7] text-[#9A5520] border border-[#FDE68A] text-xs font-semibold transition-colors"
            >
              Return #{eligibleReturnOrders[0].id}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('orders')}
              className="w-full py-2 px-3 rounded-xl border border-[#D9DFD5] hover:bg-[#F7F8F5] text-[#17211B] text-xs font-semibold"
            >
              View Delivered Orders
            </button>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#E3E7DF] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-[#F4F6F2] text-[#17211B] flex items-center justify-center">
              <MessageSquare className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-base font-bold text-[#17211B]">Average Response Time</h2>
            <p className="text-xs text-[#526158] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#2F6B4F] shrink-0" />
              <span>Under 5 minutes for live order issues &amp; instant wallet refunds.</span>
            </p>
          </div>
          <a
            href="#support-ticket-form"
            className="w-full py-2 px-3 rounded-xl border border-[#D9DFD5] hover:bg-[#F7F8F5] text-[#17211B] text-xs font-semibold text-center"
          >
            Raise a Support Ticket
          </a>
        </div>
      </section>

      {/* Main Split: FAQs + Ticket Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* FAQs */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-xl font-extrabold text-[#17211B] inline-flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-[#2F6B4F]" aria-hidden="true" />
              <span>Frequently Asked Questions</span>
            </h2>
            <span className="text-xs text-[#526158] tabular-nums">
              {filteredFaqs.length} guide{filteredFaqs.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['All', ...SUPPORT_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFaqCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  faqCategory === cat
                    ? 'bg-[#2F6B4F] text-white'
                    : 'bg-white border border-[#E3E7DF] text-[#526158] hover:text-[#17211B]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-[#E3E7DF] divide-y divide-[#F0F3EE]">
            {filteredFaqs.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#526158]">
                No matching FAQs found. Try another keyword or submit a support ticket.
              </div>
            ) : (
              filteredFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id} className="p-4 sm:p-5">
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      aria-expanded={isOpen}
                      className="w-full flex items-start justify-between gap-3 text-left"
                    >
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#2F6B4F]">
                          {faq.category}
                        </p>
                        <p className="text-sm font-bold text-[#17211B] mt-0.5">{faq.question}</p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[#526158] shrink-0 mt-1" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#526158] shrink-0 mt-1" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="text-sm text-[#526158] leading-relaxed mt-3 pr-6">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Raise Ticket + My Tickets */}
        <aside className="lg:col-span-5 space-y-6">
          <form
            id="support-ticket-form"
            onSubmit={handleTicketSubmit}
            className="bg-white rounded-2xl border border-[#E3E7DF] p-6 space-y-4"
            noValidate
          >
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#17211B]">
                Raise a Support Ticket
              </h2>
              <p className="text-xs text-[#526158] mt-0.5">
                Link an order for faster resolution from our store care team.
              </p>
            </div>

            <div>
              <label htmlFor="ticket-category" className="block text-xs font-semibold text-[#17211B] mb-1">
                Issue Topic
              </label>
              <select
                id="ticket-category"
                value={ticketCategory}
                onChange={(e) => setTicketCategory(e.target.value as SupportTicketCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
              >
                {SUPPORT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ticket-order" className="block text-xs font-semibold text-[#17211B] mb-1">
                Related Order (optional)
              </label>
              <select
                id="ticket-order"
                value={ticketOrderId}
                onChange={(e) => setTicketOrderId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
              >
                <option value="">General question (no specific order)</option>
                {orders.map((order) => (
                  <option key={order.id} value={order.id}>
                    #{order.id} · ₹{order.total} ({order.status.replace(/_/g, ' ')})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ticket-subject" className="block text-xs font-semibold text-[#17211B] mb-1">
                Subject
              </label>
              <input
                id="ticket-subject"
                type="text"
                maxLength={120}
                value={ticketSubject}
                onChange={(e) => {
                  setTicketSubject(e.target.value);
                  setTicketErrors((prev) => ({ ...prev, subject: undefined }));
                }}
                placeholder="e.g. Damaged milk pouch in delivered bag"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
              />
              {ticketErrors.subject && (
                <p className="text-xs text-[#B91C1C] mt-1">{ticketErrors.subject}</p>
              )}
            </div>

            <div>
              <label htmlFor="ticket-message" className="block text-xs font-semibold text-[#17211B] mb-1">
                Describe the issue
              </label>
              <textarea
                id="ticket-message"
                rows={3}
                maxLength={800}
                value={ticketMessage}
                onChange={(e) => {
                  setTicketMessage(e.target.value);
                  setTicketErrors((prev) => ({ ...prev, message: undefined }));
                }}
                placeholder="Tell us what happened and how we can make it right..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
              />
              {ticketErrors.message && (
                <p className="text-xs text-[#B91C1C] mt-1">{ticketErrors.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submittingTicket}
              className="w-full py-2.5 px-4 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>{submittingTicket ? 'Submitting...' : 'Submit Support Ticket'}</span>
            </button>
          </form>

          {/* Submitted tickets list */}
          <div className="bg-white rounded-2xl border border-[#E3E7DF] p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#17211B]">
              Your Support Tickets ({supportTickets.length})
            </h3>
            {supportTickets.length === 0 ? (
              <p className="text-xs text-[#526158]">
                You haven&apos;t raised any support tickets yet.
              </p>
            ) : (
              <div className="space-y-3">
                {supportTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="p-3.5 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono-num font-bold text-[#526158]">
                        #{ticket.id}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          ticket.status === 'resolved'
                            ? 'bg-[#EEF4F0] text-[#2F6B4F]'
                            : ticket.status === 'in_review'
                              ? 'bg-[#FFFBEB] text-[#B45309]'
                              : 'bg-[#EFF6FF] text-[#1D4ED8]'
                        }`}
                      >
                        {ticket.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#17211B]">{ticket.subject}</p>
                    <p className="text-xs text-[#526158] line-clamp-2">{ticket.message}</p>
                    <p className="text-[11px] text-[#7D8A82]">
                      {ticket.category}
                      {ticket.orderId ? ` · Order #${ticket.orderId}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {returnTargetOrder && (
        <ReturnOrderModal
          order={returnTargetOrder}
          products={products}
          onClose={() => setReturnTargetOrder(null)}
          onSubmit={async (orderId, request) => {
            await submitOrderReturn(orderId, request);
          }}
        />
      )}
    </div>
  );
};
