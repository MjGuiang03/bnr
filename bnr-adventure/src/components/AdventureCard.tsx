'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Clock, Users, MapPin, ArrowRight, Heart } from 'lucide-react';
import { Adventure } from '@/types';
import { getSavedAdventureIds, toggleSavedAdventure } from '@/lib/db';

const difficultyStyles: Record<string, string> = {
  Easy: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Moderate: 'bg-amber-50 text-amber-800 border-amber-200',
  Hard: 'bg-rose-50 text-rose-800 border-rose-200',
};

export default function AdventureCard({ adventure }: { adventure: Adventure }) {
  const diffClass = difficultyStyles[adventure.difficulty] || 'bg-gray-50 text-gray-800 border-gray-200';
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    try {
      const rawUser = localStorage.getItem('bnr-current-user');
      if (rawUser) {
        const user = JSON.parse(rawUser);
        getSavedAdventureIds(user.id).then((ids) => {
          setIsSaved(ids.includes(adventure.id));
        });
      }
    } catch {
      // ignore
    }
  }, [adventure.id]);

  const handleToggleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const rawUser = localStorage.getItem('bnr-current-user');
    const userId = rawUser ? JSON.parse(rawUser).id : 'guest';
    const updated = await toggleSavedAdventure(userId, adventure.id);
    setIsSaved(updated.includes(adventure.id));
  };

  return (
    <Link
      href={`/adventures/${adventure.id}`}
      className="group block rounded-[28px] bg-white border border-[#183a2b]/10 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
    >
      {/* Image container */}
      <div className="relative h-56 overflow-hidden bg-[#183a2b]/5">
        <Image
          src={adventure.imageUrl || 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800&h=600&fit=crop'}
          alt={adventure.title}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-60" />

        {/* Featured ribbon */}
        {adventure.featured && (
          <div className="absolute top-3 left-3">
            <span className="text-[10px] tracking-wider uppercase font-manrope font-bold bg-[#c56a43] text-white px-3 py-1 rounded-full shadow-sm">
              Featured
            </span>
          </div>
        )}

        {/* Category chip & Save button */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <span className="text-[10px] tracking-wider uppercase font-manrope font-bold bg-[#183a2b]/85 text-[#d7dfc8] px-3 py-1 rounded-full backdrop-blur-md border border-white/10">
            {adventure.category}
          </span>
          <button
            type="button"
            onClick={handleToggleSave}
            className="w-7 h-7 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-sm transition-transform hover:scale-105"
            title={isSaved ? 'Remove from saved' : 'Save expedition'}
            aria-label={isSaved ? 'Remove from saved' : 'Save expedition'}
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                isSaved ? 'text-rose-600 fill-rose-600' : 'text-[#183a2b]'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6">
        {/* Difficulty badge & location */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className={`text-[10px] tracking-wider uppercase font-manrope font-bold px-2.5 py-1 rounded-full border ${diffClass}`}>
            {adventure.difficulty}
          </span>
          {adventure.location && (
            <span className="text-xs text-[#667068] font-manrope flex items-center gap-1 truncate max-w-[150px]">
              <MapPin className="w-3.5 h-3.5 text-[#c56a43] shrink-0" />
              {adventure.location}
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="font-display font-medium text-lg text-[#183a2b] leading-snug mb-2 group-hover:text-[#285740] transition-colors line-clamp-2">
          {adventure.title}
        </h3>

        {/* Meta row */}
        <div className="flex items-center gap-4 text-xs text-[#667068] font-manrope mb-5">
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#667068]" />
            {Math.round(adventure.duration / 60)} hrs
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#667068]" />
            Up to {adventure.maxParticipants} joiners
          </span>
        </div>

        {/* Footer: Price + Action */}
        <div className="flex items-center justify-between pt-4 border-t border-[#183a2b]/10">
          <div>
            <div className="text-[10px] text-[#667068] font-manrope uppercase tracking-wider">
              Starting from
            </div>
            <div className="font-display font-bold text-xl text-[#183a2b]">
              ₱{adventure.price.toLocaleString()}
            </div>
          </div>
          <div className="w-9 h-9 rounded-full bg-[#183a2b] flex items-center justify-center text-white group-hover:bg-[#285740] group-hover:scale-105 transition-all shadow-sm">
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>
      </div>
    </Link>
  );
}
