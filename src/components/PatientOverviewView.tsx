import {
  ArrowRight,
  Calendar,
  Check,
  FileText,
  HeartPulse,
  MessageSquare,
  Pill,
  ShieldAlert,
  Sun,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import type {
  Appointment,
  HealthRecord,
  HealthTipItem,
  Medication,
  PublicUser,
  SymptomAssessment,
} from '../types.ts';

export type PatientTab =
  | 'overview'
  | 'symptom-ai'
  | 'health-chat'
  | 'appointments'
  | 'medications'
  | 'records'
  | 'emergency';

interface PatientOverviewViewProps {
  user: PublicUser;
  appointments: Appointment[];
  medications: Medication[];
  records: HealthRecord[];
  assessments: SymptomAssessment[];
  healthTips: HealthTipItem[];
  onNavigate: (tab: PatientTab) => void;
  onMedicationUpdated: (med: Medication) => void;
}

export function PatientOverviewView({
  user,
  appointments,
  medications,
  records,
  assessments,
  healthTips,
  onNavigate,
  onMedicationUpdated,
}: PatientOverviewViewProps) {
  const upcoming = appointments.find((a) => a.status === 'Scheduled');

  let dosesTotal = 0;
  let dosesTaken = 0;
  for (const m of medications) {
    for (const t of m.scheduleTimes) {
      dosesTotal += 1;
      if (m.takenToday[t]) dosesTaken += 1;
    }
  }

  const latestAssessment = assessments[0];
  const latestTopRisk = latestAssessment?.mlPredictions[0];

  const handleToggle = async (medId: string, time: string) => {
    try {
      const res = await api.toggleMedicationDose(medId, time);
      onMedicationUpdated(res.medication);
    } catch {
      // Ignore silent inline toggle error; medications view displays detailed error state
    }
  };

  return (
    <div className="space-y-8">
      {/* Greeting + Primary Actions */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Welcome back, {user.fullName}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Blood Group {user.bloodGroup} · Allergies: {user.allergies} · Emergency Contact:{' '}
            {user.emergencyContactName}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('health-chat')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <MessageSquare className="h-4 w-4 text-teal-700" />
            Ask AI Assistant
          </button>
          <button
            type="button"
            onClick={() => onNavigate('symptom-ai')}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
          >
            <HeartPulse className="h-4 w-4" />
            Check Symptoms & Risk
          </button>
        </div>
      </div>

      {/* 4-Column Metric Summary Strip */}
      <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('appointments')}
          className="p-5 text-left transition-colors hover:bg-slate-50"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Next Appointment</span>
            <Calendar className="h-4 w-4 text-teal-700" />
          </div>
          <div className="mt-2 font-mono text-lg font-semibold text-slate-900 tabular-nums">
            {upcoming ? upcoming.appointmentDate : 'None booked'}
          </div>
          <div className="mt-1 truncate text-xs text-slate-600">
            {upcoming ? `${upcoming.timeSlot} · ${upcoming.doctorName}` : 'Schedule a doctor visit'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('medications')}
          className="p-5 text-left transition-colors hover:bg-slate-50"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Medications Today</span>
            <Pill className="h-4 w-4 text-teal-700" />
          </div>
          <div className="mt-2 font-mono text-lg font-semibold text-slate-900 tabular-nums">
            {dosesTaken} / {dosesTotal} doses
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {medications.length} active schedules
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('records')}
          className="p-5 text-left transition-colors hover:bg-slate-50"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Medical Reports</span>
            <FileText className="h-4 w-4 text-teal-700" />
          </div>
          <div className="mt-2 font-mono text-lg font-semibold text-slate-900 tabular-nums">
            {records.length}
          </div>
          <div className="mt-1 truncate text-xs text-slate-600">
            {records[0] ? `Latest: ${records[0].title}` : 'Upload baseline reports'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('symptom-ai')}
          className="p-5 text-left transition-colors hover:bg-slate-50"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Latest ML Risk Scan</span>
            <HeartPulse className="h-4 w-4 text-teal-700" />
          </div>
          <div className="mt-2 font-mono text-lg font-semibold text-slate-900 tabular-nums">
            {latestTopRisk ? `${latestTopRisk.probability}%` : 'Not run'}
          </div>
          <div className="mt-1 truncate text-xs text-slate-600">
            {latestTopRisk ? latestTopRisk.condition : 'Run symptom & vitals check'}
          </div>
        </button>
      </div>

      {/* Main Split: Daily Medication Checklist & Recent Records */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Today&apos;s Medication Checklist
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('medications')}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
            >
              Manage & Info
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {medications.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No active medication reminders.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {medications.map((med) => (
                <div key={med.id} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {med.medicineName}{' '}
                      <span className="font-mono text-xs font-normal text-slate-500">
                        {med.dosage}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">{med.instructions}</div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 shrink-0">
                    {med.scheduleTimes.map((time) => {
                      const done = Boolean(med.takenToday[time]);
                      return (
                        <button
                          key={time}
                          type="button"
                          onClick={() => handleToggle(med.id, time)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-xs tabular-nums ${
                            done
                              ? 'border-emerald-200 bg-emerald-50 font-semibold text-emerald-800'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {done && <Check className="h-3 w-3" />}
                          {time}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Recent Medical Reports
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('records')}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {records.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No medical reports uploaded yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {records.slice(0, 3).map((rec) => (
                <div key={rec.id} className="py-3">
                  <div className="text-xs text-slate-500 tabular-nums">
                    {rec.recordType} · {rec.recordDate}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900">{rec.title}</div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{rec.summary}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Daily Health Tips & Preventive Care */}
      {healthTips.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <Sun className="h-5 w-5 text-teal-700" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                Daily Health Tips & Preventive Care
              </h3>
            </div>
            <span className="text-xs text-slate-500">Updated daily</span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {healthTips.slice(0, 6).map((tip) => (
              <article
                key={tip.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-4"
              >
                <div className="text-xs font-medium text-teal-700">{tip.category}</div>
                <h4 className="mt-1 font-display text-sm font-semibold text-slate-900">
                  {tip.title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {tip.suggestion}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Benefit: {tip.preventiveBenefit}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Emergency Support Quick Strip */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <ShieldAlert className="h-5 w-5 shrink-0 text-red-600" />
          <div className="text-sm text-slate-700">
            Need urgent assistance or want to update your emergency contact?
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('emergency')}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          Open Emergency Support
        </button>
      </div>
    </div>
  );
}
