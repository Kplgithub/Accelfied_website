import type { Currency } from './currency';

export type { Currency } from './currency';

/**
 * The Verified plan: the paid plan for companies, monthly or yearly, GST included, paid by autopay.
 * Prices are set on the admin Plan and prices page, in rupees for India and dollars elsewhere:
 * read them with getPlanPrices(), never from here.
 */
export const VERIFIED_PLAN = { name: 'Verified plan' } as const;

/** A paid place at the top of one directory page. */
export const SPONSORED_PLACE = { perPage: 3 } as const;

/** A price from the API without trailing zeros, such as "$6". */
export const formatWhole = (minor: number, currency: Currency | string = 'USD') => formatMoney(minor, currency).replace(/\.00$/, '');

/** Amounts from the API come in the currency's smallest unit (cents). An invoice keeps the currency it was paid in. */
export const formatMoney = (minor: number, currency: Currency | string = 'USD') =>
  new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency, minimumFractionDigits: 2 }).format(minor / 100);

/** true = included, false = not included, string = what you get. */
type Cell = boolean | string;

/** Briefs a free profile can read in full, in total. Must match FREE_BRIEFS in the API. */
export const FREE_BRIEFS = 5;

/**
 * Only what is built and actually switched on or off by the plan. Keep it that way:
 * a perk goes in this table once it works.
 */
export const PLAN_COMPARISON: Array<{ title: string; rows: Array<{ label: string; free: Cell; verified: Cell }> }> = [
  {
    title: 'Core features',
    rows: [
      { label: 'Company profile with services, rates and locations', free: true, verified: true },
      { label: 'Client reviews, checked by our team', free: true, verified: true },
      { label: 'Portfolio of past work', free: true, verified: true },
      { label: 'Featured client review at the top of your profile', free: true, verified: true },
      { label: 'Social media links on your profile', free: true, verified: true },
      { label: 'Profile analytics', free: true, verified: true },
      { label: 'Messages with clients', free: true, verified: true },
    ],
  },
  {
    title: 'Project briefs from clients',
    rows: [
      { label: 'Project briefs you can read and reply to', free: `${FREE_BRIEFS} in total`, verified: 'Unlimited' },
      { label: 'Client email and phone on every brief', free: false, verified: true },
    ],
  },
  {
    title: 'Verified add-ons',
    rows: [
      { label: 'Company verification by our team', free: false, verified: true },
      { label: 'Verified badge on your profile and in listings', free: false, verified: true },
      { label: 'Listed above companies that are not verified', free: false, verified: true },
      { label: 'Premier Verified badge once you have 10+ reviews averaging 4.5', free: false, verified: true },
      { label: 'Badge and banners for your own website', free: false, verified: true },
    ],
  },
  {
    title: 'Growth support from our team',
    rows: [
      { label: 'We promote your company across Accelfied', free: false, verified: true },
      { label: 'A blog post about your company, written by our team', free: false, verified: true },
      { label: 'That post shared on our LinkedIn, once you approve it', free: false, verified: true },
      { label: 'Your personal interview, published on Accelfied', free: false, verified: true },
    ],
  },
];

/** Subscription states in which the company has paid for the current month. */
export const PAYING_STATUSES = ['authenticated', 'active', 'pending'] as const;
