import type { Currency } from './currency';

/**
 * Razorpay Checkout display settings. Rupee payments open with UPI at the top (UPI Autopay for
 * a plan, UPI for a one-time payment), with cards and netbanking below. Dollar payments get
 * Razorpay's own list, which for an international currency is cards.
 */
export function checkoutDisplay(currency: Currency): Record<string, unknown> {
  if (currency !== 'INR') return {};
  return {
    config: {
      display: {
        blocks: { upi: { name: 'Pay by UPI', instruments: [{ method: 'upi' }] } },
        sequence: ['block.upi'],
        preferences: { show_default_blocks: true },
      },
    },
  };
}
