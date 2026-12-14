import type {
  Appointment,
  DoctorSummary,
  EmergencyDirectoryItem,
  HealthRecord,
  HealthRecordType,
  HealthTipItem,
  Medication,
  MedicineInfoItem,
  PublicUser,
  ReportAttachment,
  SymptomAssessment,
  UserRole,
  VisitType,
  VitalsInput,
} from '../types.ts';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function requestJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(url, { ...init, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

export const api = {
  getDoctors: () => requestJson<{ doctors: DoctorSummary[] }>('/api/doctors'),
  getEmergencyDirectory: () =>
    requestJson<{ directory: EmergencyDirectoryItem[] }>('/api/emergency'),
  getSymptomCatalog: () =>
    requestJson<{
      catalog: Array<{ id: string; label: string; system: string }>;
    }>('/api/symptoms/catalog'),
  getMedicineInfo: () =>
    requestJson<{ medicines: MedicineInfoItem[] }>('/api/medicines/info'),
  getHealthTips: () =>
    requestJson<{ tips: HealthTipItem[] }>('/api/health-tips'),

  sendHealthChat: (messages: Array<{ role: 'user' | 'assistant'; content: string }>) =>
    requestJson<{ reply: string; disclaimer: string }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ messages }),
    }),

  lookupMedicine: (query: string) =>
    requestJson<{ medicine: MedicineInfoItem }>('/api/ai/medicine-info', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  register: (payload: {
    role: UserRole;
    email: string;
    password: string;
    fullName: string;
    phone?: string;
    dateOfBirth?: string;
    gender?: string;
    bloodGroup?: string;
    allergies?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    specialty?: string;
    licenseNumber?: string;
    includeStarterRecords?: boolean;
  }) =>
    requestJson<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (email: string, password: string) =>
    requestJson<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  sandboxLogin: (role: UserRole) =>
    requestJson<AuthResponse>('/api/auth/sandbox', {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),

  getMe: () => requestJson<{ user: PublicUser }>('/api/me'),
  updateMe: (payload: Partial<PublicUser>) =>
    requestJson<{ user: PublicUser }>('/api/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getAssessments: () =>
    requestJson<{ assessments: SymptomAssessment[] }>('/api/assessments'),
  runSymptomCheck: (payload: {
    symptoms: string[];
    freeText: string;
    vitals: VitalsInput;
  }) =>
    requestJson<{ assessment: SymptomAssessment }>('/api/ai/symptom-check', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAppointments: () =>
    requestJson<{ appointments: Appointment[] }>('/api/appointments'),
  bookAppointment: (payload: {
    doctorId: string;
    appointmentDate: string;
    timeSlot: string;
    visitType: VisitType;
    reason: string;
  }) =>
    requestJson<{ appointment: Appointment }>('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAppointment: (
    id: string,
    payload: { status?: Appointment['status']; doctorNotes?: string }
  ) =>
    requestJson<{ appointment: Appointment }>(`/api/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getMedications: (patientId?: string) =>
    requestJson<{ medications: Medication[] }>(
      patientId ? `/api/medications?patientId=${encodeURIComponent(patientId)}` : '/api/medications'
    ),
  createMedication: (payload: {
    patientId?: string;
    medicineName: string;
    dosage: string;
    frequency: string;
    scheduleTimes: string[];
    startDate?: string;
    endDate?: string;
    instructions?: string;
  }) =>
    requestJson<{ medication: Medication }>('/api/medications', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  toggleMedicationDose: (id: string, time: string) =>
    requestJson<{ medication: Medication }>(`/api/medications/${id}/toggle`, {
      method: 'PATCH',
      body: JSON.stringify({ time }),
    }),
  deleteMedication: (id: string) =>
    requestJson<{ deleted: boolean }>(`/api/medications/${id}`, {
      method: 'DELETE',
    }),

  getRecords: (patientId?: string) =>
    requestJson<{ records: HealthRecord[] }>(
      patientId ? `/api/records?patientId=${encodeURIComponent(patientId)}` : '/api/records'
    ),
  createRecord: (payload: {
    patientId?: string;
    recordType: HealthRecordType;
    title: string;
    summary: string;
    metrics: Array<{ label: string; value: string; unit: string }>;
    attachment?: ReportAttachment;
    recordDate?: string;
  }) =>
    requestJson<{ record: HealthRecord }>('/api/records', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getDoctorPatients: () =>
    requestJson<{ patients: PublicUser[] }>('/api/doctor/patients'),
  getDoctorPatientChart: (patientId: string) =>
    requestJson<{
      patient: PublicUser;
      records: HealthRecord[];
      medications: Medication[];
      appointments: Appointment[];
      assessments: SymptomAssessment[];
    }>(`/api/doctor/patients/${encodeURIComponent(patientId)}/chart`),
};
