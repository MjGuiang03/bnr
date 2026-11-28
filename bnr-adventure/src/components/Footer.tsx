import Link from 'next/link';
import { Mountain, Phone, Mail, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer id="contact" className="bg-[#14251c] text-[#f4f0e6]/80 border-t border-white/10">
      {/* Top subtle glow bar */}
      <div className="h-1 bg-gradient-to-r from-transparent via-[#d7dfc8]/40 to-transparent" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 pb-12 border-b border-white/10">
          {/* Brand (4 cols) */}
          <div className="lg:col-span-4 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full border border-[#d7dfc8]/30 bg-[#183a2b] flex items-center justify-center">
                <Mountain className="w-5 h-5 text-[#d7dfc8]" />
              </div>
              <div>
                <div className="font-display font-medium text-lg text-white leading-tight">
                  Biyahe Ni Ray
                </div>
                <div className="text-[10px] tracking-widest uppercase text-[#c56a43] font-bold">
                  Philippine Trail Expeditions
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#f4f0e6]/65 max-w-sm font-manrope">
              Connecting mindful travelers with authentic Philippine outdoor expeditions —
              certified coordinators, pre-arranged permits, and genuine Leave-No-Trace trail culture.
            </p>

            <div className="flex items-center gap-2.5 pt-1">
              <span className="text-[11px] font-manrope text-[#d7dfc8]/60 uppercase tracking-widest font-bold">Follow Our Trails:</span>
              {['Instagram', 'Facebook', 'YouTube'].map((s) => (
                <span
                  key={s}
                  className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/70 hover:text-white hover:border-[#d7dfc8]/50 transition-colors cursor-pointer"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>

          {/* Quick Links (3 cols) */}
          <div className="lg:col-span-3">
            <h4 className="text-[10px] tracking-[0.2em] uppercase font-manrope font-bold text-[#c56a43] mb-5">
              Expedition Routes
            </h4>
            <ul className="space-y-3 text-xs font-manrope">
              {[
                { href: '/', label: 'Overview & Philosophy' },
                { href: '/adventures', label: 'All Expeditions' },
                { href: '/home', label: 'Explorer Portal' },
                { href: '/my-bookings', label: 'My Trail Log' },
                { href: '/support', label: 'Help & Support' },
                { href: '/login', label: 'Member Sign In' },
              ].map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="text-[#f4f0e6]/75 hover:text-[#d7dfc8] transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Core Values (2 cols) */}
          <div className="lg:col-span-2">
            <h4 className="text-[10px] tracking-[0.2em] uppercase font-manrope font-bold text-[#c56a43] mb-5">
              Standards
            </h4>
            <ul className="space-y-3 text-xs text-[#f4f0e6]/65 font-manrope">
              <li>Leave No Trace</li>
              <li>Indigenous Support</li>
              <li>Small Team Pace</li>
              <li>Certified Guides</li>
              <li>Safety Protocols</li>
            </ul>
          </div>

          {/* Contact (3 cols) */}
          <div className="lg:col-span-3">
            <h4 className="text-[10px] tracking-[0.2em] uppercase font-manrope font-bold text-[#c56a43] mb-5">
              Base Camp
            </h4>
            <ul className="space-y-3 text-xs text-[#f4f0e6]/70 font-manrope">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-3.5 h-3.5 text-[#c56a43] shrink-0 mt-0.5" />
                <span>Rizal, Benguet &amp; Puerto Princesa, Palawan</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-3.5 h-3.5 text-[#c56a43] shrink-0" />
                <span>+63 917 123 4567</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-3.5 h-3.5 text-[#c56a43] shrink-0" />
                <span>support@biyaheniray.ph</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-manrope text-[#f4f0e6]/50">
          <p className="font-display text-sm text-[#d7dfc8]">Enough time to look around. ♡</p>
          <p className="tracking-wide text-center">
            &copy; {new Date().getFullYear()} Biyahe Ni Ray — Travel &amp; Tours. All rights reserved.
          </p>
          <div className="flex gap-5">
            <span className="hover:text-white/80 transition-colors cursor-pointer">Privacy</span>
            <span className="hover:text-white/80 transition-colors cursor-pointer">Terms of Service</span>
            <span className="hover:text-white/80 transition-colors cursor-pointer">Safety Guidelines</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
