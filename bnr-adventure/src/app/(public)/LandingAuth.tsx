'use client';

// The landing page's only interactive part: the login and sign-up panel, and the buttons that open it.
// The rest of the page is rendered on the server (page.tsx). The panel's code loads on first use: when
// a visitor points at or tabs to one of these buttons, or arrives with ?auth=login|signup.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getCurrentUser } from '@/frontend/data/client';
import { safeNext } from '@/frontend/lib/safeNext';

const loadAuthModal = () => import('@/frontend/components/auth/AuthModal');
const AuthModal = dynamic(loadAuthModal);

type Mode = 'login' | 'signup';
interface LandingAuthApi {
  /** Opens the panel. `next` is where to go after logging in (e.g. the trip whose "Book now" was clicked). */
  open: (mode: Mode, next?: string | null) => void;
  /** Mounts the closed panel, so its code is ready and the first opening slides in. */
  prepare: () => void;
}

const LandingAuthContext = createContext<LandingAuthApi | null>(null);

function useLandingAuth() {
  const api = useContext(LandingAuthContext);
  if (!api) throw new Error('Wrap the landing page in <LandingAuthProvider>.');
  return api;
}

export function LandingAuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [wanted, setWanted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('login');
  const [afterAuth, setAfterAuth] = useState<string | null>(null);

  const prepare = useCallback(() => setWanted(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const open = useCallback((nextMode: Mode, next: string | null = null) => {
    setWanted(true);
    setMode(nextMode);
    setAfterAuth(next);
    setIsOpen(true);
  }, []);

  useEffect(() => {
    // src/proxy.ts sends signed-in users on before this page loads. Going Back after logging in
    // here shows the browser's copy of the page without asking the server, so check once more.
    const user = getCurrentUser();
    if (user?.id) {
      router.replace(user.role === 'ADMIN' ? '/admin' : '/home');
      return;
    }
    // /login, /register and signed-out member pages land here as /?auth=login&next=/my-bookings.
    const params = new URLSearchParams(window.location.search);
    const auth = params.get('auth');
    if (auth !== 'login' && auth !== 'signup') return;
    const next = safeNext(params.get('next'));
    window.history.replaceState(null, '', window.location.pathname);
    // Opens once the panel's code is here (if loading fails, the panel shows that itself).
    const show = () => open(auth, next);
    void loadAuthModal().then(show, show);
  }, [open, router]);

  const api = useMemo(() => ({ open, prepare }), [open, prepare]);

  return (
    <LandingAuthContext.Provider value={api}>
      {children}
      {wanted && (
        <AuthModal
          isOpen={isOpen}
          onClose={close}
          initialMode={mode}
          onSuccess={(user) => router.push(user?.role === 'ADMIN' ? '/admin' : afterAuth || '/home')}
        />
      )}
    </LandingAuthContext.Provider>
  );
}

/** A button that opens the login or sign-up panel. */
export function AuthButton({
  mode,
  next = null,
  className,
  children,
}: {
  mode: Mode;
  next?: string | null;
  className?: string;
  children: React.ReactNode;
}) {
  const { open, prepare } = useLandingAuth();
  return (
    <button type="button" onClick={() => open(mode, next)} onPointerEnter={prepare} onFocus={prepare} className={className}>
      {children}
    </button>
  );
}

/**
 * A link to a member page. Visitors are not signed in (signed-in users never see this page, see
 * src/proxy.ts), so a click opens the login panel and goes to the page after logging in.
 */
export function MemberLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const { open, prepare } = useLandingAuth();
  return (
    <Link
      href={href}
      prefetch={false}
      onClick={(e) => {
        e.preventDefault();
        open('login', href);
      }}
      onPointerEnter={prepare}
      onFocus={prepare}
      className={className}
    >
      {children}
    </Link>
  );
}
