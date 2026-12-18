'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  AlertTriangle,
  FileText,
  Compass,
  Sparkles,
  Luggage,
  Calendar,
  Users,
  CheckSquare,
  Square,
  HeartPulse
} from 'lucide-react';
import { Booking, Adventure, BookingWaiver } from '@/shared/types';
import { getBookingById, getAdventureById, getWaiverByBookingId, submitWaiver } from '@/frontend/data/client';

import { waiverSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
import { nameChars, phoneChars } from '@/frontend/lib/inputFilters';
export default function BookingPreparationPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [adventure, setAdventure] = useState<Adventure | null>(null);
  const [existingWaiver, setExistingWaiver] = useState<BookingWaiver | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'checklist' | 'assembly' | 'waiver'>('checklist');

  // Checklist state
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({
    item_water: true,
    item_headlamp: true,
  });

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

        const [adv, waiver] = await Promise.all([
          b.adventureId ? getAdventureById(b.adventureId) : null,
          getWaiverByBookingId(b.id),
        ]);
        if (adv) setAdventure(adv);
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

  const toggleCheck = (id: string) => {
    setCheckedItems((prev) => ({ ...prev, [id]: !prev[id] }));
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

  const packingSections = [
    {
      title: 'Mandatory trail gear',
      items: [
        { id: 'item_headlamp', label: 'Headlamp with extra batteries (Assault starts before dawn)' },
        { id: 'item_water', label: 'Hydration: 2L to 3L water bladder or insulated bottles' },
        { id: 'item_shoes', label: 'Sturdy trail hiking shoes with grippy lug soles' },
        { id: 'item_poncho', label: 'Rain jacket or heavy-duty outdoor poncho' },
        { id: 'item_whistle', label: 'Emergency rescue whistle (attached to chest strap)' },
      ],
    },
    {
      title: 'Apparel & Layering',
      items: [
        { id: 'item_dryfit', label: 'Moisture-wicking dry-fit base layer shirt (avoid pure cotton)' },
        { id: 'item_fleece', label: 'Thermal fleece or windbreaker jacket for summit ridge chill' },
        { id: 'item_pants', label: 'Breathable trekking pants or leggings' },
        { id: 'item_socks', label: 'Thick wool/hiking socks + 1 dry spare pair' },
        { id: 'item_hat', label: 'Wide-brim trail hat or neck gaiter (buff)' },
      ],
    },
    {
      title: 'Trail Fuel & Essentials',
      items: [
        { id: 'item_trailmix', label: 'High-calorie trail mix, nuts, dates, and chocolate bars' },
        { id: 'item_electrolytes', label: 'Oral rehydration salts / electrolyte powder packets' },
        { id: 'item_trashbag', label: 'Heavy trash bag for Leave-No-Trace (all trash taken back)' },
        { id: 'item_cash', label: 'Small cash bills (₱20, ₱50, ₱100) for local community shower & tips' },
      ],
    },
  ];

  const totalChecklistItems = packingSections.reduce((sum, s) => sum + s.items.length, 0);
  const totalChecked = Object.values(checkedItems).filter(Boolean).length;
  const checklistPct = Math.round((totalChecked / totalChecklistItems) * 100);

  if (loading) {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center font-manrope">
        <div className="text-center">
          <Luggage className="w-8 h-8 text-forest mx-auto mb-3" />
          <p className="text-xs font-semibold text-forest">
            Loading Trip Preparation Hub...
          </p>
        </div>
      </div>
    );
  }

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
          <div className="space-y-6">
            {packingSections.map((section, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-forest/10 p-6 phone:p-4 shadow-sm space-y-3"
              >
                <h3 className="font-display text-base font-semibold text-forest pb-2 border-b border-forest/10">
                  {section.title}
                </h3>
                <div className="space-y-2">
                  {section.items.map((item) => {
                    const isChecked = Boolean(checkedItems[item.id]);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleCheck(item.id)}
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
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── TAB 2: ASSEMBLY & JUMP-OFF LOGISTICS ── */}
        {activeTab === 'assembly' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Assembly Point Card */}
            <div className="bg-white rounded-2xl border border-forest/10 p-6 sm:p-7 phone:p-4 shadow-sm space-y-4">
              <span className="text-xs font-semibold text-clay block">
                Jump-Off Operations
              </span>
              <h3 className="font-display text-xl font-semibold text-forest">
                Assembly &amp; Meetup Point
              </h3>

              <div className="p-4 rounded-2xl bg-sand border border-forest/10 space-y-2 text-xs">
                <div className="flex justify-between phone:gap-4 phone:text-right phone:[&>:first-child]:shrink-0">
                  <span className="text-muted">Meetup Location:</span>
                  <span className="font-semibold text-forest">Greenfield District, Shaw Blvd</span>
                </div>
                <div className="flex justify-between phone:gap-4 phone:text-right phone:[&>:first-child]:shrink-0">
                  <span className="text-muted">Assembly Call Time:</span>
                  <span className="font-semibold text-amber-700">02:00 AM (Departure: 02:30 AM)</span>
                </div>
                <div className="flex justify-between phone:gap-4 phone:text-right phone:[&>:first-child]:shrink-0">
                  <span className="text-muted">Van / Transport:</span>
                  <span className="font-semibold text-forest">Air-Conditioned Van (Included)</span>
                </div>
              </div>

              <p className="text-xs text-forest/75 leading-relaxed">
                Vans leave strictly on schedule to clear DENR registration checkpoints before trail entry opens. Please arrive at least 15 minutes prior to call time.
              </p>

              <div className="pt-2">
                <a
                  href="https://maps.google.com/?q=Greenfield+District+Mandaluyong"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-forest text-white text-xs font-semibold hover:bg-forest-deep transition-colors"
                >
                  <MapPin className="w-4 h-4 text-moss" />
                  Open in Google Maps / Waze
                </a>
              </div>
            </div>

            {/* Lead Coordinator Card */}
            <div className="bg-white rounded-2xl border border-forest/10 p-6 sm:p-7 phone:p-4 shadow-sm space-y-4">
              <span className="text-xs font-semibold text-clay block">
                Your trail guide
              </span>
              <h3 className="font-display text-xl font-semibold text-forest">
                Expedition coordinator
              </h3>

              <div className="flex items-center gap-4 p-4 rounded-2xl bg-sand border border-forest/10">
                <div className="w-12 h-12 rounded-full bg-forest text-white flex items-center justify-center font-display font-semibold text-lg">
                  MS
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-forest">Maria Santos</h4>
                  <p className="text-xs text-muted">Licensed Mountaineering Guide • BNR</p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 mt-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Wilderness first aid certified
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-3 rounded-xl border border-gray-200">
                  <span className="text-muted flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-forest" /> Coordinator Hotline:
                  </span>
                  <a href="tel:09178492831" className="tap font-mono font-semibold text-forest">0917 849 2831</a>
                </div>
              </div>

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
