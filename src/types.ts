export type UserRole = 'patient' | 'doctor';

export interface PublicUser {
  id: string;
  role: UserRole;
  email: string;
  fullName: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
  allergies: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  specialty?: string;
  licenseNumber?: string;
  avatarUrl?: string;
  bio?: string;
  roomNumber?: string;
  isSandbox?: boolean;
  createdAt: string;
}

export interface DoctorSummary {
  id: string;
  fullName: string;
  specialty: string;
  bio: string;
  avatarUrl: string;
  roomNumber: string;
  availableSlots: string[];
}

export type AppointmentStatus = 'Scheduled' | 'Completed' | 'Cancelled';
export type VisitType = 'In-Person' | 'Telehealth';

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialty: string;
  appointmentDate: string;
  timeSlot: string;
  visitType: VisitType;
  reason: string;
  status: AppointmentStatus;
  doctorNotes: string;
  createdAt: string;
}

export interface Medication {
  id: string;
  patientId: string;
  prescribedBy: string;
  medicineName: string;
  dosage: string;
  frequency: string;
  scheduleTimes: string[];
  startDate: string;
  endDate: string;
  instructions: string;
  active: boolean;
  takenToday: Record<string, boolean>;
  createdAt: string;
}

export type HealthRecordType =
  | 'Lab Report'
  | 'Diagnosis Summary'
  | 'Prescription'
  | 'Vitals & Checkup'
  | 'Imaging';

export interface ReportAttachment {
  fileName: string;
  mimeType: string;
  dataUrl: string;
}

export interface HealthRecord {
  id: string;
  patientId: string;
  patientName: string;
  recordedBy: string;
  recordType: HealthRecordType;
  title: string;
  summary: string;
  metrics: Array<{ label: string; value: string; unit: string }>;
  attachment?: ReportAttachment;
  recordDate: string;
  createdAt: string;
}

export interface VitalsInput {
  age: number;
  temperatureC: number;
  heartRate: number;
  systolicBp: number;
  spo2: number;
}

export interface MlFeatureContribution {
  feature: string;
  impact: number;
}

export interface DiseaseRiskPrediction {
  condition: string;
  category: string;
  probability: number;
  riskLevel: 'Low' | 'Moderate' | 'Elevated';
  recommendedSpecialty: string;
  matchedIndicators: MlFeatureContribution[];
}

export interface AiSymptomGuidance {
  summary: string;
  urgency: 'Routine Self-Care' | 'Schedule Doctor Visit' | 'Prompt Urgent Evaluation';
  possibleFactors: string[];
  selfCareSteps: string[];
  whenToSeekCare: string[];
  recommendedSpecialty: string;
  disclaimer: string;
}

export interface SymptomAssessment {
  id: string;
  patientId: string;
  symptoms: string[];
  freeText: string;
  vitals: VitalsInput;
  mlPredictions: DiseaseRiskPrediction[];
  aiGuidance: AiSymptomGuidance | null;
  aiError?: string;
  createdAt: string;
}

export interface EmergencyDirectoryItem {
  id: string;
  service: string;
  phone: string;
  availability: string;
  description: string;
  priority: 'critical' | 'urgent' | 'support';
}

export interface MedicineInfoItem {
  id: string;
  name: string;
  genericName: string;
  category: string;
  commonUses: string;
  typicalNotes: string;
  precautions: string;
}

export interface HealthTipItem {
  id: string;
  category: string;
  title: string;
  suggestion: string;
  preventiveBenefit: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}
