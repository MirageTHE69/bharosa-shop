import { connectDB } from '@/lib/db/connect';
import { NewsletterSubscriber } from '@/lib/db/models/NewsletterSubscriber';

export const dynamic = 'force-dynamic';

export default async function AdminSubscribersPage() {
  await connectDB();
  const subscribers = await NewsletterSubscriber.find().sort({ createdAt: -1 }).limit(1000).lean();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif-display text-2xl font-bold text-[#24291F]">Newsletter</h1>
        <p className="text-sm text-[#6B7263] mt-1">
          {subscribers.length} {subscribers.length === 1 ? 'person has' : 'people have'} joined from the website footer.
        </p>
      </div>

      {subscribers.length === 0 ? (
        <p className="bg-white rounded-3xl p-8 text-center text-sm text-[#6B7263] shadow-sm">No sign-ups yet.</p>
      ) : (
        <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[#6B7263] border-b border-[#E7E0CE]">
                <th className="px-5 py-3 font-semibold">Email</th>
                <th className="px-5 py-3 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map((s) => (
                <tr key={String(s._id)} className="border-b border-[#F0EADB] last:border-0">
                  <td className="px-5 py-2.5 text-[#24291F]">{s.email}</td>
                  <td className="px-5 py-2.5 text-[#6B7263]">
                    {new Date(s.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
