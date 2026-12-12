import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, Check, Clock, Stethoscope, Video } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { Appointment, DoctorSummary, VisitType } from '../types.ts';

interface AppointmentsViewProps {
  doctors: DoctorSummary[];
  appointments: Appointment[];
  preselectedSpecialty?: string;
  onAppointmentCreated: (apt: Appointment) => void;
  onAppointmentUpdated: (apt: Appointment) => void;
}

export function AppointmentsView({
  doctors,
  appointments,
  preselectedSpecialty,
  onAppointmentCreated,
  onAppointmentUpdated,
}: AppointmentsViewProps) {
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(doctors[0]?.id ?? '');
  const [appointmentDate, setAppointmentDate] = useState<string>(() =>
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [timeSlot, setTimeSlot] = useState<string>(doctors[0]?.availableSlots[0] ?? '09:00 AM');
  const [visitType, setVisitType] = useState<VisitType>('In-Person');
  const [reason, setReason] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | Appointment['status']>('All');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!preselectedSpecialty || doctors.length === 0) return;
    const match = doctors.find((d) =>
      d.specialty.toLowerCase().includes(preselectedSpecialty.toLowerCase().split(' ')[0])
    );
    if (match) {
      setSelectedDoctorId(match.id);
      setTimeSlot(match.availableSlots[0] ?? '09:00 AM');
    }
  }, [preselectedSpecialty, doctors]);

  const activeDoctor = doctors.find((d) => d.id === selectedDoctorId) ?? doctors[0];

  const handleBook = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeDoctor) return;
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await api.bookAppointment({
        doctorId: activeDoctor.id,
        appointmentDate,
        timeSlot,
        visitType,
        reason,
      });
      onAppointmentCreated(res.appointment);
      setReason('');
      setSuccessMsg(`Appointment booked with ${res.appointment.doctorName} on ${appointmentDate} at ${timeSlot}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    try {
      const res = await api.updateAppointment(id, { status: 'Cancelled' });
      onAppointmentUpdated(res.appointment);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel appointment.');
    }
  };

  const filteredAppointments = appointments.filter((a) =>
    statusFilter === 'All' ? true : a.status === statusFilter
  );

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Choose Physician */}
        <section className="space-y-4 lg:col-span-7">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Select a Physician
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Choose a specialist and preferred time slot for an in-clinic or video visit.
            </p>
          </div>

          <div className="space-y-3">
            {doctors.map((doc) => {
              const isSelected = activeDoctor?.id === doc.id;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => {
                    setSelectedDoctorId(doc.id);
                    setTimeSlot(doc.availableSlots[0] ?? '09:00 AM');
                  }}
                  className={`flex w-full items-start gap-4 rounded-xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-teal-700 bg-teal-50/40'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-200">
                    {!failedAvatars[doc.id] ? (
                      <img
                        src={doc.avatarUrl}
                        alt={doc.fullName}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedAvatars((prev) => ({ ...prev, [doc.id]: true }))
                        }
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-slate-100">
                        <Stethoscope className="h-6 w-6 text-teal-700" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        {doc.fullName}
                      </h3>
                      {isSelected && (
                        <span className="text-xs font-semibold text-teal-700">Selected</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {doc.specialty} · {doc.roomNumber}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{doc.bio}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Booking Form */}
        <form
          onSubmit={handleBook}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5"
        >
          <div className="border-b border-slate-100 pb-4">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Schedule Consultation
            </h3>
            {activeDoctor && (
              <p className="mt-0.5 text-xs text-slate-500">
                With {activeDoctor.fullName} ({activeDoctor.specialty})
              </p>
            )}
          </div>

          {successMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <span>{successMsg}</span>
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700" htmlFor="apt-date">
              Preferred Date
            </label>
            <input
              id="apt-date"
              type="date"
              required
              min={new Date().toISOString().slice(0, 10)}
              value={appointmentDate}
              onChange={(e) => setAppointmentDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700">Available Time Slot</span>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {(activeDoctor?.availableSlots ?? []).map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setTimeSlot(slot)}
                  className={`rounded-lg border px-2.5 py-2 font-mono text-xs tabular-nums transition-colors ${
                    timeSlot === slot
                      ? 'border-teal-700 bg-teal-700 font-semibold text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700">Consultation Type</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(['In-Person', 'Telehealth'] as VisitType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setVisitType(type)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    visitType === type
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {type === 'Telehealth' ? (
                    <Video className="h-3.5 w-3.5" />
                  ) : (
                    <Calendar className="h-3.5 w-3.5" />
                  )}
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700" htmlFor="apt-reason">
              Reason for Visit
            </label>
            <textarea
              id="apt-reason"
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Briefly describe symptoms, lab follow-up, or prescription renewal..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
          >
            {submitting ? 'Booking...' : 'Confirm Appointment'}
          </button>
        </form>
      </div>

      {/* Appointments Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Your Appointments
          </h3>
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
            No appointments match this filter. Book a visit above to get started.
          </div>
        ) : (
          <div className="mt-2 divide-y divide-slate-100">
            {filteredAppointments.map((apt) => (
              <div
                key={apt.id}
                className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{apt.doctorName}</span>
                    <span className="text-xs text-slate-500">
                      {apt.doctorSpecialty} · {apt.visitType}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-600 tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      {apt.appointmentDate} at {apt.timeSlot}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{apt.reason}</span>
                  </div>
                  {apt.doctorNotes && (
                    <p className="mt-1.5 text-xs text-teal-800">
                      Clinician note: {apt.doctorNotes}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-xs font-semibold ${
                      apt.status === 'Scheduled'
                        ? 'text-teal-700'
                        : apt.status === 'Completed'
                        ? 'text-emerald-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {apt.status}
                  </span>
                  {apt.status === 'Scheduled' && (
                    <button
                      type="button"
                      onClick={() => handleCancel(apt.id)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
