import { useMemo, useState, type FormEvent } from 'react';
import { Bell, BookOpen, Check, Info, Pill, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { Medication, MedicineInfoItem } from '../types.ts';

interface MedicationsViewProps {
  medications: Medication[];
  medicineReference: MedicineInfoItem[];
  onMedicationCreated: (med: Medication) => void;
  onMedicationUpdated: (med: Medication) => void;
  onMedicationDeleted: (id: string) => void;
}

export function MedicationsView({
  medications,
  medicineReference,
  onMedicationCreated,
  onMedicationUpdated,
  onMedicationDeleted,
}: MedicationsViewProps) {
  const [activeTab, setActiveTab] = useState<'reminders' | 'guide'>('reminders');

  // Reminder form state
  const [medicineName, setMedicineName] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('Once daily');
  const [timesInput, setTimesInput] = useState('08:00');
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notifStatus, setNotifStatus] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  // Medicine Info Guide state
  const [guideSearch, setGuideSearch] = useState('');
  const [aiLookupResults, setAiLookupResults] = useState<MedicineInfoItem[]>([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const adherence = useMemo(() => {
    let total = 0;
    let taken = 0;
    for (const m of medications) {
      for (const t of m.scheduleTimes) {
        total += 1;
        if (m.takenToday[t]) taken += 1;
      }
    }
    const pct = total === 0 ? 0 : Math.round((taken / total) * 100);
    return { total, taken, pct };
  }, [medications]);

  const combinedGuide = useMemo(() => {
    const all = [...aiLookupResults, ...medicineReference];
    const q = guideSearch.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.genericName.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.commonUses.toLowerCase().includes(q)
    );
  }, [aiLookupResults, medicineReference, guideSearch]);

  const handleRequestNotifications = async () => {
    if (typeof Notification === 'undefined') {
      setNotifStatus('unsupported');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifStatus(perm);
    if (perm === 'granted') {
      new Notification('MedPulse Medicine Reminders Active', {
        body: 'You will receive browser reminders for your scheduled medication times.',
      });
    }
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const scheduleTimes = timesInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await api.createMedication({
        medicineName,
        dosage,
        frequency,
        scheduleTimes: scheduleTimes.length > 0 ? scheduleTimes : ['08:00'],
        instructions,
      });
      onMedicationCreated(res.medication);
      setMedicineName('');
      setDosage('');
      setInstructions('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add medication reminder.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleDose = async (id: string, time: string) => {
    try {
      const res = await api.toggleMedicationDose(id, time);
      onMedicationUpdated(res.medication);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update dose log.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteMedication(id);
      onMedicationDeleted(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove reminder.');
    }
  };

  const handleAiMedicineLookup = async (e: FormEvent) => {
    e.preventDefault();
    const query = guideSearch.trim();
    if (query.length < 2) return;
    setLookupLoading(true);
    setLookupError(null);
    try {
      const res = await api.lookupMedicine(query);
      setAiLookupResults((prev) => [res.medicine, ...prev]);
    } catch (err) {
      setLookupError(
        err instanceof Error ? err.message : 'Unable to look up medication information.'
      );
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Segmented Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('reminders')}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'reminders'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Medication Reminders
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'guide'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Common Medicine Information
          </button>
        </div>
      </div>

      {activeTab === 'reminders' ? (
        <>
          {/* Daily Adherence Summary Strip */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Today&apos;s Medication Adherence
              </h2>
              <p className="mt-1 text-sm text-slate-600 tabular-nums">
                {adherence.taken} of {adherence.total} scheduled doses logged today ({adherence.pct}%)
              </p>
              <div className="mt-3 h-2 w-64 max-w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-teal-700 transition-all duration-300"
                  style={{ width: `${adherence.pct}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleRequestNotifications}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Bell className="h-4 w-4 text-teal-700" />
              {notifStatus === 'granted'
                ? 'Browser Alerts Enabled'
                : notifStatus === 'denied'
                ? 'Alerts Blocked in Browser'
                : 'Enable Reminder Alerts'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Active Medication Schedules */}
            <section className="space-y-4 lg:col-span-7">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Prescribed & Active Reminders
              </h3>

              {medications.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  No medication reminders yet. Add your prescribed schedule on the right.
                </div>
              ) : (
                <div className="space-y-3">
                  {medications.map((med) => (
                    <div
                      key={med.id}
                      className="rounded-xl border border-slate-200 bg-white p-5"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <Pill className="h-4 w-4 text-teal-700" />
                            <h4 className="font-display text-base font-semibold text-slate-900">
                              {med.medicineName}
                            </h4>
                            <span className="font-mono text-xs font-medium text-slate-600">
                              {med.dosage}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            {med.frequency} · Prescribed by {med.prescribedBy}
                          </p>
                          <p className="mt-2 text-sm text-slate-600">{med.instructions}</p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Delete ${med.medicineName}`}
                          onClick={() => handleDelete(med.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                        <span className="mr-1 text-xs text-slate-500">Log today&apos;s dose:</span>
                        {med.scheduleTimes.map((time) => {
                          const done = Boolean(med.takenToday[time]);
                          return (
                            <button
                              key={time}
                              type="button"
                              onClick={() => handleToggleDose(med.id, time)}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs tabular-nums transition-colors ${
                                done
                                  ? 'border-emerald-200 bg-emerald-50 font-semibold text-emerald-800'
                                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              {done && <Check className="h-3.5 w-3.5 text-emerald-700" />}
                              <span>{time}</span>
                              <span>{done ? 'Taken' : 'Pending'}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Add Medication Reminder Form */}
            <form
              onSubmit={handleAdd}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5"
            >
              <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
                <Plus className="h-4 w-4 text-teal-700" />
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Add Medication Schedule
                </h3>
              </div>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700" htmlFor="med-name">
                  Medication Name
                </label>
                <input
                  id="med-name"
                  type="text"
                  required
                  value={medicineName}
                  onChange={(e) => setMedicineName(e.target.value)}
                  placeholder="e.g. Metformin ER"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700" htmlFor="med-dose">
                    Dosage
                  </label>
                  <input
                    id="med-dose"
                    type="text"
                    required
                    value={dosage}
                    onChange={(e) => setDosage(e.target.value)}
                    placeholder="e.g. 500 mg"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700" htmlFor="med-freq">
                    Frequency
                  </label>
                  <select
                    id="med-freq"
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  >
                    <option value="Once daily">Once daily</option>
                    <option value="Twice daily">Twice daily</option>
                    <option value="Three times daily">Three times daily</option>
                    <option value="Evening">Evening</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700" htmlFor="med-times">
                  Reminder Times (24h, comma-separated)
                </label>
                <input
                  id="med-times"
                  type="text"
                  required
                  value={timesInput}
                  onChange={(e) => setTimesInput(e.target.value)}
                  placeholder="08:00, 20:00"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700" htmlFor="med-inst">
                  Instructions
                </label>
                <textarea
                  id="med-inst"
                  rows={2}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Take with food and a full glass of water..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
              >
                {submitting ? 'Saving Schedule...' : 'Save Reminder'}
              </button>
            </form>
          </div>
        </>
      ) : (
        <div className="space-y-6">
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <span className="font-semibold">Educational Medicine Guide:</span> Medication
              summaries are for general literacy only. Always verify dosing, interactions, and
              prescriptions with a licensed doctor or pharmacist.
            </div>
          </div>

          <form
            onSubmit={handleAiMedicineLookup}
            className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={guideSearch}
                onChange={(e) => setGuideSearch(e.target.value)}
                placeholder="Search common medicines (e.g. Ibuprofen, Metformin) or ask AI..."
                className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={lookupLoading || guideSearch.trim().length < 2}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-4 w-4" />
              {lookupLoading ? 'Looking Up...' : 'AI Medicine Lookup'}
            </button>
          </form>

          {lookupError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {lookupError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {combinedGuide.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <div>
                  <div className="text-xs text-slate-500">
                    {item.category} · {item.genericName}
                  </div>
                  <h3 className="mt-0.5 font-display text-base font-semibold text-slate-900">
                    {item.name}
                  </h3>
                </div>
                <div className="space-y-2 text-xs leading-relaxed text-slate-600">
                  <p>
                    <span className="font-semibold text-slate-800">Common Uses:</span>{' '}
                    {item.commonUses}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800">Usage Notes:</span>{' '}
                    {item.typicalNotes}
                  </p>
                  <p>
                    <span className="font-semibold text-amber-800">Precautions:</span>{' '}
                    {item.precautions}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
