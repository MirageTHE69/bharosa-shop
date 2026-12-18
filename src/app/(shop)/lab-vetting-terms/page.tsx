import type { Metadata } from 'next';
import Link from 'next/link';
import { SUPPORT_EMAIL } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Lab Vetting Terms',
  description: 'How Bharosa Shop samples and lab-tests products, who pays for testing, and what happens when a batch fails.',
  alternates: { canonical: '/lab-vetting-terms' },
};

// Customer-facing summary of the lab-testing terms in the Farmer Supply &
// Quality Agreement. The agreement remains the binding document.
export default function LabVettingTermsPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-serif-display text-3xl font-bold text-[#24291F]">Lab Vetting Terms</h1>
      <p className="mt-2 text-sm text-[#6B7263]">
        How products sold on Bharosa Shop are checked for purity. These terms summarise the lab-testing clauses of our{' '}
        <Link href="/farmer-agreement" className="font-semibold text-[#3F7D46] hover:underline">Farmer Supply &amp; Quality Agreement</Link>,
        which every seller accepts.
      </p>

      <div className="mt-6 space-y-6 rounded-2xl border border-[#E7E0CE] bg-white p-6 text-sm leading-relaxed text-[#6B7263]">
        <section>
          <h2 className="mb-1 font-semibold text-[#24291F]">1. What sellers guarantee</h2>
          <p>
            Every seller warrants that their products are natural and genuine, and free from synthetic chemical fertilisers, toxic pesticides,
            artificial ripening agents (such as calcium carbide), artificial colours and adulteration.
          </p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-[#24291F]">2. Random sampling and testing</h2>
          <p>
            Bharosa Shop may collect random samples from any batch, at any stage, and have them tested in certified or NABL-accredited
            laboratories.
          </p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-[#24291F]">3. Who pays for testing</h2>
          <p>
            If a product passes, Bharosa Shop bears the testing fee. If it fails (traces of chemicals, pesticides, carbide or adulteration are
            found), the seller bears 100% of the testing fee, deducted from their payouts.
          </p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-[#24291F]">4. When a batch fails</h2>
          <p>
            A seller whose product is found to be non-organic, adulterated, chemically treated or fake is removed and blacklisted from the
            platform, and is liable to the penalty and legal action set out in the Farmer Agreement.
          </p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-[#24291F]">5. Batch codes for customers</h2>
          <p>
            Products carry a batch code. Enter it in <strong>Verify Batch</strong> on any page to see the lab details recorded for that batch
            and the seller it came from.
          </p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-[#24291F]">Questions or concerns</h2>
          <p>
            If you have a concern about a product you received, email{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-[#3F7D46] hover:underline">{SUPPORT_EMAIL}</a> with your
            order number and the batch code on the pack.
          </p>
        </section>
      </div>
    </article>
  );
}
