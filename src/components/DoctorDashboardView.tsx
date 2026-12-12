import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  Pill,
  Search,
  User,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import type {
  Appointment,
  HealthRecord,
  HealthRecordType,
  Medication,
  PublicUser,
  SymptomAssessment,
} from '../types.ts';

interface DoctorDashboardViewProps {
  appointments: Appointment[];
  onAppointmentUpdated: (apt: Appointment) => void;
  initialSection?: 'queue' | 'patients';
}

export function DoctorDashboardView({
  appointments,
  onAppointmentUpdated,
  initialSection = 'queue',
}: DoctorDashboardViewProps) {
  const [section, setSection] = useState<'queue' | 'patients'>(initialSection);
  const [statusFilter, setStatusFilter] = useState<'All' | Appointment['status']>('All');
  const [notesDrafts, setNotesDrafts] = useState<Record<string, string>>({});
  const [savingAptId, setSavingAptId] = useState<string | null>(null);

  const [patients, setPatients] = useState<PublicUser[]>([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [chartLoading, setChartLoading] = useState(false);
  const [chartData, setChartData] = useState<{
    patient: PublicUser;
    records: HealthRecord[];
    medications: Medication[];
    appointments: Appointment[];
    assessments: SymptomAssessment[];
  } | null>(null);

  // Doctor clinical entry forms
  const [recType, setRecType] = useState<HealthRecordType>('Diagnosis Summary');
  const [recTitle, setRecTitle] = useState('');
  const [recSummary, setRecSummary] = useState('');
  const [recSaving, setRecSaving] = useState(false);

  const [rxName, setRxName] = useState('');
  const [rxDose, setRxDose] = useState('');
  const [rxFreq, setRxFreq] = useState('Once daily');
  const [rxTimes, setRxTimes] = useState('08:00');
  const [rxInst, setRxInst] = useState('');
  const [rxSaving, setRxSaving] = useState(false);

  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    api
      .getDoctorPatients()
      .then((res) => {
        setPatients(res.patients);
        if (res.patients.length > 0 && !selectedPatientId) {
          setSelectedPatientId(res.patients[0].id);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load patient directory.');
      });
  }, []);

  useEffect(() => {
    if (!selectedPatientId || section !== 'patients') return;
    setChartLoading(true);
    setError(null);
    api
      .getDoctorPatientChart(selectedPatientId)
      .then((res) => setChartData(res))
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Unable to load patient chart.')
      )
      .finally(() => setChartLoading(false));
  }, [selectedPatientId, section]);

  const stats = useMemo(() => {
    const scheduled = appointments.filter((a) => a.status === 'Scheduled').length;
    const completed = appointments.filter((a) => a.status === 'Completed').length;
    return {
      scheduled,
      completed,
      totalPatients: patients.length,
    };
  }, [appointments, patients]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((a) =>
      statusFilter === 'All' ? true : a.status === statusFilter
    );
  }, [appointments, statusFilter]);

  const filteredPatients = useMemo(() => {
    const q = patientSearch.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.bloodGroup.toLowerCase().includes(q) ||
        p.allergies.toLowerCase().includes(q)
    );
  }, [patients, patientSearch]);

  const handleUpdateApt = async (
    apt: Appointment,
    nextStatus?: Appointment['status']
  ) => {
    setSavingAptId(apt.id);
    setError(null);
    try {
      const doctorNotes =
        notesDrafts[apt.id] !== undefined ? notesDrafts[apt.id] : apt.doctorNotes;
      const res = await api.updateAppointment(apt.id, {
        status: nextStatus ?? apt.status,
        doctorNotes,
      });
      onAppointmentUpdated(res.appointment);
      setBannerMsg(`Updated consultation for ${apt.patientName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update appointment.');
    } finally {
      setSavingAptId(null);
    }
  };

  const openChartFromAppointment = (patientId: string) => {
    setSelectedPatientId(patientId);
    setSection('patients');
    setBannerMsg(null);
  };

  const handleAddClinicalRecord = async (e: FormEvent) => {
    e.preventDefault();
    if (!chartData) return;
    setRecSaving(true);
    setError(null);
    setBannerMsg(null);
    try {
      const res = await api.createRecord({
        patientId: chartData.patient.id,
        recordType: recType,
        title: recTitle,
        summary: recSummary,
        metrics: [],
      });
      setChartData((prev) =>
        prev ? { ...prev, records: [res.record, ...prev.records] } : prev
      );
      setRecTitle('');
      setRecSummary('');
      setBannerMsg(`Clinical record added to ${chartData.patient.fullName}'s chart.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save clinical record.');
    } finally {
      setRecSaving(false);
    }
  };

  const handlePrescribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!chartData) return;
    setRxSaving(true);
    setError(null);
    setBannerMsg(null);
    try {
      const scheduleTimes = rxTimes
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await api.createMedication({
        patientId: chartData.patient.id,
        medicineName: rxName,
        dosage: rxDose,
        frequency: rxFreq,
        scheduleTimes: scheduleTimes.length > 0 ? scheduleTimes : ['08:00'],
        instructions: rxInst || 'Take as prescribed.',
      });
      setChartData((prev) =>
        prev ? { ...prev, medications: [res.medication, ...prev.medications] } : prev
      );
      setRxName('');
      setRxDose('');
      setRxInst('');
      setBannerMsg(`Prescription sent to ${chartData.patient.fullName}'s medication schedule.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to prescribe medication.');
    } finally {
      setRxSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Clinician KPI Strip */}
      <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-3 sm:divide-y-0 sm:divide-x">
        <div className="p-5">
          <div className="text-xs text-slate-500">Scheduled Appointments</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.scheduled}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Completed Consultations</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.completed}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Active Patient Profiles</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.totalPatients}
          </div>
        </div>
      </div>

      {/* Section Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setSection('queue')}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
              section === 'queue'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Appointment Queue
          </button>
          <button
            type="button"
            onClick={() => setSection('patients')}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
              section === 'patients'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Patient Directory & Charts
          </button>
        </div>
      </div>

      {bannerMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          <span>{bannerMsg}</span>
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {section === 'queue' ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Clinical Schedule & Triage Queue
            </h2>
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              {(['All', 'Scheduled', 'Completed', 'Cancelled'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {filteredAppointments.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No appointments in this queue view.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {filteredAppointments.map((apt) => {
                const draftNote =
                  notesDrafts[apt.id] !== undefined ? notesDrafts[apt.id] : apt.doctorNotes;
                return (
                  <div key={apt.id} className="py-5 space-y-3">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-base font-semibold text-slate-900">
                            {apt.patientName}
                          </span>
                          <span className="text-xs text-slate-500">
                            {apt.visitType} · {apt.appointmentDate} at {apt.timeSlot}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-600">Reason: {apt.reason}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span
                          className={`mr-2 text-xs font-semibold ${
                            apt.status === 'Scheduled'
                              ? 'text-teal-700'
                              : apt.status === 'Completed'
                              ? 'text-emerald-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {apt.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => openChartFromAppointment(apt.patientId)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                        >
                          Open Chart
                        </button>
                        {apt.status === 'Scheduled' && (
                          <>
                            <button
                              type="button"
                              disabled={savingAptId === apt.id}
                              onClick={() => handleUpdateApt(apt, 'Completed')}
                              className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap disabled:opacity-60"
                            >
                              Complete Visit
                            </button>
                            <button
                              type="button"
                              disabled={savingAptId === apt.id}
                              onClick={() => handleUpdateApt(apt, 'Cancelled')}
                              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={draftNote}
                        onChange={(e) =>
                          setNotesDrafts((prev) => ({ ...prev, [apt.id]: e.target.value }))
                        }
                        placeholder="Add clinician visit note or follow-up instruction..."
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={savingAptId === apt.id}
                        onClick={() => handleUpdateApt(apt)}
                        className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0"
                      >
                        Save Note
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Patient Directory Sidebar */}
          <aside className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
                placeholder="Search patients..."
                className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div className="divide-y divide-slate-100">
              {filteredPatients.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPatientId(p.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left transition-colors ${
                    selectedPatientId === p.id
                      ? 'bg-teal-50 text-teal-950'
                      : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{p.fullName}</div>
                    <div className="truncate text-xs text-slate-500">
                      {p.bloodGroup} · {p.gender} · DOB {p.dateOfBirth}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </aside>

          {/* Selected Patient Full Clinical Chart */}
          <div className="space-y-6 lg:col-span-8">
            {chartLoading ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
                Loading patient chart...
              </div>
            ) : !chartData ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                Select a patient on the left to inspect records, symptom risk assessments, and
                medications.
              </div>
            ) : (
              <>
                {/* Patient Demographics & Allergies */}
                <section className="rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <User className="h-5 w-5 text-teal-700" />
                    <h3 className="font-display text-lg font-semibold text-slate-900">
                      {chartData.patient.fullName}
                    </h3>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <div>
                      <dt className="text-xs text-slate-500">Date of Birth</dt>
                      <dd className="mt-0.5 font-mono text-sm text-slate-900 tabular-nums">
                        {chartData.patient.dateOfBirth}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Blood Group</dt>
                      <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                        {chartData.patient.bloodGroup}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Known Allergies</dt>
                      <dd className="mt-0.5 text-sm font-medium text-red-700">
                        {chartData.patient.allergies}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Phone</dt>
                      <dd className="mt-0.5 text-sm text-slate-900 tabular-nums">
                        {chartData.patient.phone}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-xs text-slate-500">Emergency Contact</dt>
                      <dd className="mt-0.5 text-sm text-slate-900">
                        {chartData.patient.emergencyContactName} ·{' '}
                        {chartData.patient.emergencyContactPhone}
                      </dd>
                    </div>
                  </dl>
                </section>

                {/* Recent AI / ML Symptom Checks */}
                {chartData.assessments.length > 0 && (
                  <section className="rounded-xl border border-slate-200 bg-white p-6">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                      <ClipboardList className="h-4 w-4 text-teal-700" />
                      <h4 className="font-display text-sm font-semibold text-slate-900">
                        Patient Symptom & ML Risk History
                      </h4>
                    </div>
                    <div className="mt-3 divide-y divide-slate-100">
                      {chartData.assessments.map((asm) => (
                        <div key={asm.id} className="py-3 text-xs">
                          <div className="font-medium text-slate-900">
                            Symptoms: {asm.symptoms.join(', ') || asm.freeText}
                          </div>
                          <div className="mt-1 text-slate-500 tabular-nums">
                            {new Date(asm.createdAt).toLocaleString()} · Top ML risk:{' '}
                            {asm.mlPredictions[0]?.condition} ({asm.mlPredictions[0]?.probability}%)
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Doctor Write Record & Prescribe Medication */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <form
                    onSubmit={handleAddClinicalRecord}
                    className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex items-center gap-2">
                      <FilePlus2 className="h-4 w-4 text-teal-700" />
                      <h4 className="font-display text-sm font-semibold text-slate-900">
                        Add Clinical Record
                      </h4>
                    </div>
                    <select
                      value={recType}
                      onChange={(e) => setRecType(e.target.value as HealthRecordType)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    >
                      <option value="Diagnosis Summary">Diagnosis Summary</option>
                      <option value="Lab Report">Lab Report</option>
                      <option value="Vitals & Checkup">Vitals & Checkup</option>
                      <option value="Prescription">Prescription</option>
                      <option value="Imaging">Imaging</option>
                    </select>
                    <input
                      type="text"
                      required
                      value={recTitle}
                      onChange={(e) => setRecTitle(e.target.value)}
                      placeholder="Record title"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <textarea
                      rows={3}
                      required
                      value={recSummary}
                      onChange={(e) => setRecSummary(e.target.value)}
                      placeholder="Clinical findings & plan..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={recSaving}
                      className="w-full rounded-lg bg-teal-700 px-3 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60"
                    >
                      {recSaving ? 'Saving...' : 'Save to Patient Chart'}
                    </button>
                  </form>

                  <form
                    onSubmit={handlePrescribe}
                    className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex items-center gap-2">
                      <Pill className="h-4 w-4 text-teal-700" />
                      <h4 className="font-display text-sm font-semibold text-slate-900">
                        Prescribe Medication
                      </h4>
                    </div>
                    <input
                      type="text"
                      required
                      value={rxName}
                      onChange={(e) => setRxName(e.target.value)}
                      placeholder="Medication name (e.g. Amoxicillin)"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={rxDose}
                        onChange={(e) => setRxDose(e.target.value)}
                        placeholder="Dosage (500 mg)"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        required
                        value={rxTimes}
                        onChange={(e) => setRxTimes(e.target.value)}
                        placeholder="08:00, 20:00"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                      />
                    </div>
                    <select
                      value={rxFreq}
                      onChange={(e) => setRxFreq(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    >
                      <option value="Once daily">Once daily</option>
                      <option value="Twice daily">Twice daily</option>
                      <option value="Three times daily">Three times daily</option>
                    </select>
                    <input
                      type="text"
                      value={rxInst}
                      onChange={(e) => setRxInst(e.target.value)}
                      placeholder="Instructions (e.g. Take after meals)"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={rxSaving}
                      className="w-full rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                    >
                      {rxSaving ? 'Sending...' : 'Send Prescription'}
                    </button>
                  </form>
                </div>

                {/* Patient Records List */}
                <section className="rounded-xl border border-slate-200 bg-white p-6">
                  <h4 className="font-display text-sm font-semibold text-slate-900">
                    Chart Records ({chartData.records.length})
                  </h4>
                  <div className="mt-3 divide-y divide-slate-100">
                    {chartData.records.map((rec) => (
                      <div key={rec.id} className="py-3">
                        <div className="text-xs text-slate-500">
                          {rec.recordType} · {rec.recordDate} · {rec.recordedBy}
                        </div>
                        <div className="mt-0.5 text-sm font-semibold text-slate-900">
                          {rec.title}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{rec.summary}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
