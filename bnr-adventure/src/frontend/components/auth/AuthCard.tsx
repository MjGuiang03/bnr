import Link from 'next/link';

// Shared frame for the small auth pages (forgot / reset password).
export default function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-sand flex items-center justify-center p-4 font-manrope phone:items-start phone:bg-sand-light">
      <div className="w-full max-w-[420px] rounded-2xl bg-sand p-8 shadow-sm border border-forest/15 phone:border-0 phone:bg-transparent phone:p-0 phone:pt-2 phone:shadow-none">
        <div className="flex items-center justify-between pb-6 border-b border-forest/15 mb-6 phone:hidden">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center rounded-full border border-forest/30">
              <span className="h-2.5 w-2.5 rotate-45 rounded-sm bg-clay" />
            </span>
            <span className="font-display text-lg font-semibold text-forest tracking-tight">Biyahe ni Ray</span>
          </Link>
          <Link href="/login" className="text-xs font-semibold text-muted hover:text-forest transition-colors">
            Log in
          </Link>
        </div>
        <h1 className="font-display text-2xl font-medium text-forest">{title}</h1>
        <p className="mt-1 text-sm text-muted">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

export const inputClass =
  'w-full rounded-xl border border-forest/25 bg-white px-4 py-3 text-sm text-ink placeholder:text-muted/50 outline-none focus:border-forest focus:ring-4 focus:ring-forest/10 transition-colors';
export const buttonClass =
  'mt-2 min-h-[48px] flex w-full items-center justify-center rounded-full bg-forest py-3 text-sm font-semibold text-white hover:bg-forest-light disabled:opacity-60 transition-colors';
