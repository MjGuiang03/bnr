'use client';

import { PrepSkeleton } from '@/frontend/components/skeletons/BookingSkeletons';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Phone,
  ShieldCheck,
  AlertTriangle,
  FileText,
  Luggage,
  CheckSquare,
  Square,
  Footprints,
} from 'lucide-react';
import { Adventure, Booking, BookingWaiver } from '@/shared/types';
import {
  getBookingById,
  getWaiverByBookingId,
  submitWaiver,
  getAdventureById,
  getDepartureBatchById,
  getSystemConfig,
} from '@/frontend/data/client';
import { sortPickups } from '@/shared/lib/tripDate';

import { waiverSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
import { nameChars, phoneChars } from '@/frontend/lib/inputFilters';

/** A Google Maps search for a place name, as the admin wrote it. */
const mapsUrl = (place: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

export default function BookingPreparationPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [existingWaiver, setExistingWaiver] = useState<BookingWaiver | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'checklist' | 'assembly' | 'waiver'>('checklist');

  // Trip details the admin sets: gear list, pickup points and jump-off on the trip,
  // the coordinator on the departure, the hotline in Settings.
  const [adventure, setAdventure] = useState<Adventure | null>(null);
  const [coordinatorName, setCoordinatorName] = useState('');
  const [hotline, setHotline] = useState('');

  // Checklist ticks, kept on this device for each booking.
  const packKey = `bnr-packing-${params.id}`;
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      setCheckedItems(JSON.parse(localStorage.getItem(packKey) || '{}'));
    } catch {
      setCheckedItems({});
    }
  }, [packKey]);

  // Waiver form state
  const [participantName, setParticipantName] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [relationship, setRelationship] = useState('Parent');
  const [medicalConditions, setMedicalConditions] = useState('');
  const [allergies, setAllergies] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const v = useFormValidation(waiverSchema, {
    participantName,
    emergencyContactName: emergencyName,
    emergencyContactPhone: emergencyPhone,
    relationship,
    medicalConditions,
    allergies,
  });
  const [isSubmittingWaiver, setIsSubmittingWaiver] = useState(false);
  const [waiverSuccessMessage, setWaiverSuccessMessage] = useState(false);
  const [waiverError, setWaiverError] = useState<string | null>(null);

  useEffect(() => {
    const userStr = localStorage.getItem('bnr-current-user');
    if (!userStr) {
      router.push(`/login?next=/bookings/${params.id}/prep`);
      return;
    }
    const currentUser = JSON.parse(userStr);

    if (!params?.id) return;

    getBookingById(params.id)
      .then(async (b) => {
        if (!b) return null;
        setBooking(b);
        if (b.participantNames && b.participantNames.length > 0) {
          setParticipantName(b.participantNames[0]);
        } else {
          setParticipantName(currentUser.name || '');
        }

        const [waiver, adv, batch, config] = await Promise.all([
          getWaiverByBookingId(b.id),
          getAdventureById(b.adventureId).catch(() => null),
          b.batchId ? getDepartureBatchById(b.batchId).catch(() => null) : null,
          getSystemConfig().catch(() => null),
        ]);
        setAdventure(adv);
        setCoordinatorName(batch?.coordinatorName || '');
        setHotline(config?.emergencyHotline || '');
        if (waiver) {
          setExistingWaiver(waiver);
          setEmergencyName(waiver.emergencyContactName);
          setEmergencyPhone(waiver.emergencyContactPhone);
          setRelationship(waiver.relationship);
          setMedicalConditions(waiver.medicalConditions || '');
          setAllergies(waiver.allergies || '');
        }
      })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, [params.id, router]);

  const toggleCheck = (item: string) => {
    const next = { ...checkedItems, [item]: !checkedItems[item] };
    setCheckedItems(next);
    try {
      localStorage.setItem(packKey, JSON.stringify(next));
    } catch {
      // Private mode or full storage: ticks still work until the page is left.
    }
  };

  const handleWaiverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!v.submit()) return;
    if (!agreedToTerms && !existingWaiver) {
      setWaiverError('Tick the box to agree to the safety terms.');
      return;
    }

    setWaiverError(null);
    setIsSubmittingWaiver(true);
    try {
      const userStr = localStorage.getItem('bnr-current-user');
      const currentUser = userStr ? JSON.parse(userStr) : null;

      const newWaiver = await submitWaiver({
        bookingId: params.id,
        userId: currentUser?.id || booking?.userId || 'unknown',
        participantName,
        emergencyContactName: emergencyName,
        emergencyContactPhone: emergencyPhone,
        relationship,
        medicalConditions: medicalConditions.trim() || 'None',
        allergies: allergies.trim() || 'None',
      });

      // API sync
      try {
        await fetch(`/api/bookings/${params.id}/waiver`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newWaiver),
        });
      } catch (err) {}

      setExistingWaiver(newWaiver);
      setWaiverSuccessMessage(true);
      setTimeout(() => setWaiverSuccessMessage(false), 5000);
    } catch (e) {
      console.error(e);
      setWaiverError(ruleOrFriendlyError(e, 'Couldn’t save your waiver. Check your connection and try again.'));
    } finally {
      setIsSubmittingWaiver(false);
    }
  };

  const gear = adventure?.requirements ?? [];
  const pickups = sortPickups(adventure?.pickupPoints ?? []);
  const jumpOff = adventure?.jumpOff?.place ? adventure.jumpOff : null;
  const totalChecklistItems = gear.length;
  const totalChecked = gear.filter((item) => checkedItems[item]).length;
  const checklistPct = totalChecklistItems ? Math.round((totalChecked / totalChecklistItems) * 100) : 0;

  if (loading) return <PrepSkeleton />;

  return (
    <div className="min-h-screen bg-sand font-manrope text-forest py-8 px-4 sm:px-6 lg:px-8 phone:px-4 phone:py-4">
      <div className="max-w-4xl mx-auto space-y-6 phone:space-y-6">
        {/* Navigation Top */}
        <div className="phone:hidden flex items-center justify-between">
          <Link
            href={`/bookings/${params.id}`}
            className="inline-flex items-center gap-2 text-xs font-semibold text-forest/70 hover:text-forest transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Voucher
          </Link>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest/10 text-xs font-semibold text-forest">
            <ShieldCheck className="w-4 h-4 text-emerald-800" /> Expedition readiness guide
          </div>
        </div>

        {/* Hero Header */}
        <div className="bg-sand-light border border-forest/15 rounded-2xl p-6 sm:p-8 phone:p-4 shadow-sm">
          <span className="text-xs font-semibold text-clay block mb-1">
            Pre-Departure Readiness
          </span>
          <h1 className="text-2xl sm:text-3xl font-display font-semibold text-forest">
            {booking?.adventureTitle || 'Expedition preparation hub'}
          </h1>
          <p className="text-xs sm:text-sm text-forest/70 mt-1">
            Scheduled Date: {booking?.date ? new Date(booking.date).toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : 'Upcoming'}
          </p>

          {/* Progress Strip */}
          <div className="mt-6 pt-5 phone:mt-4 phone:pt-4 border-t border-forest/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {totalChecklistItems > 0 ? (
              <div className="space-y-1">
                <span className="text-xs font-semibold text-forest">
                  Gear Preparation Progress: {totalChecked} of {totalChecklistItems} items ({checklistPct}%)
                </span>
                <div className="w-64 phone:w-full bg-sand h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-forest rounded-full transition-colors duration-300"
                    style={{ width: `${checklistPct}%` }}
                  />
                </div>
              </div>
            ) : (
              <span className="text-xs text-muted">No gear list posted for this trip yet.</span>
            )}

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">Safety Waiver:</span>
              {existingWaiver ? (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Signed &amp; Logged
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-300 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Signature required
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="chip-row flex gap-2 border-b border-forest/15 pb-2">
          {[
            { id: 'checklist', label: 'Packing checklist', icon: Luggage },
            { id: 'assembly', label: 'Assembly & Jump-Off', icon: MapPin },
            { id: 'waiver', label: 'Digital safety waiver', icon: FileText },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              className={`px-4 py-2.5 rounded-2xl flex items-center gap-2 text-xs font-semibold transition-colors ${
                activeTab === id
                  ? 'bg-forest text-white shadow-sm'
                  : 'bg-white border border-forest/10 text-muted hover:text-forest'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* ── TAB 1: CHECKLIST ── */}
        {activeTab === 'checklist' && (
          <div className="bg-white rounded-2xl border border-forest/10 p-6 phone:p-4 shadow-sm space-y-3">
            <h3 className="font-display text-base font-semibold text-forest pb-2 border-b border-forest/10">
              What to bring
            </h3>
            {gear.length > 0 ? (
              <div className="space-y-2">
                {gear.map((item, i) => {
                  const isChecked = Boolean(checkedItems[item]);
                  return (
                    <button
                      key={`${i}:${item}`}
                      type="button"
                      aria-pressed={isChecked}
                      onClick={() => toggleCheck(item)}
                      className={`w-full p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-colors ${
                        isChecked
                          ? 'bg-sand/60 border-forest/20 text-forest'
                          : 'bg-white border-gray-200 text-muted hover:border-forest/30'
                      }`}
                    >
                      {isChecked ? (
                        <CheckSquare className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
                      )}
                      <span className={`text-xs phone:text-sm font-medium leading-relaxed ${isChecked ? 'line-through opacity-75' : ''}`}>
                        {item}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-muted">The gear list for this trip isn’t posted yet. Check back closer to the trip.</p>
            )}
          </div>
        )}

        {/* ── TAB 2: ASSEMBLY & JUMP-OFF LOGISTICS ── */}
        {activeTab === 'assembly' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Pickup points */}
            <div className="bg-white rounded-2xl border border-forest/10 p-6 sm:p-7 phone:p-4 shadow-sm space-y-4">
              <span className="text-xs font-semibold text-clay block">Assembly</span>
              <h3 className="font-display text-xl font-semibold text-forest">
                {pickups.length > 1 ? 'Pickup points' : 'Pickup point'}
              </h3>
              {pickups.length > 0 ? (
                <ul className="space-y-3">
                  {pickups.map((pt, i) => (
                    <li key={i} className="p-4 rounded-2xl bg-sand border border-forest/10 space-y-1.5 text-xs">
                      <div className="flex justify-between gap-4">
                        <span className="font-semibold text-forest">{pt.place}</span>
                        {pt.time && <span className="shrink-0 font-semibold text-amber-700">{pt.time}</span>}
                      </div>
                      {pt.notes && <p className="text-forest/75 leading-relaxed">{pt.notes}</p>}
                      <a
                        href={mapsUrl(pt.place)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tap inline-flex items-center gap-1.5 font-semibold text-forest hover:text-clay"
                      >
                        <MapPin className="w-3.5 h-3.5" /> Open in Google Maps
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted">Pickup points for this trip aren’t posted yet. Check back closer to the trip.</p>
              )}
            </div>

            {/* Jump-off */}
            <div className="bg-white rounded-2xl border border-forest/10 p-6 sm:p-7 phone:p-4 shadow-sm space-y-4">
              <span className="text-xs font-semibold text-clay block">Trailhead</span>
              <h3 className="font-display text-xl font-semibold text-forest">Jump-off</h3>
              {jumpOff ? (
                <div className="p-4 rounded-2xl bg-sand border border-forest/10 space-y-1.5 text-xs">
                  <div className="flex justify-between gap-4">
                    <span className="flex items-start gap-1.5 font-semibold text-forest">
                      <Footprints className="w-3.5 h-3.5 shrink-0 mt-px" /> {jumpOff.place}
                    </span>
                    {jumpOff.time && <span className="shrink-0 font-semibold text-amber-700">{jumpOff.time}</span>}
                  </div>
                  {jumpOff.notes && <p className="whitespace-pre-line text-forest/75 leading-relaxed">{jumpOff.notes}</p>}
                  <a
                    href={mapsUrl(jumpOff.place!)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tap inline-flex items-center gap-1.5 font-semibold text-forest hover:text-clay"
                  >
                    <MapPin className="w-3.5 h-3.5" /> Open in Google Maps
                  </a>
                </div>
              ) : (
                <p className="text-xs text-muted">Jump-off details for this trip aren’t posted yet. Check back closer to the trip.</p>
              )}
            </div>

            {/* Coordinator and hotline */}
            <div className="md:col-span-2 bg-white rounded-2xl border border-forest/10 p-6 sm:p-7 phone:p-4 shadow-sm space-y-4">
              <span className="text-xs font-semibold text-clay block">
                Your trail guide
              </span>
              <h3 className="font-display text-xl font-semibold text-forest">
                Expedition coordinator
              </h3>

              {coordinatorName && (
                <div className="flex items-center gap-4 p-4 rounded-2xl bg-sand border border-forest/10">
                  <div className="w-12 h-12 shrink-0 rounded-full bg-forest text-white flex items-center justify-center font-display font-semibold text-lg">
                    {initials(coordinatorName)}
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-forest">{coordinatorName}</h4>
                    <p className="text-xs text-muted">Leads this departure</p>
                  </div>
                </div>
              )}

              {hotline && (
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-gray-200">
                    <span className="text-muted flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-forest" /> Trail emergency hotline:
                    </span>
                    <a href={`tel:${hotline.replace(/[^\d+]/g, '')}`} className="tap font-mono font-semibold text-forest">{hotline}</a>
                  </div>
                </div>
              )}

              <p className="text-xs text-muted">
                A Viber / WhatsApp coordination group will be activated 48 hours prior to jump-off.
              </p>
            </div>
          </div>
        )}

        {/* ── TAB 3: DIGITAL SAFETY & HEALTH WAIVER ── */}
        {activeTab === 'waiver' && (
          <div className="bg-white rounded-2xl border border-forest/10 p-6 sm:p-8 phone:p-4 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-forest/10 mb-6 phone:mb-4 phone:flex-col phone:items-start phone:gap-2">
              <div>
                <span className="text-xs font-semibold text-clay block">
                  Mandatory Legal &amp; Medical Form
                </span>
                <h3 className="font-display text-xl font-semibold text-forest">
                  Digital Liability &amp; Medical Waiver
                </h3>
              </div>
              {existingWaiver && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Signed on {new Date(existingWaiver.signedAt).toLocaleDateString()}
                </span>
              )}
            </div>

            {waiverSuccessMessage && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold mb-6 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                Your safety waiver has been signed and logged to the park manifest!
              </div>
            )}

            <form onSubmit={handleWaiverSubmit} noValidate className="space-y-5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-forest/75 block mb-1">
                    Participant Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={participantName}
                    maxLength={80}
                    {...v.field('participantName')}
                    onChange={(e) => setParticipantName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-white font-semibold text-forest focus:outline-none focus:ring-2 focus:ring-forest"
                  />
                  <FieldError {...v.errorProps('participantName')} />
                </div>

                <div>
                  <label className="font-semibold text-forest/75 block mb-1">
                    Emergency Contact Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Maria Cruz"
                    value={emergencyName}
                    maxLength={80}
                    {...v.field('emergencyContactName')}
                    onChange={(e) => setEmergencyName(nameChars(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-white text-forest focus:outline-none focus:ring-2 focus:ring-forest"
                  />
                  <FieldError {...v.errorProps('emergencyContactName')} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-forest/75 block mb-1">
                    Emergency Contact Phone Number *
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="off"
                    required
                    placeholder="e.g. 0917 555 4321"
                    value={emergencyPhone}
                    maxLength={20}
                    {...v.field('emergencyContactPhone')}
                    onChange={(e) => setEmergencyPhone(phoneChars(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-white text-forest focus:outline-none focus:ring-2 focus:ring-forest"
                  />
                  <FieldError {...v.errorProps('emergencyContactPhone')} />
                </div>

                <div>
                  <label className="font-semibold text-forest/75 block mb-1">
                    Relationship to Participant *
                  </label>
                  <select
                    value={relationship}
                    {...v.field('relationship')}
                    onChange={(e) => setRelationship(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-white text-forest focus:outline-none"
                  >
                    <option value="Parent">Parent</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Sibling">Sibling</option>
                    <option value="Friend">Friend / Colleague</option>
                    <option value="Guardian">Guardian</option>
                  </select>
                  <FieldError {...v.errorProps('relationship')} />
                </div>
              </div>

              {/* Medical Information */}
              <div className="pt-2 border-t border-forest/10 space-y-4">
                <span className="text-xs font-semibold text-clay block">
                  Medical Disclosures for Guide Safety
                </span>

                <div>
                  <label className="font-semibold text-forest/75 block mb-1">
                    Existing Medical Conditions (Asthma, Hypertension, Heart Issues, Recent Surgeries)
                  </label>
                  <input
                    type="text"
                    placeholder="State 'None' or describe (e.g. Exercise asthma, bringing Ventolin inhaler)"
                    value={medicalConditions}
                    maxLength={1000}
                    {...v.field('medicalConditions')}
                    onChange={(e) => setMedicalConditions(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-white text-forest focus:outline-none"
                  />
                  <FieldError {...v.errorProps('medicalConditions')} />
                </div>

                <div>
                  <label className="font-semibold text-forest/75 block mb-1">
                    Known Allergies (Food, Bee/Wasp Stings, Medications)
                  </label>
                  <input
                    type="text"
                    placeholder="State 'None' or describe (e.g. Peanut allergy, Seafood allergy)"
                    value={allergies}
                    maxLength={1000}
                    {...v.field('allergies')}
                    onChange={(e) => setAllergies(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-white text-forest focus:outline-none"
                  />
                  <FieldError {...v.errorProps('allergies')} />
                </div>
              </div>

              {/* Legal Acknowledgment */}
              <div className="p-4 rounded-2xl bg-sand border border-forest/10 text-xs text-forest/80 leading-relaxed space-y-2">
                <p>
                  <strong>Acknowledgment of Outdoor Risks:</strong> I acknowledge that mountain hiking, cave exploration, and eco-tourism involve inherent physical risks (steep terrain, changing weather, altitude, wildlife). I confirm that I am physically fit to participate and agree to follow all safety commands given by BNR Trail Coordinators and DENR Park Rangers.
                </p>
                <label className="flex items-center gap-2 pt-2 cursor-pointer font-semibold text-forest">
                  <input
                    type="checkbox"
                    required
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                    className="w-4 h-4 rounded text-forest focus:ring-forest"
                  />
                  <span>I agree to the terms, assume inherent risk, and certify my statements are true.</span>
                </label>
              </div>

              {waiverError && (
                <p role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">{waiverError}</p>
              )}

              <div className="action-bar">
              <button
                type="submit"
                disabled={isSubmittingWaiver}
                className="w-full py-3.5 rounded-full bg-forest hover:bg-forest-deep text-white font-semibold text-xs transition-colors shadow-sm disabled:opacity-50"
              >
                {isSubmittingWaiver
                  ? 'Saving digital waiver…'
                  : existingWaiver
                  ? 'Update digital safety waiver'
                  : 'Submit & Sign Digital Safety Waiver'}
              </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
