'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';

// Must match images.remotePatterns in next.config.js.
const OPTIMIZABLE = /^https:\/\/(images\.unsplash\.com|[^/]+\.r2\.dev)\//;
const FALLBACK_COVER = 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800&h=600&fit=crop';
import { Clock, Users, MapPin, ArrowRight, Heart } from 'lucide-react';
import { Adventure, durationText } from '@/shared/types';
import { getSavedAdventureIds, toggleSavedAdventure } from '@/frontend/data/client';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

const difficultyStyles: Record<string, string> = {
  Easy: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Moderate: 'bg-amber-50 text-amber-800 border-amber-200',
  Hard: 'bg-rose-50 text-rose-800 border-rose-200',
};

export default function AdventureCard({ adventure }: { adventure: Adventure }) {
  const router = useRouter();
  const cover = adventure.imageUrl || FALLBACK_COVER;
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
    try {
      const updated = await toggleSavedAdventure(userId, adventure.id);
      const nowSaved = updated.includes(adventure.id);
      setIsSaved(nowSaved);
      if (nowSaved) {
        toast.success('Trip saved', {
          description: adventure.title,
          action: { label: 'View saved', onClick: () => router.push('/saved') },
        });
      } else {
        toast('Removed from saved trips', { description: adventure.title });
      }
    } catch {
      toast.error(rawUser ? 'We couldn’t save that trip. Try again.' : 'Log in to save trips.');
    }
  };

  return (
    <Link
      href={`/adventures/${adventure.id}`}
      className="group block rounded-2xl bg-white border border-forest/10 overflow-hidden shadow-sm transition-colors duration-300"
    >
      {/* Image container */}
      <div className="relative h-56 phone:h-48 overflow-hidden bg-forest/5">
        <Image
          src={cover}
          alt={adventure.title}
          fill
          // Links from other sites skip the optimizer; only hosts in next.config.js remotePatterns can use it.
          unoptimized={!OPTIMIZABLE.test(cover)}
          className="object-cover group-hover:scale-[1.03] transition-transform duration-500"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-60" />

        {/* Featured ribbon */}
        {adventure.featured && (
          <div className="absolute top-3 left-3">
            <span className="text-xs font-manrope font-semibold bg-clay text-white px-3 py-1 rounded-full shadow-sm">
              Featured
            </span>
          </div>
        )}

        {/* Category chip & Save button */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <span className="text-xs font-manrope font-semibold bg-forest/85 text-moss px-3 py-1 rounded-full border border-white/10">
            {adventure.category}
          </span>
          <button
            type="button"
            onClick={handleToggleSave}
            className="w-7 h-7 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-sm transition-transform"
            title={isSaved ? 'Remove from saved' : 'Save expedition'}
            aria-label={isSaved ? 'Remove from saved' : 'Save expedition'}
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                isSaved ? 'text-rose-600 fill-rose-600' : 'text-forest'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6 phone:p-4">
        {/* Difficulty badge & location */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className={`text-xs font-manrope font-semibold px-2.5 py-1 rounded-full border ${diffClass}`}>
            {adventure.difficulty}
          </span>
          {adventure.location && (
            <span className="text-xs text-muted font-manrope flex items-center gap-1 truncate max-w-[150px] phone:max-w-[230px]">
              <MapPin className="w-3.5 h-3.5 text-clay shrink-0" />
              {adventure.location}
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="font-display font-medium text-lg text-forest leading-snug mb-2 group-hover:text-forest-light transition-colors line-clamp-2">
          {adventure.title}
        </h3>

        {/* Meta row */}
        <div className="flex items-center gap-4 text-xs text-muted font-manrope mb-5 phone:mb-3">
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-muted" />
            {durationText(adventure)}
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-muted" />
            Up to {adventure.maxParticipants} joiners
          </span>
        </div>

        {/* Footer: Price + Action */}
        <div className="flex items-center justify-between pt-4 phone:pt-3 border-t border-forest/10">
          <div>
            <div className="text-xs text-muted font-manrope">
              Starting from
            </div>
            <div className="font-display font-semibold text-xl text-forest">
              ₱{adventure.price.toLocaleString()}
            </div>
          </div>
          <div className="w-9 h-9 rounded-full bg-forest flex items-center justify-center text-white group-hover:bg-forest-light  transition-colors shadow-sm">
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>
      </div>
    </Link>
  );
}
