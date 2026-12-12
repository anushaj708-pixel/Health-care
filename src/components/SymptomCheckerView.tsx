import { useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  HeartPulse,
  Info,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import type { PublicUser, SymptomAssessment, VitalsInput } from '../types.ts';

interface SymptomCheckerViewProps {
  user: PublicUser;
  catalog: Array<{ id: string; label: string; system: string }>;
  assessments: SymptomAssessment[];
  onAssessmentAdded: (assessment: SymptomAssessment) => void;
  onBookSpecialty: (specialty: string) => void;
}

function calcAgeFromDob(dob: string): number {
  if (!dob) return 32;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return 32;
  const diff = Date.now() - birth.getTime();
  const age = Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
  return age > 0 && age < 120 ? age : 32;
}

export function SymptomCheckerView({
  user,
  catalog,
  assessments,
  onAssessmentAdded,
  onBookSpecialty,
}: SymptomCheckerViewProps) {
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [freeText, setFreeText] = useState('');
  const [vitals, setVitals] = useState<VitalsInput>(() => ({
    age: calcAgeFromDob(user.dateOfBirth),
    temperatureC: 36.8,
    heartRate: 74,
    systolicBp: 118,
    spo2: 98,
  }));
  const [activeSystem, setActiveSystem] = useState<string>('All');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latestResult, setLatestResult] = useState<SymptomAssessment | null>(
    assessments[0] ?? null
  );

  const systems = useMemo(() => {
    const set = new Set(catalog.map((c) => c.system));
    return ['All', ...Array.from(set)];
  }, [catalog]);

  const filteredCatalog = useMemo(() => {
    if (activeSystem === 'All') return catalog;
    return catalog.filter((c) => c.system === activeSystem);
  }, [catalog, activeSystem]);

  const toggleSymptom = (id: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setRunning(true);
    try {
      const res = await api.runSymptomCheck({
        symptoms: selectedSymptoms,
        freeText,
        vitals,
      });
      setLatestResult(res.assessment);
      onAssessmentAdded(res.assessment);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Symptom check failed.');
    } finally {
      setRunning(false);
    }
  };

  const resetInputs = () => {
    setSelectedSymptoms([]);
    setFreeText('');
    setError(null);
  };

  return (
    <div className="space-y-8">
      {/* Mandatory Non-Diagnostic Disclaimer */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div>
          <span className="font-semibold">Medical Disclaimer:</span> AI symptom analysis and
          machine learning risk scores provide general educational support only and are{' '}
          <span className="font-semibold">not a medical diagnosis</span>. Always consult a
          qualified healthcare professional for clinical advice, diagnosis, or treatment.
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Symptom & Vitals Input */}
        <form
          onSubmit={handleAnalyze}
          className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Symptom & Vitals Intake
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Select active symptoms and enter recent vitals for ML risk scoring and AI guidance.
              </p>
            </div>
            {selectedSymptoms.length > 0 && (
              <button
                type="button"
                onClick={resetInputs}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 whitespace-nowrap"
              >
                Clear ({selectedSymptoms.length})
              </button>
            )}
          </div>

          {/* System Filter Segmented Tabs */}
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
            {systems.map((sys) => (
              <button
                key={sys}
                type="button"
                onClick={() => setActiveSystem(sys)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeSystem === sys
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sys}
              </button>
            ))}
          </div>

          {/* Symptom Grid */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {filteredCatalog.map((item) => {
              const checked = selectedSymptoms.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleSymptom(item.id)}
                  className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                    checked
                      ? 'border-teal-700 bg-teal-50 font-medium text-teal-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate pr-2">{item.label}</span>
                  <span
                    className={`h-4 w-4 shrink-0 rounded border flex items-center justify-center text-[10px] ${
                      checked
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {checked ? '✓' : ''}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Narrative Input */}
          <div>
            <label
              htmlFor="symptom-notes"
              className="block text-sm font-medium text-slate-700"
            >
              Describe onset, duration, or other details
            </label>
            <textarea
              id="symptom-notes"
              rows={3}
              value={freeText}
              onChange={(e) => setFreeText(e.target.value)}
              placeholder="Example: Mild dry cough and low fever for 2 days, worse in the evening..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>

          {/* Vitals Inputs */}
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <HeartPulse className="h-4 w-4 text-teal-700" />
              <span>Vital Signs & Baseline Metrics</span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div>
                <label className="block text-xs text-slate-500">Age (yrs)</label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={vitals.age}
                  onChange={(e) =>
                    setVitals((v) => ({ ...v, age: Number(e.target.value) || 30 }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-sm tabular-nums focus:border-teal-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500">Temp (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  min={34}
                  max={43}
                  value={vitals.temperatureC}
                  onChange={(e) =>
                    setVitals((v) => ({
                      ...v,
                      temperatureC: Number(e.target.value) || 36.8,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-sm tabular-nums focus:border-teal-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500">Pulse (bpm)</label>
                <input
                  type="number"
                  min={35}
                  max={220}
                  value={vitals.heartRate}
                  onChange={(e) =>
                    setVitals((v) => ({ ...v, heartRate: Number(e.target.value) || 72 }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-sm tabular-nums focus:border-teal-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500">Sys BP (mmHg)</label>
                <input
                  type="number"
                  min={70}
                  max={240}
                  value={vitals.systolicBp}
                  onChange={(e) =>
                    setVitals((v) => ({ ...v, systolicBp: Number(e.target.value) || 118 }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-sm tabular-nums focus:border-teal-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500">SpO2 (%)</label>
                <input
                  type="number"
                  min={70}
                  max={100}
                  value={vitals.spo2}
                  onChange={(e) =>
                    setVitals((v) => ({ ...v, spo2: Number(e.target.value) || 98 }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-sm tabular-nums focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={running}
            className="w-full rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
          >
            {running ? 'Running ML Risk Model & AI Analysis...' : 'Run AI Symptom & Risk Check'}
          </button>
        </form>

        {/* Right: ML Disease Risk Output + Gemini Health Guidance */}
        <div className="space-y-6 lg:col-span-6">
          {!latestResult ? (
            <div className="flex h-full min-h-[400px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center">
              <Activity className="h-10 w-10 text-slate-400" />
              <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
                No Symptom Assessment Run Yet
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Select symptoms and vitals on the left to compute machine-learning risk profiles
                and general AI health guidance.
              </p>
            </div>
          ) : (
            <>
              {/* ML Risk Model Output */}
              <section className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      ML Disease Risk Profile
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Logistic feature scoring across clinical indicators ·{' '}
                      <span className="font-mono tabular-nums">
                        {new Date(latestResult.createdAt).toLocaleString()}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-4">
                  {latestResult.mlPredictions.map((pred) => {
                    const barColor =
                      pred.riskLevel === 'Elevated'
                        ? 'bg-red-600'
                        : pred.riskLevel === 'Moderate'
                        ? 'bg-amber-500'
                        : 'bg-teal-700';
                    const textColor =
                      pred.riskLevel === 'Elevated'
                        ? 'text-red-700'
                        : pred.riskLevel === 'Moderate'
                        ? 'text-amber-700'
                        : 'text-slate-700';

                    return (
                      <div
                        key={pred.condition}
                        className="border-b border-slate-100 pb-3.5 last:border-b-0 last:pb-0"
                      >
                        <div className="flex items-baseline justify-between gap-4">
                          <div>
                            <div className="text-sm font-semibold text-slate-900">
                              {pred.condition}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500">
                              {pred.category} · {pred.recommendedSpecialty}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                              {pred.probability}%
                            </span>
                            <span className={`ml-2 text-xs font-medium ${textColor}`}>
                              {pred.riskLevel} Risk
                            </span>
                          </div>
                        </div>

                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                            style={{ width: `${pred.probability}%` }}
                          />
                        </div>

                        {pred.matchedIndicators.length > 0 && (
                          <p className="mt-2 text-xs text-slate-500">
                            Key drivers:{' '}
                            {pred.matchedIndicators.map((m) => m.feature).join(', ')}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Gemini AI Guidance */}
              <section className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    AI General Health Guidance
                  </h3>
                  {latestResult.aiGuidance && (
                    <span
                      className={`text-xs font-semibold ${
                        latestResult.aiGuidance.urgency === 'Prompt Urgent Evaluation'
                          ? 'text-red-700'
                          : latestResult.aiGuidance.urgency === 'Schedule Doctor Visit'
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {latestResult.aiGuidance.urgency}
                    </span>
                  )}
                </div>

                {latestResult.aiError ? (
                  <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-medium">AI Narrative Unavailable</p>
                      <p className="mt-0.5 text-xs">{latestResult.aiError}</p>
                    </div>
                  </div>
                ) : latestResult.aiGuidance ? (
                  <div className="mt-4 space-y-5">
                    <p className="text-sm leading-relaxed text-slate-700">
                      {latestResult.aiGuidance.summary}
                    </p>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <h4 className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                          <CheckCircle2 className="h-3.5 w-3.5 text-teal-700" />
                          Safe Self-Care & Monitoring
                        </h4>
                        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600">
                          {latestResult.aiGuidance.selfCareSteps.map((step) => (
                            <li key={step}>· {step}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="flex items-center gap-1.5 text-xs font-semibold text-red-800">
                          <ShieldAlert className="h-3.5 w-3.5 text-red-600" />
                          When to Seek Urgent Care
                        </h4>
                        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600">
                          {latestResult.aiGuidance.whenToSeekCare.map((flag) => (
                            <li key={flag}>· {flag}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                      <div className="text-xs text-slate-600">
                        Recommended consultation:{' '}
                        <span className="font-semibold text-slate-900">
                          {latestResult.aiGuidance.recommendedSpecialty}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onBookSpecialty(latestResult.aiGuidance!.recommendedSpecialty)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
                      >
                        Book Recommended Visit
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : null}
              </section>
            </>
          )}
        </div>
      </div>

      {/* Saved Symptom Assessment History */}
      {assessments.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <ClipboardList className="h-5 w-5 text-teal-700" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Recent Symptom & Risk Evaluations
            </h3>
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {assessments.map((item) => {
              const top = item.mlPredictions[0];
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      {item.symptoms.length > 0
                        ? item.symptoms.join(', ')
                        : item.freeText || 'General check'}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      {new Date(item.createdAt).toLocaleString()} · Temp{' '}
                      {item.vitals.temperatureC}°C · Pulse {item.vitals.heartRate} bpm · BP{' '}
                      {item.vitals.systolicBp} mmHg
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    {top && (
                      <span className="text-xs text-slate-700 tabular-nums">
                        Top ML signal: <span className="font-semibold">{top.condition}</span> (
                        {top.probability}%)
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setLatestResult(item)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                    >
                      View Report
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
