/**
 * Which currency a visitor sees and pays in: rupees in India (UPI, UPI Autopay, cards,
 * netbanking), US dollars everywhere else (cards). No server-only imports: the browser uses it too.
 *
 * How it is picked, first match wins:
 * 1. The ₹ / $ switch, remembered in a cookie.
 * 2. A company's own head office country (dashboard).
 * 3. The visitor's country from their internet address, looked up on our own server.
 * 4. The browser's time zone (Asia/Kolkata means India).
 * 5. Dollars.
 * A team test link (admin Plan and prices) stands in for steps 2 and 3, so the team can see
 * the site as India or abroad from anywhere. The switch still wins over it.
 */
export const CURRENCIES = ['USD', 'INR'] as const;
export type Currency = (typeof CURRENCIES)[number];
export const DEFAULT_CURRENCY: Currency = 'USD';

/** The visitor's own ₹ / $ choice. */
export const CHOICE_COOKIE = 'acf_cur';
/** The country found from the visitor's address, kept a day so it is looked up once. */
export const GEO_COOKIE = 'acf_geo';
/** A team test link's signed country; checked on the server only. */
export const PREVIEW_COOKIE = 'acf_preview';
/** "XX" in the country cookie: looked up, but the address is not in the list. */
export const UNKNOWN_COUNTRY = 'XX';

export const isCurrency = (value: unknown): value is Currency => value === 'USD' || value === 'INR';
export const currencyForCountry = (country: string | null | undefined): Currency | null =>
  country && /^[A-Z]{2}$/.test(country) && country !== UNKNOWN_COUNTRY ? (country === 'IN' ? 'INR' : 'USD') : null;
export const INDIA_TIME_ZONES = ['Asia/Kolkata', 'Asia/Calcutta'];

/** All prices for one currency, in its smallest unit (paise, cents), GST included. */
export interface CurrencyPrices {
  monthly: number;
  yearly: number;
  sponsorMonthly: number;
  post: number;
}
export type AllPrices = Record<Currency, CurrencyPrices>;

/** Used when the API cannot be reached; the admin Plan and prices page sets the real ones. */
export const FALLBACK_PRICES: AllPrices = {
  USD: { monthly: 600, yearly: 5_900, sponsorMonthly: 2_900, post: 100 },
  INR: { monthly: 52_000, yearly: 499_900, sponsorMonthly: 245_000, post: 8_500 },
};

/** "₹4,999", "$6" or "$5.50": whole amounts without decimals. */
export function formatPrice(minor: number, currency: Currency): string {
  const whole = minor % 100 === 0;
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(minor / 100);
}

/** "$6 (₹520 in India)", for text that cannot switch, such as FAQ answers and page descriptions. */
export const bothPrices = (prices: AllPrices, item: keyof CurrencyPrices) =>
  `${formatPrice(prices.USD[item], 'USD')} (${formatPrice(prices.INR[item], 'INR')} in India)`;

export const PAY_METHODS: Record<Currency, string> = {
  INR: 'UPI, UPI Autopay, cards or netbanking',
  USD: 'an international or Indian card',
};

/** How a payment was made, from Razorpay's method; a plan paid by UPI is UPI Autopay. */
export function paidByLabel(method: string | null | undefined, recurring: boolean): string {
  switch (method) {
    case 'upi':
      return recurring ? 'UPI Autopay' : 'UPI';
    case 'card':
      return 'Card';
    case 'netbanking':
      return 'Netbanking';
    case 'emandate':
    case 'nach':
      return 'Bank mandate';
    case 'wallet':
      return 'Wallet';
    default:
      return method ? method.charAt(0).toUpperCase() + method.slice(1) : '';
  }
}
