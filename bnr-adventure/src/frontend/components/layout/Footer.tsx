import Link from 'next/link';
import { LegalLink } from '@/frontend/components/legal/LegalModal';
import { Mountain, Phone, Mail, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer id="contact" className="bg-forest-night text-sand/80 border-t border-white/10">
      {/* Top subtle glow bar */}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 pb-12 border-b border-white/10">
          {/* Brand (4 cols) */}
          <div className="lg:col-span-4 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full border border-moss/30 bg-forest flex items-center justify-center">
                <Mountain className="w-5 h-5 text-moss" />
              </div>
              <div>
                <div className="font-display font-medium text-lg text-white leading-tight">
                  Biyahe Ni Ray
                </div>
                <div className="text-xs text-clay font-semibold">
                  Philippine Trail Expeditions
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-sand/65 max-w-sm font-manrope">
              Connecting mindful travelers with authentic Philippine outdoor expeditions —
              certified coordinators, pre-arranged permits, and genuine Leave-No-Trace trail culture.
            </p>

            <div className="flex items-center gap-2.5 pt-1">
              <span className="text-xs font-manrope text-moss/60 font-semibold">Follow Our Trails:</span>
              {['Instagram', 'Facebook', 'YouTube'].map((s) => (
                <span
                  key={s}
                  className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/70 hover:text-white hover:border-moss/50 transition-colors cursor-pointer"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>

          {/* Quick Links (3 cols) */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-manrope font-semibold text-clay mb-5">
              Expedition routes
            </h4>
            <ul className="space-y-3 text-xs font-manrope">
              {[
                { href: '/', label: 'Overview & Philosophy' },
                { href: '/adventures', label: 'All expeditions' },
                { href: '/home', label: 'Member home' },
                { href: '/my-bookings', label: 'My Trail Log' },
                { href: '/support', label: 'Help & Support' },
                { href: '/?auth=login', label: 'Member Sign In' },
              ].map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="text-sand/75 hover:text-moss transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Core Values (2 cols) */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-manrope font-semibold text-clay mb-5">
              Standards
            </h4>
            <ul className="space-y-3 text-xs text-sand/65 font-manrope">
              <li>Leave no trace</li>
              <li>Indigenous support</li>
              <li>Small team pace</li>
              <li>Certified guides</li>
              <li>Safety protocols</li>
            </ul>
          </div>

          {/* Contact (3 cols) */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-manrope font-semibold text-clay mb-5">
              Base camp
            </h4>
            <ul className="space-y-3 text-xs text-sand/70 font-manrope">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-3.5 h-3.5 text-clay shrink-0 mt-0.5" />
                <span>Rizal, Benguet &amp; Puerto Princesa, Palawan</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-3.5 h-3.5 text-clay shrink-0" />
                <span>+63 917 123 4567</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-3.5 h-3.5 text-clay shrink-0" />
                <span>support@biyaheniray.ph</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-manrope text-sand/50">
          <p className="font-display text-sm text-moss">Enough time to look around</p>
          <p className="tracking-wide text-center">
            &copy; {new Date().getFullYear()} Biyahe Ni Ray — Travel &amp; Tours. All rights reserved.
          </p>
          <div className="flex gap-5">
            <LegalLink doc="privacy" className="hover:text-white/80 transition-colors">Privacy</LegalLink>
            <LegalLink doc="terms" className="hover:text-white/80 transition-colors" />
            <span className="hover:text-white/80 transition-colors cursor-pointer">Safety guidelines</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
