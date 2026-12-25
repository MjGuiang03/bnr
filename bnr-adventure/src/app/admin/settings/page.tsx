'use client';

import { AdminSettingsSkeleton } from '@/frontend/components/skeletons/AdminSkeletons';

import { useState } from 'react';
import {
  Save,
  CheckCircle2,
  Smartphone,
  ShieldCheck,
  Phone,
  QrCode,
} from 'lucide-react';
import { updateSystemConfig } from '@/frontend/data/client';
import { useRpc } from '@/frontend/data/hooks';
import LoadError from '@/frontend/components/admin/LoadError';
import { SystemConfig, PaymentMethod } from '@/shared/types';
import { systemConfigSchema, MAX_DATA_IMAGE_CHARS } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { friendlyError, ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
import { nameChars, phoneChars, digitChars } from '@/frontend/lib/inputFilters';

const QR_FIELDS: { field: keyof SystemConfig; label: string }[] = [
  { field: 'gcashQrUrl', label: 'GCash' },
  { field: 'mayaQrUrl', label: 'Maya' },
  { field: 'bdoQrUrl', label: 'BDO' },
  { field: 'bpiQrUrl', label: 'BPI' },
];

const PAYMENT_METHOD_OPTIONS: { id: PaymentMethod; label: string }[] = [
  { id: 'gcash', label: 'GCash' },
  { id: 'maya', label: 'Maya' },
  { id: 'bdo', label: 'BDO' },
  { id: 'bpi', label: 'BPI' },
];

export default function AdminPlatformSettingsPage() {
  // The form starts from this visit's read, not from the cache: a cached copy can be older than another
  // admin's save, and saving it would undo their change. Not read again on focus: the form keeps its own draft.
  const { data: saved, error, isValidating, mutate } = useRpc('getSystemConfig', [], { revalidateOnFocus: false });
  const [started, setStarted] = useState(false);
  if (!started && saved && !isValidating) setStarted(true);

  if (!started || !saved) {
    if (!error || isValidating) return <AdminSettingsSkeleton />;
    return (
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 phone:px-4 phone:py-3 font-manrope">
        <LoadError message={friendlyError(error, 'We couldn’t load the settings.')} onRetry={() => void mutate()} retrying={isValidating} />
      </main>
    );
  }
  // The saved settings go into the cache, for the next visit and the other pages that read them.
  return <SettingsForm initial={saved} onSaved={(updated) => void mutate(updated, { revalidate: false })} />;
}

function SettingsForm({ initial, onSaved }: { initial: SystemConfig; onSaved: (updated: SystemConfig) => void }) {
  const [config, setConfig] = useState<SystemConfig>(initial);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const v = useFormValidation(systemConfigSchema, config);

  const handleChange = (field: keyof SystemConfig, value: string | number) => {
    setConfig((prev) => ({ ...prev, [field]: value }));
  };

  const toggleMethod = (id: PaymentMethod) => {
    setConfig((prev) => {
      const current = prev.enabledPaymentMethods ?? ['gcash'];
      const next = current.includes(id) ? current.filter((m) => m !== id) : [...current, id];
      return { ...prev, enabledPaymentMethods: next };
    });
    v.touch('enabledPaymentMethods');
  };

  const [uploadingQr, setUploadingQr] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);

  // Upload to R2 when configured; otherwise store the image inline in settings.
  const handleQrUpload = async (field: keyof SystemConfig, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setQrError(null);
    if (!file.type.startsWith('image/')) return setQrError('Upload a PNG or JPG image of the QR code.');
    if (file.size > 5 * 1024 * 1024) return setQrError('QR image must be under 5 MB.');

    setUploadingQr(field);
    try {
      const presign = await fetch('/api/media/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: `${field}-${file.name}`, contentType: file.type, folder: 'qr', size: file.size }),
      });
      if (presign.ok) {
        const data = await presign.json();
        const put = await fetch(data.uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
        if (put.ok) {
          handleChange(field, data.publicUrl);
          v.touch(field);
          return;
        }
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result as string);
        r.onerror = reject;
        r.readAsDataURL(file);
      });
      if (dataUrl.length > MAX_DATA_IMAGE_CHARS) {
        setQrError('Photo storage (R2) is not set up yet, so QR images must be under 2 MB. Crop or compress the image and try again.');
        return;
      }
      handleChange(field, dataUrl);
      v.touch(field);
    } catch {
      setQrError('Couldn’t read that image. Try another file.');
    } finally {
      setUploadingQr(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    if (!v.submit()) {
      setSaveError('Some settings need fixing. Check the fields marked in red.');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateSystemConfig(config);
      setConfig(updated);
      onSaved(updated);

      // The server writes the audit entry (updateSystemConfig in src/app/api/rpc/route.ts).

      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 4000);
    } catch (err) {
      setSaveError(ruleOrFriendlyError(err, 'Could not save the settings. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:py-3 phone:space-y-4 font-manrope">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 phone:hidden">
        <div>
          <h1 className="font-display text-2xl font-medium text-forest tracking-tight">
            Settings
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Payment accounts joiners pay into, the deposit rule, support contacts, and the cancellation policy
          </p>
        </div>
      </div>

      {savedBanner && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          Platform settings saved and logged to the audit trail!
        </div>
      )}

      {saveError && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
          {saveError}
        </div>
      )}

      <form onSubmit={handleSave} noValidate className="space-y-6 phone:!mb-[-1rem] text-xs">
        {/* Organization & Hotlines */}
        <section className="bg-white rounded-2xl border border-forest/10 p-5 phone:p-4 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-forest/10">
            <Phone className="w-4 h-4 text-muted" />
            <h2 className="font-display text-lg font-medium text-forest">
              Organization and emergency contacts
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="font-medium text-forest/75 block mb-1.5">
                Organization name
              </label>
              <input
                type="text"
                value={config.organizationName}
                onChange={(e) => handleChange('organizationName', e.target.value)}
                maxLength={80}
                {...v.field('organizationName')}
                className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-sand/40 text-forest font-medium"
              />
              <FieldError {...v.errorProps('organizationName')} />
            </div>

            <div>
              <label className="font-medium text-forest/75 block mb-1.5">
                Tagline
              </label>
              <input
                type="text"
                value={config.tagline}
                onChange={(e) => handleChange('tagline', e.target.value)}
                maxLength={160}
                {...v.field('tagline')}
                className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-sand/40 text-forest"
              />
              <FieldError {...v.errorProps('tagline')} />
            </div>

            <div>
              <label className="font-medium text-forest/75 block mb-1.5">
                Support email
              </label>
              <input
                type="email"
                value={config.supportEmail}
                onChange={(e) => handleChange('supportEmail', e.target.value)}
                maxLength={254}
                {...v.field('supportEmail')}
                className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-sand/40 text-forest"
              />
              <FieldError {...v.errorProps('supportEmail')} />
            </div>

            <div>
              <label className="font-medium text-forest/75 block mb-1.5">
                24/7 trail emergency hotline
              </label>
              <input
                type="text"
                inputMode="tel"
                value={config.emergencyHotline}
                onChange={(e) => handleChange('emergencyHotline', phoneChars(e.target.value))}
                maxLength={30}
                {...v.field('emergencyHotline')}
                className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-sand/40 font-mono text-forest"
              />
              <FieldError {...v.errorProps('emergencyHotline')} />
            </div>
          </div>
        </section>

        {/* Payment Rails */}
        <section className="bg-white rounded-2xl border border-forest/10 p-5 phone:p-4 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-forest/10 phone:flex-col phone:items-start phone:gap-3">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-muted" />
              <h2 className="font-display text-lg font-medium text-forest">
                Official payment channels
              </h2>
            </div>

            <div className="text-right phone:text-left">
            <div className="flex items-center gap-2">
              <span className="font-medium text-muted">Required Deposit %:</span>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                max="100"
                value={config.depositPercentage}
                onChange={(e) => handleChange('depositPercentage', e.target.value === '' ? '' : Number(e.target.value))}
                {...v.field('depositPercentage')}
                className="w-20 px-3 py-1.5 rounded-xl border border-forest/20 bg-sand/40 font-medium text-center text-forest"
              />
            </div>
            <FieldError {...v.errorProps('depositPercentage')} />
            </div>
          </div>

          {/* Which channels joiners see on the payment page */}
          <div>
            <h3 className="text-sm font-medium text-forest">Payment methods offered</h3>
            <p className="text-sm text-muted mt-0.5 mb-3">
              Joiners see only the methods turned on here, and only if the account number below is filled in.
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Payment methods offered">
              {PAYMENT_METHOD_OPTIONS.map(({ id, label }) => {
                const enabled = (config.enabledPaymentMethods ?? ['gcash']).includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => toggleMethod(id)}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                      enabled ? 'border-forest bg-forest text-white' : 'border-forest/20 bg-sand/40 text-forest/70 hover:text-forest'
                    }`}
                  >
                    {enabled && <CheckCircle2 className="w-4 h-4" />}
                    {label}
                  </button>
                );
              })}
            </div>
            <FieldError {...v.errorProps('enabledPaymentMethods')} />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="font-medium text-forest/75 block mb-1.5">
                GCash account name
              </label>
              <input
                type="text"
                value={config.gcashName}
                onChange={(e) => handleChange('gcashName', nameChars(e.target.value))}
                maxLength={80}
                {...v.field('gcashName')}
                className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-sand/40 text-forest"
              />
              <FieldError {...v.errorProps('gcashName')} />
            </div>
            <div>
              <label className="font-medium text-forest/75 block mb-1.5">
                GCash mobile number
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={config.gcashNumber}
                onChange={(e) => handleChange('gcashNumber', phoneChars(e.target.value))}
                maxLength={20}
                {...v.field('gcashNumber')}
                className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-sand/40 font-mono text-forest"
              />
              <FieldError {...v.errorProps('gcashNumber')} />
            </div>

            <div>
              <label className="font-medium text-forest/75 block mb-1.5">
                Maya account name
              </label>
              <input
                type="text"
                value={config.mayaName}
                onChange={(e) => handleChange('mayaName', nameChars(e.target.value))}
                maxLength={80}
                {...v.field('mayaName')}
                className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-sand/40 text-forest"
              />
              <FieldError {...v.errorProps('mayaName')} />
            </div>
            <div>
              <label className="font-medium text-forest/75 block mb-1.5">
                Maya mobile number
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={config.mayaNumber}
                onChange={(e) => handleChange('mayaNumber', phoneChars(e.target.value))}
                maxLength={20}
                {...v.field('mayaNumber')}
                className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-sand/40 font-mono text-forest"
              />
              <FieldError {...v.errorProps('mayaNumber')} />
            </div>

            <div>
              <label className="font-medium text-forest/75 block mb-1.5">
                BDO account name
              </label>
              <input
                type="text"
                value={config.bdoAccountName}
                onChange={(e) => handleChange('bdoAccountName', nameChars(e.target.value))}
                maxLength={80}
                {...v.field('bdoAccountName')}
                className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-sand/40 text-forest"
              />
              <FieldError {...v.errorProps('bdoAccountName')} />
            </div>
            <div>
              <label className="font-medium text-forest/75 block mb-1.5">
                BDO account number
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={config.bdoAccountNumber}
                onChange={(e) => handleChange('bdoAccountNumber', digitChars(e.target.value))}
                maxLength={24}
                {...v.field('bdoAccountNumber')}
                className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-sand/40 font-mono text-forest"
              />
              <FieldError {...v.errorProps('bdoAccountNumber')} />
            </div>

            <div>
              <label className="font-medium text-forest/75 block mb-1.5">
                BPI account name
              </label>
              <input
                type="text"
                value={config.bpiAccountName}
                onChange={(e) => handleChange('bpiAccountName', nameChars(e.target.value))}
                maxLength={80}
                {...v.field('bpiAccountName')}
                className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-sand/40 text-forest"
              />
              <FieldError {...v.errorProps('bpiAccountName')} />
            </div>
            <div>
              <label className="font-medium text-forest/75 block mb-1.5">
                BPI account number
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={config.bpiAccountNumber}
                onChange={(e) => handleChange('bpiAccountNumber', digitChars(e.target.value))}
                maxLength={24}
                {...v.field('bpiAccountNumber')}
                className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-sand/40 font-mono text-forest"
              />
              <FieldError {...v.errorProps('bpiAccountNumber')} />
            </div>
          </div>

          {/* QR codes shown to joiners on the payment page */}
          <div className="pt-4 border-t border-forest/10">
            <h3 className="text-sm font-medium text-forest">QR codes</h3>
            <p className="text-sm text-muted mt-0.5 mb-3">
              Upload each channel’s QR. Joiners see a placeholder box until one is added. Click Save below to apply.
            </p>
            {qrError && <p role="alert" className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">{qrError}</p>}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {QR_FIELDS.map(({ field, label }) => {
                const url = config[field] as string | undefined;
                return (
                  <div key={field} className="space-y-2">
                    <p className="text-sm font-medium text-forest">{label}</p>
                    <div className="aspect-square rounded-xl border-2 border-dashed border-forest/20 bg-white grid place-items-center overflow-hidden">
                      {url ? (
                        // A plain img: without R2 the QR is an inline data: link, which next/image cannot optimize.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={url} alt={`${label} QR code`} loading="lazy" decoding="async" className="w-full h-full object-contain p-2" />
                      ) : (
                        <QrCode className="w-10 h-10 text-forest/25" />
                      )}
                    </div>
                    <div className="flex gap-2">
                      <label className="flex-1 cursor-pointer text-center rounded-full border border-forest/20 bg-sand/40 px-3 py-1.5 text-sm font-medium text-forest hover:bg-sand">
                        {uploadingQr === field ? 'Uploading…' : url ? 'Replace' : 'Upload'}
                        <input type="file" accept="image/*" className="sr-only" disabled={!!uploadingQr} onChange={(e) => handleQrUpload(field, e)} />
                      </label>
                      {url && (
                        <button type="button" onClick={() => handleChange(field, '')} className="rounded-full px-3 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-50">
                          Remove
                        </button>
                      )}
                    </div>
                    <FieldError {...v.errorProps(field)} />
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Policy Texts */}
        <section className="bg-white rounded-2xl border border-forest/10 p-5 phone:p-4 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-forest/10">
            <ShieldCheck className="w-4 h-4 text-muted" />
            <h2 className="font-display text-lg font-medium text-forest">
              Weather and cancellation policy
            </h2>
          </div>

          <textarea
            rows={4}
            value={config.cancellationPolicy}
            maxLength={3000}
            onChange={(e) => handleChange('cancellationPolicy', e.target.value)}
            {...v.field('cancellationPolicy')}
            className="w-full p-4 rounded-2xl border border-forest/20 bg-sand/40 text-forest leading-relaxed focus:outline-none focus:ring-2 focus:ring-forest"
          />
          <FieldError {...v.errorProps('cancellationPolicy')} />
        </section>

        <div className="action-bar flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 phone:w-full rounded-full bg-forest hover:bg-forest-deep text-white font-medium transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving configuration…' : 'Save platform settings'}
          </button>
        </div>
      </form>
    </main>
  );
}
