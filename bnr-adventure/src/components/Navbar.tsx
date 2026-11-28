'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Mountain } from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('bnr-current-user') || sessionStorage.getItem('user');
    if (storedUser) {
      try { setUser(JSON.parse(storedUser)); } catch (e) {}
    }
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('bnr-current-user');
    sessionStorage.removeItem('user');
    setUser(null);
    router.push('/');
  };

  const navLinks = [
    { href: '/', label: 'Overview' },
    { href: '/adventures', label: 'Expeditions' },
    { href: '/home', label: 'Explorer Portal' },
  ];

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#f4f0e6]/95 backdrop-blur-md shadow-sm border-b border-[#183a2b]/10'
          : 'bg-[#f4f0e6] border-b border-[#183a2b]/10'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-full bg-[#183a2b] flex items-center justify-center shadow-sm group-hover:bg-[#204937] transition-colors">
              <Mountain className="w-4 h-4 text-[#d7dfc8]" />
            </div>
            <span className="font-display font-medium text-base text-[#183a2b] tracking-tight">
              Biyahe Ni Ray
            </span>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 text-sm font-manrope">
            {navLinks.map(({ href, label }) => {
              const isActive = href === '/' ? pathname === '/' : pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                    isActive
                      ? 'bg-[#183a2b] text-white shadow-sm'
                      : 'text-[#183a2b] hover:bg-[#183a2b]/8'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* Auth & Primary Action */}
          <div className="flex items-center gap-3">
            {user ? (
              <>
                {user.role === 'ADMIN' && (
                  <Link
                    href="/admin"
                    className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200 transition-colors"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  href="/my-bookings"
                  className="text-xs font-bold uppercase tracking-wider text-[#183a2b] hover:text-[#204937] hidden sm:inline"
                >
                  My Bookings
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-xs text-rose-700 hover:text-rose-900 font-bold uppercase tracking-wider px-3 py-1 rounded-full hover:bg-rose-50 transition-colors"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden sm:inline text-xs font-bold uppercase tracking-wider text-[#183a2b] hover:text-[#204937] transition-colors px-3 py-1.5"
                >
                  Sign In
                </Link>
                <Link
                  href="/adventures"
                  className="rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider px-5 py-2 hover:bg-[#204937] shadow-sm transition-all"
                >
                  Book Trail
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
