'use client';

import { useState, useEffect } from 'react';
import {
  Settings,
  Save,
  CheckCircle2,
  Building2,
  Smartphone,
  ShieldCheck,
  Phone,
} from 'lucide-react';
import { getSystemConfig, updateSystemConfig, createAuditLog } from '@/lib/db';
import { SystemConfig } from '@/types';

export default function AdminPlatformSettingsPage() {
  const [config, setConfig] = useState<SystemConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    getSystemConfig()
      .then(setConfig)
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (field: keyof SystemConfig, value: string | number) => {
    if (!config) return;
    setConfig({ ...config, [field]: value });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;

    setSaving(true);
    try {
      const updated = await updateSystemConfig(config);
      setConfig(updated);

      const rawUser = localStorage.getItem('bnr-current-user');
      const actor = rawUser ? JSON.parse(rawUser) : { id: 'admin', name: 'Admin User', role: 'ADMIN' };
      await createAuditLog({
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: 'Updated Platform Configuration',
        category: 'settings',
        targetId: 'system-config',
        details: `Updated payment rails, hotline (${updated.emergencyHotline}), and deposit percentage (${updated.depositPercentage}%).`,
      });

      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 4000);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !config) {
    return (
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-xs font-semibold text-[#667068]">
        Loading platform configuration...
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-manrope">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">
            System Configuration
          </p>
          <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
            Platform &amp; Payment Settings
          </h1>
          <p className="text-xs text-[#667068] mt-1">
            Manage official GCash/Maya/Bank receiver accounts, deposit rules, support contacts, and trail policies.
          </p>
        </div>
      </div>

      {savedBanner && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          Platform settings saved and logged to the audit trail!
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {/* Organization & Hotlines */}
        <section className="bg-white rounded-3xl border border-[#183a2b]/10 p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-[#183a2b]/10">
            <Phone className="w-4 h-4 text-[#c56a43]" />
            <h2 className="font-display text-lg font-bold text-[#183a2b]">
              Organization &amp; Emergency Contacts
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                Organization Name
              </label>
              <input
                type="text"
                value={config.organizationName}
                onChange={(e) => handleChange('organizationName', e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 text-[#183a2b] font-semibold"
              />
            </div>

            <div>
              <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                Tagline
              </label>
              <input
                type="text"
                value={config.tagline}
                onChange={(e) => handleChange('tagline', e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 text-[#183a2b]"
              />
            </div>

            <div>
              <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                Support Email
              </label>
              <input
                type="email"
                value={config.supportEmail}
                onChange={(e) => handleChange('supportEmail', e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 text-[#183a2b]"
              />
            </div>

            <div>
              <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                24/7 Trail Emergency Hotline
              </label>
              <input
                type="text"
                value={config.emergencyHotline}
                onChange={(e) => handleChange('emergencyHotline', e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 font-mono text-[#183a2b]"
              />
            </div>
          </div>
        </section>

        {/* Payment Rails */}
        <section className="bg-white rounded-3xl border border-[#183a2b]/10 p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#183a2b]/10">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#c56a43]" />
              <h2 className="font-display text-lg font-bold text-[#183a2b]">
                Official Payment Channels
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-bold uppercase tracking-wider text-[#667068]">Required Deposit %:</span>
              <input
                type="number"
                min="10"
                max="100"
                value={config.depositPercentage}
                onChange={(e) => handleChange('depositPercentage', Number(e.target.value))}
                className="w-20 px-3 py-1.5 rounded-xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 font-bold text-center text-[#183a2b]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                GCash Account Name
              </label>
              <input
                type="text"
                value={config.gcashName}
                onChange={(e) => handleChange('gcashName', e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 text-[#183a2b]"
              />
            </div>
            <div>
              <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                GCash Mobile Number
              </label>
              <input
                type="text"
                value={config.gcashNumber}
                onChange={(e) => handleChange('gcashNumber', e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 font-mono text-[#183a2b]"
              />
            </div>

            <div>
              <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                Maya Account Name
              </label>
              <input
                type="text"
                value={config.mayaName}
                onChange={(e) => handleChange('mayaName', e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 text-[#183a2b]"
              />
            </div>
            <div>
              <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                Maya Mobile Number
              </label>
              <input
                type="text"
                value={config.mayaNumber}
                onChange={(e) => handleChange('mayaNumber', e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 font-mono text-[#183a2b]"
              />
            </div>

            <div>
              <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                BDO Account Name
              </label>
              <input
                type="text"
                value={config.bdoAccountName}
                onChange={(e) => handleChange('bdoAccountName', e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 text-[#183a2b]"
              />
            </div>
            <div>
              <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                BDO Account Number
              </label>
              <input
                type="text"
                value={config.bdoAccountNumber}
                onChange={(e) => handleChange('bdoAccountNumber', e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 font-mono text-[#183a2b]"
              />
            </div>

            <div>
              <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                BPI Account Name
              </label>
              <input
                type="text"
                value={config.bpiAccountName}
                onChange={(e) => handleChange('bpiAccountName', e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 text-[#183a2b]"
              />
            </div>
            <div>
              <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                BPI Account Number
              </label>
              <input
                type="text"
                value={config.bpiAccountNumber}
                onChange={(e) => handleChange('bpiAccountNumber', e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 font-mono text-[#183a2b]"
              />
            </div>
          </div>
        </section>

        {/* Policy Texts */}
        <section className="bg-white rounded-3xl border border-[#183a2b]/10 p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#183a2b]/10">
            <ShieldCheck className="w-4 h-4 text-[#c56a43]" />
            <h2 className="font-display text-lg font-bold text-[#183a2b]">
              Weather &amp; Cancellation Policy
            </h2>
          </div>

          <textarea
            rows={4}
            value={config.cancellationPolicy}
            onChange={(e) => handleChange('cancellationPolicy', e.target.value)}
            className="w-full p-4 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 text-[#183a2b] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
          />
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white font-bold uppercase tracking-wider shadow-md transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-[#d7dfc8]" />
            {saving ? 'Saving Configuration...' : 'Save Platform Settings'}
          </button>
        </div>
      </form>
    </main>
  );
}
