import { useMemo, useState, type FormEvent } from 'react';
import { FileText, Plus, Search } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { HealthRecord, HealthRecordType } from '../types.ts';

interface HealthRecordsViewProps {
  records: HealthRecord[];
  onRecordCreated: (record: HealthRecord) => void;
}

const RECORD_TYPES: Array<'All' | HealthRecordType> = [
  'All',
  'Lab Report',
  'Vitals & Checkup',
  'Diagnosis Summary',
  'Prescription',
  'Imaging',
];

export function HealthRecordsView({ records, onRecordCreated }: HealthRecordsViewProps) {
  const [typeFilter, setTypeFilter] = useState<'All' | HealthRecordType>('All');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [recordType, setRecordType] = useState<HealthRecordType>('Lab Report');
  const [title, setTitle] = useState('');
  const [recordDate, setRecordDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [summary, setSummary] = useState('');
  const [metricLabel, setMetricLabel] = useState('Blood Pressure');
  const [metricValue, setMetricValue] = useState('');
  const [metricUnit, setMetricUnit] = useState('mmHg');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      if (typeFilter !== 'All' && rec.recordType !== typeFilter) return false;
      if (!q) return true;
      return (
        rec.title.toLowerCase().includes(q) ||
        rec.summary.toLowerCase().includes(q) ||
        rec.recordedBy.toLowerCase().includes(q)
      );
    });
  }, [records, typeFilter, search]);

  const handleAddRecord = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const metrics =
        metricLabel.trim() && metricValue.trim()
          ? [{ label: metricLabel.trim(), value: metricValue.trim(), unit: metricUnit.trim() }]
          : [];
      const res = await api.createRecord({
        recordType,
        title,
        summary,
        metrics,
        recordDate,
      });
      onRecordCreated(res.record);
      setTitle('');
      setSummary('');
      setMetricValue('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save health record.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lab panels, diagnoses, or physicians..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          {showForm ? 'Close Form' : 'Add Health Record'}
        </button>
      </div>

      {/* Add Personal Record Form */}
      {showForm && (
        <form
          onSubmit={handleAddRecord}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
        >
          <h3 className="font-display text-base font-semibold text-slate-900">
            Upload Personal Health Record
          </h3>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Record Category</label>
              <select
                value={recordType}
                onChange={(e) => setRecordType(e.target.value as HealthRecordType)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              >
                {RECORD_TYPES.filter((t) => t !== 'All').map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Record Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Home Glucose & BP Log"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Date</label>
              <input
                type="date"
                required
                value={recordDate}
                onChange={(e) => setRecordDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Clinical Summary / Notes</label>
            <textarea
              rows={2}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Summarize lab results, readings, or doctor instructions..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Optional Metric Label
              </label>
              <input
                type="text"
                value={metricLabel}
                onChange={(e) => setMetricLabel(e.target.value)}
                placeholder="Blood Pressure"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Value</label>
              <input
                type="text"
                value={metricValue}
                onChange={(e) => setMetricValue(e.target.value)}
                placeholder="118/76"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Unit</label>
              <input
                type="text"
                value={metricUnit}
                onChange={(e) => setMetricUnit(e.target.value)}
                placeholder="mmHg"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Health Record'}
            </button>
          </div>
        </form>
      )}

      {/* Segmented Category Filter */}
      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        {RECORD_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setTypeFilter(type)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              typeFilter === type
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      {/* Records List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <FileText className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-medium text-slate-800">No matching medical records</p>
          <p className="mt-1 text-xs text-slate-500">
            Adjust your filter or upload a new personal health record above.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((rec) => (
            <article
              key={rec.id}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500">
                    <span>{rec.recordType}</span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">{rec.recordDate}</span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span>{rec.recordedBy}</span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-semibold text-slate-900">
                    {rec.title}
                  </h3>
                </div>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{rec.summary}</p>

              {rec.metrics.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-4 lg:grid-cols-5">
                  {rec.metrics.map((m) => (
                    <div key={`${rec.id}-${m.label}`}>
                      <div className="text-xs text-slate-500">{m.label}</div>
                      <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {m.value}{' '}
                        <span className="font-sans text-xs font-normal text-slate-500">
                          {m.unit}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
