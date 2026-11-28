'use client';

import { Lock } from 'lucide-react';
import { type ReactNode, useState, useTransition } from 'react';
import { confirmVerifiedPayment, type StartResult } from '@/app/billing-actions';
import { trackPayment } from '@/app/payment-activity-actions';
import { type Currency, PAY_METHODS } from '@/lib/currency';
import { checkoutDisplay } from '@/lib/razorpay-checkout';
import { Both } from '../currency/price';
import { useCurrency } from '../currency/currency-store';
import { Button } from '../ui/button';

const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

interface CheckoutResponse {
  razorpay_payment_id: string;
  razorpay_subscription_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open(): void;
  on(event: 'payment.failed', handler: (response: { error?: { description?: string; reason?: string } }) => void): void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let loading: Promise<void> | null = null;

/** Loads Razorpay Checkout once, on the first press. */
function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = CHECKOUT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error('checkout script failed'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/**
 * Starts a subscription: `start` has the server create it on Razorpay,
 * Checkout takes the first payment, and the server checks its signature.
 * Used for the Verified plan and for sponsored places.
 */
export function VerifiedCheckout({
  label,
  description,
  email,
  name,
  start: startSubscription,
  size = 'lg',
  currency: initialCurrency,
}: {
  /** Can differ by currency: <Both usd="Pay $6" inr="Pay ₹520" />. */
  label: ReactNode;
  /** Shown in the Razorpay window, such as "Verified plan for Acme". */
  description: string;
  email: string;
  name: string;
  /** Has the server start the payment in the currency shown on the page. */
  start: (currency: Currency) => Promise<StartResult>;
  size?: 'lg' | 'md';
  /** The currency the server drew the page with. */
  currency?: Currency;
}) {
  const currency = useCurrency(initialCurrency);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, startConfirm] = useTransition();

  async function start() {
    setMessage('');
    setBusy(true);
    try {
      const [plan] = await Promise.all([startSubscription(currency), loadCheckout()]);
      if (!plan.ok) {
        setMessage(plan.message);
        setBusy(false);
        return;
      }
      if (!window.Razorpay) throw new Error('checkout missing');
      const checkout = new window.Razorpay({
        key: plan.keyId,
        subscription_id: plan.subscriptionId,
        name: 'Accelfied',
        description,
        prefill: { name, email },
        theme: { color: '#C7362F' },
        ...checkoutDisplay(currency),
        modal: {
          ondismiss: () => {
            setBusy(false);
            // After a payment Razorpay closes the window too; the API ignores "closed" on a paid checkout.
            void trackPayment(plan.subscriptionId, 'closed');
          },
        },
        handler: (response: CheckoutResponse) =>
          startConfirm(async () => {
            const result = await confirmVerifiedPayment(response);
            setBusy(false);
            if (!result.ok) setMessage(result.message);
            else void trackPayment(plan.subscriptionId, 'paid');
          }),
      });
      checkout.on('payment.failed', (response) => {
        void trackPayment(plan.subscriptionId, 'failed', [response.error?.description, response.error?.reason].filter(Boolean).join(' · '));
        setMessage(response.error?.description ? `Payment failed: ${response.error.description}` : 'Payment failed. You have not been charged.');
      });
      checkout.open();
      void trackPayment(plan.subscriptionId, 'opened');
    } catch {
      setMessage('The payment window could not open. Check your connection and try again.');
      setBusy(false);
    }
  }

  const working = busy || confirming;
  return (
    <div>
      <Button type="button" size={size} onClick={() => void start()} disabled={working} className="w-full sm:w-auto">
        {working && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
        {confirming ? 'Confirming payment…' : busy ? 'Opening payment…' : label}
      </Button>
      <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-faint sm:justify-end">
        <Lock className="size-3.5" aria-hidden="true" /> Secure payment by Razorpay. Cancel any time.
      </p>
      <p className="mt-1 text-xs text-ink-faint sm:text-right">
        <Both usd={`Pay with ${PAY_METHODS.USD}`} inr={`Pay with ${PAY_METHODS.INR}`} />
      </p>
      {message && (
        <p role="alert" className="mt-3 rounded-xl border border-danger/30 bg-danger-tint px-4 py-3 text-sm font-medium text-danger">
          {message}
        </p>
      )}
    </div>
  );
}
