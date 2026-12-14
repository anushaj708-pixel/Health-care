import { useEffect, useState } from 'react';
import {
  Activity,
  Calendar,
  FileText,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Pill,
  ShieldAlert,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import { api, setAuthToken } from './lib/api.ts';
import { AuthPortal } from './components/AuthPortal.tsx';
import { PatientOverviewView, type PatientTab } from './components/PatientOverviewView.tsx';
import { SymptomCheckerView } from './components/SymptomCheckerView.tsx';
import { HealthChatbotView } from './components/HealthChatbotView.tsx';
import { AppointmentsView } from './components/AppointmentsView.tsx';
import { MedicationsView } from './components/MedicationsView.tsx';
import { HealthRecordsView } from './components/HealthRecordsView.tsx';
import { EmergencyView } from './components/EmergencyView.tsx';
import { DoctorDashboardView } from './components/DoctorDashboardView.tsx';
import type {
  Appointment,
  DoctorSummary,
  EmergencyDirectoryItem,
  HealthRecord,
  HealthTipItem,
  Medication,
  MedicineInfoItem,
  PublicUser,
  SymptomAssessment,
} from './types.ts';

type DoctorTab = 'queue' | 'patients' | 'emergency';

export default function App() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [doctors, setDoctors] = useState<DoctorSummary[]>([]);
  const [emergencyDirectory, setEmergencyDirectory] = useState<EmergencyDirectoryItem[]>([]);
  const [symptomCatalog, setSymptomCatalog] = useState<
    Array<{ id: string; label: string; system: string }>
  >([]);
  const [medicineReference, setMedicineReference] = useState<MedicineInfoItem[]>([]);
  const [healthTips, setHealthTips] = useState<HealthTipItem[]>([]);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [assessments, setAssessments] = useState<SymptomAssessment[]>([]);

  const [patientTab, setPatientTab] = useState<PatientTab>('overview');
  const [doctorTab, setDoctorTab] = useState<DoctorTab>('queue');
  const [preselectedSpecialty, setPreselectedSpecialty] = useState<string | undefined>(
    undefined
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.getDoctors(),
      api.getEmergencyDirectory(),
      api.getSymptomCatalog(),
      api.getMedicineInfo(),
      api.getHealthTips(),
    ])
      .then(([docRes, emgRes, catRes, medInfoRes, tipsRes]) => {
        setDoctors(docRes.doctors);
        setEmergencyDirectory(emgRes.directory);
        setSymptomCatalog(catRes.catalog);
        setMedicineReference(medInfoRes.medicines);
        setHealthTips(tipsRes.tips);
      })
      .catch((err) => {
        console.error('Failed to load initial metadata:', err);
      });
  }, []);

  const loadWorkspaceData = async (activeUser: PublicUser) => {
    setLoadingWorkspace(true);
    setWorkspaceError(null);
    try {
      if (activeUser.role === 'doctor') {
        const aptRes = await api.getAppointments();
        setAppointments(aptRes.appointments);
      } else {
        const [aptRes, medRes, recRes, asmRes] = await Promise.all([
          api.getAppointments(),
          api.getMedications(),
          api.getRecords(),
          api.getAssessments(),
        ]);
        setAppointments(aptRes.appointments);
        setMedications(medRes.medications);
        setRecords(recRes.records);
        setAssessments(asmRes.assessments);
      }
    } catch (err) {
      setWorkspaceError(
        err instanceof Error ? err.message : 'Unable to load clinical workspace data.'
      );
    } finally {
      setLoadingWorkspace(false);
    }
  };

  const handleAuthenticated = (authedUser: PublicUser) => {
    setUser(authedUser);
    setPatientTab('overview');
    setDoctorTab('queue');
    loadWorkspaceData(authedUser);
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setUser(null);
    setAppointments([]);
    setMedications([]);
    setRecords([]);
    setAssessments([]);
    setMobileMenuOpen(false);
  };

  if (!user) {
    return (
      <AuthPortal
        doctors={doctors}
        emergencyDirectory={emergencyDirectory}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const patientNav: Array<{ id: PatientTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'symptom-ai', label: 'Symptom AI & ML Risk', icon: HeartPulse },
    { id: 'health-chat', label: 'AI Health Chatbot', icon: MessageSquare },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    { id: 'medications', label: 'Medicines & Info', icon: Pill },
    { id: 'records', label: 'Medical Reports', icon: FileText },
    { id: 'emergency', label: 'Emergency & Profile', icon: ShieldAlert },
  ];

  const doctorNav: Array<{ id: DoctorTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'queue', label: 'Appointment Queue', icon: Calendar },
    { id: 'patients', label: 'Patient Directory', icon: Users },
    { id: 'emergency', label: 'Emergency & Profile', icon: ShieldAlert },
  ];

  const currentTitle =
    user.role === 'doctor'
      ? doctorNav.find((n) => n.id === doctorTab)?.label ?? 'Clinician Portal'
      : patientNav.find((n) => n.id === patientTab)?.label ?? 'Patient Portal';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Sidebar Navigation (Desktop) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="border-b border-slate-200 px-6 py-5">
          <div className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-slate-900">
            <Activity className="h-5 w-5 text-teal-700" />
            <span>MedPulse Health</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {user.role === 'doctor' ? 'Clinician Workspace' : 'Patient Care Portal'}
          </p>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {user.role === 'patient'
            ? patientNav.map((item) => {
                const Icon = item.icon;
                const active = patientTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setPatientTab(item.id);
                      setPreselectedSpecialty(undefined);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-teal-50 text-teal-900'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-teal-700' : 'text-slate-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })
            : doctorNav.map((item) => {
                const Icon = item.icon;
                const active = doctorTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDoctorTab(item.id)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-teal-50 text-teal-900'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-teal-700' : 'text-slate-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="mb-3 px-2">
            <div className="truncate text-sm font-semibold text-slate-900">{user.fullName}</div>
            <div className="truncate text-xs text-slate-500">
              {user.role === 'doctor' ? user.specialty || 'Physician' : user.email}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4 text-slate-500" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-50 flex w-72 flex-col bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <span className="font-display text-base font-bold text-slate-900">
                MedPulse Health
              </span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-4 flex-1 space-y-1">
              {user.role === 'patient'
                ? patientNav.map((item) => {
                    const Icon = item.icon;
                    const active = patientTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setPatientTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                          active ? 'bg-teal-50 text-teal-900' : 'text-slate-700'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })
                : doctorNav.map((item) => {
                    const Icon = item.icon;
                    const active = doctorTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setDoctorTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                          active ? 'bg-teal-50 text-teal-900' : 'text-slate-700'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
            </nav>
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-4 px-6 py-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-slate-400">
                  {user.role === 'doctor' ? 'Clinician' : 'Patient'}
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  /
                </span>
                <h1 className="font-display font-semibold text-slate-900">{currentTitle}</h1>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {user.role === 'patient' ? (
                <button
                  type="button"
                  onClick={() => setPatientTab('emergency')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 whitespace-nowrap shrink-0"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Emergency 911
                </button>
              ) : (
                <div className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <Stethoscope className="h-4 w-4 text-teal-700" />
                  <span>{user.fullName}</span>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
          {workspaceError && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {workspaceError}
            </div>
          )}

          {loadingWorkspace ? (
            <div className="space-y-4">
              <div className="h-24 animate-pulse rounded-xl bg-slate-200" />
              <div className="h-64 animate-pulse rounded-xl bg-slate-200" />
            </div>
          ) : user.role === 'doctor' ? (
            doctorTab === 'emergency' ? (
              <EmergencyView
                user={user}
                directory={emergencyDirectory}
                onUserUpdated={setUser}
              />
            ) : (
              <DoctorDashboardView
                appointments={appointments}
                initialSection={doctorTab === 'patients' ? 'patients' : 'queue'}
                onAppointmentUpdated={(updated) =>
                  setAppointments((prev) =>
                    prev.map((a) => (a.id === updated.id ? updated : a))
                  )
                }
              />
            )
          ) : (
            <>
              {patientTab === 'overview' && (
                <PatientOverviewView
                  user={user}
                  appointments={appointments}
                  medications={medications}
                  records={records}
                  assessments={assessments}
                  healthTips={healthTips}
                  onNavigate={(tab) => setPatientTab(tab)}
                  onMedicationUpdated={(updated) =>
                    setMedications((prev) =>
                      prev.map((m) => (m.id === updated.id ? updated : m))
                    )
                  }
                />
              )}

              {patientTab === 'symptom-ai' && (
                <SymptomCheckerView
                  user={user}
                  catalog={symptomCatalog}
                  assessments={assessments}
                  onAssessmentAdded={(asm) => setAssessments((prev) => [asm, ...prev])}
                  onBookSpecialty={(spec) => {
                    setPreselectedSpecialty(spec);
                    setPatientTab('appointments');
                  }}
                />
              )}

              {patientTab === 'health-chat' && <HealthChatbotView />}

              {patientTab === 'appointments' && (
                <AppointmentsView
                  doctors={doctors}
                  appointments={appointments}
                  preselectedSpecialty={preselectedSpecialty}
                  onAppointmentCreated={(apt) =>
                    setAppointments((prev) => [apt, ...prev])
                  }
                  onAppointmentUpdated={(updated) =>
                    setAppointments((prev) =>
                      prev.map((a) => (a.id === updated.id ? updated : a))
                    )
                  }
                />
              )}

              {patientTab === 'medications' && (
                <MedicationsView
                  medications={medications}
                  medicineReference={medicineReference}
                  onMedicationCreated={(med) =>
                    setMedications((prev) => [med, ...prev])
                  }
                  onMedicationUpdated={(updated) =>
                    setMedications((prev) =>
                      prev.map((m) => (m.id === updated.id ? updated : m))
                    )
                  }
                  onMedicationDeleted={(id) =>
                    setMedications((prev) => prev.filter((m) => m.id !== id))
                  }
                />
              )}

              {patientTab === 'records' && (
                <HealthRecordsView
                  records={records}
                  onRecordCreated={(rec) => setRecords((prev) => [rec, ...prev])}
                />
              )}

              {patientTab === 'emergency' && (
                <EmergencyView
                  user={user}
                  directory={emergencyDirectory}
                  onUserUpdated={setUser}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
