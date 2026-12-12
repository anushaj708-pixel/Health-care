import { useState, type FormEvent } from 'react';
import {
  Activity,
  ArrowRight,
  Calendar,
  FileText,
  PhoneCall,
  Pill,
  ShieldAlert,
  Stethoscope,
  UserPlus,
} from 'lucide-react';
import { api, setAuthToken } from '../lib/api.ts';
import type { DoctorSummary, EmergencyDirectoryItem, PublicUser, UserRole } from '../types.ts';

interface AuthPortalProps {
  doctors: DoctorSummary[];
  emergencyDirectory: EmergencyDirectoryItem[];
  onAuthenticated: (user: PublicUser) => void;
}

export function AuthPortal({
  doctors,
  emergencyDirectory,
  onAuthenticated,
}: AuthPortalProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<UserRole>('patient');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedDocs, setFailedDocs] = useState<Record<string, boolean>>({});

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Registration fields
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('1994-06-15');
  const [gender, setGender] = useState('Female');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [allergies, setAllergies] = useState('None');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [specialty, setSpecialty] = useState('Internal Medicine');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [includeStarterRecords, setIncludeStarterRecords] = useState(true);

  const scrollToAuth = (mode: 'login' | 'register', nextRole: UserRole = 'patient') => {
    setAuthMode(mode);
    setRole(nextRole);
    setError(null);
    const el = document.getElementById('access-portal');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.login(loginEmail, loginPassword);
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.register({
        role,
        email: regEmail,
        password: regPassword,
        fullName,
        phone,
        dateOfBirth,
        gender,
        bloodGroup,
        allergies,
        emergencyContactName,
        emergencyContactPhone,
        specialty,
        licenseNumber,
        includeStarterRecords,
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleSandbox = async (sandboxRole: UserRole) => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.sandboxLogin(sandboxRole);
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open demo profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            MedPulse Health
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#capabilities"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#physicians"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Physicians
            </a>
            <a
              href="#access-portal"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Patient Portal
            </a>
            <a
              href="#emergency-support"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Emergency
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => scrollToAuth('login', 'patient')}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="mx-auto max-w-7xl px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <p className="text-xs font-medium tracking-wide text-teal-700">
                  Smart Clinical Care · Symptom Intelligence · Health Records
                </p>
                <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl [text-wrap:balance]">
                  Understand your symptoms and coordinate care in one place.
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
                  MedPulse pairs machine-learning health risk scoring and AI-guided symptom
                  summaries with direct physician scheduling, daily medication schedules, and
                  organized medical records.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => scrollToAuth('register', 'patient')}
                    className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
                  >
                    <UserPlus className="h-4 w-4" />
                    Register as Patient
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSandbox('patient')}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    Explore Patient Demo
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSandbox('doctor')}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    <Stethoscope className="h-4 w-4" />
                    Explore Doctor Dashboard
                  </button>
                </div>
              </div>

              <div className="mt-8 border-t border-slate-200 pt-5">
                <p className="text-xs leading-relaxed text-slate-500">
                  Clinical Notice: AI symptom insights and machine-learning risk indicators provide
                  informational support only and are not a medical diagnosis. Always consult a
                  qualified healthcare professional.
                </p>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_clinic_consultation_1797056280916.jpg"
                    alt="Sunlit MedPulse outpatient clinic reception and consultation space"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover lg:h-full"
                  />
                ) : (
                  <div className="flex h-full min-h-[300px] flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-teal-50 p-8 text-center">
                    <Activity className="h-10 w-10 text-teal-700" />
                    <p className="mt-3 font-display text-lg font-semibold text-slate-800">
                      MedPulse Outpatient Care Center
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Preventive diagnostics, telehealth, and coordinated records
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-Column Full-Width Capability Strip */}
          <div
            id="capabilities"
            className="mt-12 grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4"
          >
            <div className="p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Activity className="h-4 w-4 text-teal-700" />
                <span>AI Symptom & ML Risk</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Weighted clinical risk scoring across 10 conditions paired with plain-language AI
                care guidance.
              </p>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Calendar className="h-4 w-4 text-teal-700" />
                <span>Doctor Appointments</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Book in-person or telehealth slots with cardiologists, internists, and family
                physicians.
              </p>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Pill className="h-4 w-4 text-teal-700" />
                <span>Medication Schedules</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Track prescribed dosages, daily timing reminders, and real-time adherence logs.
              </p>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <FileText className="h-4 w-4 text-teal-700" />
                <span>Unified Health Records</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Lab panels, vitals history, and physician notes stored cleanly for both patient and
                clinician review.
              </p>
            </div>
          </div>
        </section>

        {/* Physicians Directory */}
        <section id="physicians" className="border-t border-slate-200 bg-white py-14">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                  Clinical Care Team
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Board-certified specialists available for scheduled outpatient and telehealth visits.
                </p>
              </div>
              <button
                type="button"
                onClick={() => scrollToAuth('register', 'patient')}
                className="text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
              >
                Register to book an appointment
              </button>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {doctors.map((doc) => (
                <article
                  key={doc.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                >
                  <div className="aspect-square w-full overflow-hidden bg-slate-200">
                    {!failedDocs[doc.id] ? (
                      <img
                        src={doc.avatarUrl}
                        alt={doc.fullName}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedDocs((prev) => ({ ...prev, [doc.id]: true }))
                        }
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 p-6 text-center">
                        <Stethoscope className="h-10 w-10 text-teal-700" />
                        <span className="mt-2 text-sm font-medium text-slate-700">
                          {doc.fullName}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="bg-white p-6">
                    <h3 className="font-display text-lg font-semibold text-slate-900">
                      {doc.fullName}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      <span>{doc.specialty}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{doc.roomNumber}</span>
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{doc.bio}</p>
                    <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500 tabular-nums">
                      Next slots: {doc.availableSlots.slice(0, 3).join(' · ')}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Access & Registration Portal */}
        <section id="access-portal" className="border-t border-slate-200 bg-slate-50 py-14">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                Patient & Clinician Access
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Create a personal patient profile to run symptom evaluations, book doctor visits,
                manage medications, and store health records, or sign in to a clinician account.
              </p>

              <div className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-sm font-semibold text-slate-900">Quick Interactive Previews</h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  Test both perspectives right away with pre-populated appointments, lab reports,
                  and medication schedules.
                </p>
                <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
                  <button
                    type="button"
                    onClick={() => handleSandbox('patient')}
                    disabled={loading}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60"
                  >
                    <span>Sign in as Sample Patient (Maya Lin)</span>
                    <ArrowRight className="h-4 w-4 text-teal-700" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSandbox('doctor')}
                    disabled={loading}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60"
                  >
                    <span>Sign in as Clinician (Dr. Sarah Huang)</span>
                    <ArrowRight className="h-4 w-4 text-teal-700" />
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
                  <div className="inline-flex rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('login');
                        setError(null);
                      }}
                      className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                        authMode === 'login'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('register');
                        setError(null);
                      }}
                      className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                        authMode === 'register'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Create Account
                    </button>
                  </div>

                  {authMode === 'register' && (
                    <div className="inline-flex rounded-lg bg-slate-100 p-1">
                      <button
                        type="button"
                        onClick={() => setRole('patient')}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          role === 'patient'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Patient Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => setRole('doctor')}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          role === 'doctor'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Doctor Profile
                      </button>
                    </div>
                  )}
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                  >
                    {error}
                  </div>
                )}

                {authMode === 'login' ? (
                  <form onSubmit={handleLogin} className="mt-6 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700" htmlFor="login-email">
                        Email Address
                      </label>
                      <input
                        id="login-email"
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700" htmlFor="login-password">
                        Password
                      </label>
                      <input
                        id="login-password"
                        type="password"
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
                    >
                      {loading ? 'Signing in...' : 'Sign In'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleRegister} className="mt-6 space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-sm font-medium text-slate-700" htmlFor="reg-name">
                          Full Name
                        </label>
                        <input
                          id="reg-name"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder={role === 'doctor' ? 'Dr. Jordan Patel' : 'Alex Morgan'}
                          className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700" htmlFor="reg-email">
                          Email Address
                        </label>
                        <input
                          id="reg-email"
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700" htmlFor="reg-password">
                          Password (min 6 chars)
                        </label>
                        <input
                          id="reg-password"
                          type="password"
                          required
                          minLength={6}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Create a secure password"
                          className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700" htmlFor="reg-phone">
                          Phone Number
                        </label>
                        <input
                          id="reg-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+1 (555) 234-5678"
                          className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
                        />
                      </div>
                    </div>

                    {role === 'patient' ? (
                      <>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          <div>
                            <label className="block text-sm font-medium text-slate-700" htmlFor="reg-dob">
                              Date of Birth
                            </label>
                            <input
                              id="reg-dob"
                              type="date"
                              value={dateOfBirth}
                              onChange={(e) => setDateOfBirth(e.target.value)}
                              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-slate-700" htmlFor="reg-gender">
                              Gender
                            </label>
                            <select
                              id="reg-gender"
                              value={gender}
                              onChange={(e) => setGender(e.target.value)}
                              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                            >
                              <option value="Female">Female</option>
                              <option value="Male">Male</option>
                              <option value="Non-binary">Non-binary</option>
                              <option value="Prefer not to say">Prefer not to say</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-slate-700" htmlFor="reg-blood">
                              Blood Group
                            </label>
                            <select
                              id="reg-blood"
                              value={bloodGroup}
                              onChange={(e) => setBloodGroup(e.target.value)}
                              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                            >
                              {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                                <option key={bg} value={bg}>
                                  {bg}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          <div>
                            <label className="block text-sm font-medium text-slate-700" htmlFor="reg-allergies">
                              Known Allergies
                            </label>
                            <input
                              id="reg-allergies"
                              type="text"
                              value={allergies}
                              onChange={(e) => setAllergies(e.target.value)}
                              placeholder="e.g. Penicillin, Peanuts, None"
                              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-slate-700" htmlFor="reg-ec-name">
                              Emergency Contact Name
                            </label>
                            <input
                              id="reg-ec-name"
                              type="text"
                              value={emergencyContactName}
                              onChange={(e) => setEmergencyContactName(e.target.value)}
                              placeholder="Contact person"
                              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-slate-700" htmlFor="reg-ec-phone">
                              Emergency Contact Phone
                            </label>
                            <input
                              id="reg-ec-phone"
                              type="tel"
                              value={emergencyContactPhone}
                              onChange={(e) => setEmergencyContactPhone(e.target.value)}
                              placeholder="+1 (555) 000-0000"
                              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                            />
                          </div>
                        </div>

                        <label className="flex items-center gap-2.5 text-sm text-slate-600">
                          <input
                            type="checkbox"
                            checked={includeStarterRecords}
                            onChange={(e) => setIncludeStarterRecords(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                          />
                          <span>Include starter baseline vitals record and daily supplement reminder</span>
                        </label>
                      </>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-sm font-medium text-slate-700" htmlFor="reg-specialty">
                            Medical Specialty
                          </label>
                          <select
                            id="reg-specialty"
                            value={specialty}
                            onChange={(e) => setSpecialty(e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                          >
                            <option value="Internal Medicine">Internal Medicine</option>
                            <option value="Cardiology">Cardiology</option>
                            <option value="Family Medicine & Pulmonology">
                              Family Medicine & Pulmonology
                            </option>
                            <option value="Pediatrics">Pediatrics</option>
                            <option value="Neurology">Neurology</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-700" htmlFor="reg-license">
                            Medical License Number
                          </label>
                          <input
                            id="reg-license"
                            type="text"
                            required
                            value={licenseNumber}
                            onChange={(e) => setLicenseNumber(e.target.value)}
                            placeholder="MD-CA-00000"
                            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
                    >
                      {loading
                        ? 'Creating Profile...'
                        : role === 'doctor'
                        ? 'Register Clinician Account'
                        : 'Register Patient Profile'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Emergency Support Directory */}
        <section id="emergency-support" className="border-t border-slate-200 bg-white py-14">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                  24/7 Emergency Support Contacts
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  If you or someone nearby experiences chest pain, difficulty breathing, sudden
                  numbness, or a severe medical emergency, seek immediate emergency care.
                </p>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {emergencyDirectory.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-5"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-500">{item.availability}</div>
                    <h3 className="mt-1 font-display text-base font-semibold text-slate-900">
                      {item.service}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                  <a
                    href={`tel:${item.phone.replace(/[^0-9+]/g, '')}`}
                    className={`mt-5 inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold tabular-nums transition-colors ${
                      item.priority === 'critical'
                        ? 'bg-red-600 text-white hover:bg-red-700'
                        : 'border border-slate-300 bg-white text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <PhoneCall className="h-4 w-4" />
                    Call {item.phone}
                  </a>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <span>MedPulse Smart Healthcare Management System</span>
          <span>
            Informational support only — not a substitute for professional medical diagnosis or
            treatment.
          </span>
        </div>
      </footer>
    </div>
  );
}
