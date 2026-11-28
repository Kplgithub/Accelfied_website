import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, legalDetails, MailOrContact } from '@/components/legal/legal-page';
import { getPlanPrices, getSiteSettings } from '@/lib/data';
import { Price } from '@/components/currency/price';
import { VERIFIED_PLAN } from '@/lib/verified-plan';

export const metadata: Metadata = {
  title: 'Refund and cancellation policy',
  description: 'How the Verified plan is billed, how to cancel and when we refund.',
  alternates: { canonical: '/refund-policy' },
};

export default async function RefundPolicyPage() {
  const [site, prices] = await Promise.all([getSiteSettings(), getPlanPrices()]);
  const d = legalDetails(site);
  return (
    <LegalPage
      eyebrow="Billing"
      title="Refund and cancellation policy"
      updatedOn={d.updatedOn}
      intro="Listing your company, collecting reviews and receiving briefs are free. This page covers the one paid product, the Verified plan."
    >
      <h2>How billing works</h2>
      <p>
        The {VERIFIED_PLAN.name} costs <Price prices={prices} item="monthly" /> a month or <Price prices={prices} item="yearly" /> a year, GST
        included. Companies in India pay in rupees (UPI, UPI Autopay, cards or netbanking); companies elsewhere pay in US dollars by card. It is paid
        by autopay: Razorpay takes each monthly or yearly payment at the start of the period, by UPI Autopay mandate, card or bank mandate, until you
        cancel. A plan keeps the currency and price it started with. You get an invoice for every payment in your{' '}
        <Link href="/dashboard/company/billing">billing page</Link>.
      </p>

      <h2>Cancelling</h2>
      <p>
        You can cancel at any time from your <Link href="/dashboard/company/verified">Verified plan page</Link>. The plan and badge stay active until the end of the period
        you paid for, and no further payments are taken.
      </p>

      <h2>When we refund</h2>
      <ul>
        <li>You were charged twice for the same period, or charged after you cancelled.</li>
        <li>Our team could not verify your business after your first payment. We refund that payment in full.</li>
        <li>A technical fault on our side stopped the plan from working for most of a paid period.</li>
      </ul>
      <p>We do not refund part of a month after a period has started, or a period in which the plan worked as described.</p>

      <h2>How to ask</h2>
      <p>
        Write to <MailOrContact email={d.supportEmail} /> within 30 days of the payment, with your company name and invoice number. We reply within 3 working days. Approved
        refunds go back the way you paid (card, UPI or bank account) through Razorpay and usually arrive within 5 to 7 working days, depending on your bank.
      </p>
    </LegalPage>
  );
}
