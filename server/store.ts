import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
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
  UserRole,
} from '../src/types.ts';

export interface StoredUser extends PublicUser {
  passwordHash: string | null;
}

export interface HealthcareDatabase {
  users: StoredUser[];
  appointments: Appointment[];
  medications: Medication[];
  healthRecords: HealthRecord[];
  symptomAssessments: SymptomAssessment[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'healthcare_db.json');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, originalHex] = storedHash.split(':');
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function toPublicUser(user: StoredUser): PublicUser {
  const { passwordHash: _removed, ...rest } = user;
  return rest;
}

export const DOCTOR_AVAILABILITY: Record<string, string[]> = {
  'doc-huang': ['09:00 AM', '10:30 AM', '01:30 PM', '03:15 PM', '04:45 PM'],
  'doc-chen': ['08:30 AM', '11:00 AM', '02:00 PM', '03:45 PM', '05:00 PM'],
  'doc-sharma': ['09:30 AM', '11:30 AM', '01:00 PM', '02:45 PM', '04:15 PM'],
};

export const EMERGENCY_DIRECTORY: EmergencyDirectoryItem[] = [
  {
    id: 'emg-911',
    service: 'Emergency Medical Services (EMS)',
    phone: '911',
    availability: '24/7 Immediate Dispatch',
    description: 'Call immediately for chest pain, severe shortness of breath, sudden weakness, stroke symptoms, or severe trauma.',
    priority: 'critical',
  },
  {
    id: 'emg-988',
    service: 'Suicide & Crisis Lifeline',
    phone: '988',
    availability: '24/7 Free & Confidential',
    description: 'Call or text 988 for immediate emotional distress, mental health crisis, or substance support.',
    priority: 'urgent',
  },
  {
    id: 'emg-poison',
    service: 'Poison Control Center',
    phone: '1-800-222-1222',
    availability: '24/7 Toxicology Specialists',
    description: 'Immediate guidance for accidental medication overdose, chemical exposure, or adverse drug ingestion.',
    priority: 'urgent',
  },
  {
    id: 'emg-nurse',
    service: 'MedPulse 24/7 Triage Nurse Desk',
    phone: '1-800-555-0194',
    availability: '24/7 Registered Nurse Line',
    description: 'Speak with an on-call clinician for non-life-threatening urgent symptom questions and after-hours care routing.',
    priority: 'support',
  },
];

export const MEDICINE_REFERENCE: MedicineInfoItem[] = [
  {
    id: 'medref-acetaminophen',
    name: 'Acetaminophen (Paracetamol)',
    genericName: 'Acetaminophen',
    category: 'Analgesic & Antipyretic',
    commonUses: 'Relief of mild-to-moderate pain (headache, muscle aches, toothache) and reduction of fever.',
    typicalNotes: 'Commonly available in 325 mg or 500 mg tablets; follow label or clinician maximum daily limits.',
    precautions: 'Avoid exceeding recommended daily limits or combining with alcohol to protect liver health.',
  },
  {
    id: 'medref-ibuprofen',
    name: 'Ibuprofen',
    genericName: 'Ibuprofen (NSAID)',
    category: 'Anti-inflammatory Pain Reliever',
    commonUses: 'Reduces inflammation, joint discomfort, menstrual cramps, fever, and acute muscular pain.',
    typicalNotes: 'Often taken with food or milk to minimize stomach irritation.',
    precautions: 'Use caution if you have stomach ulcers, kidney conditions, hypertension, or take blood thinners.',
  },
  {
    id: 'medref-cetirizine',
    name: 'Cetirizine',
    genericName: 'Cetirizine Hydrochloride',
    category: 'Second-Generation Antihistamine',
    commonUses: 'Relieves seasonal allergy symptoms including sneezing, runny nose, itchy eyes, and mild hives.',
    typicalNotes: 'Usually taken once daily; less sedating than older antihistamines.',
    precautions: 'May cause mild drowsiness in some individuals; check with a clinician before combining with sedatives.',
  },
  {
    id: 'medref-amoxicillin',
    name: 'Amoxicillin',
    genericName: 'Amoxicillin (Penicillin Antibiotic)',
    category: 'Prescription Antibiotic',
    commonUses: 'Prescribed for bacterial infections such as ear infections, strep throat, sinusitis, and certain respiratory or urinary infections.',
    typicalNotes: 'Complete the full prescribed course even if symptoms improve early.',
    precautions: 'Do not take if allergic to penicillin antibiotics; does not treat viral infections such as the common cold.',
  },
  {
    id: 'medref-lisinopril',
    name: 'Lisinopril',
    genericName: 'Lisinopril (ACE Inhibitor)',
    category: 'Cardiovascular / Blood Pressure',
    commonUses: 'Prescribed to manage high blood pressure (hypertension) and support heart function.',
    typicalNotes: 'Typically taken once daily at a consistent time with regular blood pressure monitoring.',
    precautions: 'Report persistent dry cough, dizziness, or swelling of lips/face immediately. Avoid during pregnancy.',
  },
  {
    id: 'medref-metformin',
    name: 'Metformin',
    genericName: 'Metformin Hydrochloride',
    category: 'Metabolic / Blood Glucose',
    commonUses: 'First-line prescription medication to improve insulin sensitivity and manage Type 2 diabetes.',
    typicalNotes: 'Commonly taken with meals to reduce mild gastrointestinal upset.',
    precautions: 'Periodic kidney function and vitamin B12 monitoring may be recommended by your physician.',
  },
  {
    id: 'medref-omeprazole',
    name: 'Omeprazole',
    genericName: 'Omeprazole (Proton Pump Inhibitor)',
    category: 'Gastrointestinal',
    commonUses: 'Reduces stomach acid to relieve frequent heartburn, acid reflux (GERD), and gastric ulcers.',
    typicalNotes: 'Usually taken 30–60 minutes before the first meal of the day.',
    precautions: 'Long-term daily use should be reviewed periodically with a physician.',
  },
  {
    id: 'medref-atorvastatin',
    name: 'Atorvastatin',
    genericName: 'Atorvastatin Calcium (Statin)',
    category: 'Lipid-Lowering Cardiovascular',
    commonUses: 'Lowers LDL cholesterol and triglycerides to reduce long-term cardiovascular risk.',
    typicalNotes: 'Taken once daily; paired with heart-healthy nutrition and exercise.',
    precautions: 'Inform your doctor if you experience unexplained muscle soreness or weakness.',
  },
];

export const DAILY_HEALTH_TIPS: HealthTipItem[] = [
  {
    id: 'tip-hydration',
    category: 'Hydration & Metabolism',
    title: 'Front-Load Morning Hydration',
    suggestion: 'Drink a full glass of water within 30 minutes of waking and aim for steady fluid intake throughout the day rather than catching up late at night.',
    preventiveBenefit: 'Supports blood pressure stability, cognitive focus, kidney filtration, and digestion.',
  },
  {
    id: 'tip-movement',
    category: 'Cardiovascular Fitness',
    title: 'Accumulate 150 Weekly Active Minutes',
    suggestion: 'Break movement into manageable 20–30 minute brisk walks, cycling, or strength sessions five days a week, plus brief 5-minute stretch breaks every hour of sitting.',
    preventiveBenefit: 'Lowers resting heart rate, improves insulin sensitivity, and reduces cardiovascular stress.',
  },
  {
    id: 'tip-sleep',
    category: 'Sleep Hygiene',
    title: 'Keep a Consistent Wake & Wind-Down Window',
    suggestion: 'Target 7–8 hours of sleep with a consistent wake time, dim bright screens 45 minutes before bed, and keep your bedroom cool and dark.',
    preventiveBenefit: 'Regulates stress hormones, immune recovery, and daily blood pressure patterns.',
  },
  {
    id: 'tip-nutrition',
    category: 'Preventive Nutrition',
    title: 'Build Fiber-First Balanced Meals',
    suggestion: 'Fill half your plate with colorful non-starchy vegetables, pair lean protein with whole grains, and keep added sugars and excess sodium moderate.',
    preventiveBenefit: 'Stabilizes post-meal blood glucose spikes and supports healthy LDL/HDL cholesterol ratios.',
  },
  {
    id: 'tip-screening',
    category: 'Preventive Checkups',
    title: 'Track Baseline Vitals & Annual Labs',
    suggestion: 'Log blood pressure, resting pulse, lipid panels, and fasting glucose or HbA1c annually—or more frequently if advised by your clinician.',
    preventiveBenefit: 'Enables early detection of subtle metabolic or blood pressure shifts before symptoms appear.',
  },
  {
    id: 'tip-respiratory',
    category: 'Seasonal Immunity',
    title: 'Practice Hand Hygiene & Indoor Air Circulation',
    suggestion: 'Wash hands thoroughly for 20 seconds before meals and after transit, and ventilate shared indoor spaces during seasonal viral peaks.',
    preventiveBenefit: 'Significantly reduces transmission of upper respiratory viruses and seasonal influenza.',
  },
];

function createSeedDatabase(): HealthcareDatabase {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const users: StoredUser[] = [
    {
      id: 'doc-huang',
      role: 'doctor',
      email: 'sarah.huang@medpulse.clinic',
      passwordHash: null,
      fullName: 'Dr. Sarah Huang, MD',
      phone: '+1 (555) 234-8810',
      dateOfBirth: '1982-05-14',
      gender: 'Female',
      bloodGroup: 'O+',
      allergies: 'None',
      emergencyContactName: 'Clinic Administration',
      emergencyContactPhone: '+1 (555) 234-8800',
      specialty: 'Cardiology',
      licenseNumber: 'MD-CA-48291',
      avatarUrl: '/src/assets/images/doctor_elena_vance_1797056281721.jpg',
      bio: 'Board-certified cardiologist specializing in preventive hypertension care, arrhythmia diagnostics, and cardiac risk management.',
      roomNumber: 'Suite 304',
      isSandbox: true,
      createdAt: now,
    },
    {
      id: 'doc-chen',
      role: 'doctor',
      email: 'kenneth.chen@medpulse.clinic',
      passwordHash: null,
      fullName: 'Dr. Kenneth Chen, MD',
      phone: '+1 (555) 234-8824',
      dateOfBirth: '1985-11-02',
      gender: 'Male',
      bloodGroup: 'A+',
      allergies: 'None',
      emergencyContactName: 'Clinic Administration',
      emergencyContactPhone: '+1 (555) 234-8800',
      specialty: 'Internal Medicine',
      licenseNumber: 'MD-CA-51904',
      avatarUrl: '/src/assets/images/doctor_marcus_chen_1797056281606.jpg',
      bio: 'Internal medicine specialist focused on metabolic wellness, acute diagnostics, chronic condition care, and evidence-based primary medicine.',
      roomNumber: 'Suite 212',
      isSandbox: false,
      createdAt: now,
    },
    {
      id: 'doc-sharma',
      role: 'doctor',
      email: 'priya.sharma@medpulse.clinic',
      passwordHash: null,
      fullName: 'Dr. Priya Sharma, MD',
      phone: '+1 (555) 234-8837',
      dateOfBirth: '1986-08-21',
      gender: 'Female',
      bloodGroup: 'B+',
      allergies: 'None',
      emergencyContactName: 'Clinic Administration',
      emergencyContactPhone: '+1 (555) 234-8800',
      specialty: 'Family Medicine & Pulmonology',
      licenseNumber: 'MD-CA-54312',
      avatarUrl: '/src/assets/images/doctor_priya_nair_1797056281154.jpg',
      bio: 'Family physician and pulmonology consultant caring for respiratory conditions, seasonal illness, allergies, and preventive checkups.',
      roomNumber: 'Suite 108',
      isSandbox: false,
      createdAt: now,
    },
    {
      id: 'pat-demo',
      role: 'patient',
      email: 'maya.lin@example.com',
      passwordHash: null,
      fullName: 'Maya Lin',
      phone: '+1 (555) 890-3341',
      dateOfBirth: '1991-03-19',
      gender: 'Female',
      bloodGroup: 'A+',
      allergies: 'Penicillin (mild rash)',
      emergencyContactName: 'David Lin (Brother)',
      emergencyContactPhone: '+1 (555) 890-9912',
      isSandbox: true,
      createdAt: now,
    },
    {
      id: 'pat-sample-2',
      role: 'patient',
      email: 'robert.alvarez@example.com',
      passwordHash: null,
      fullName: 'Robert Alvarez',
      phone: '+1 (555) 742-1190',
      dateOfBirth: '1974-09-08',
      gender: 'Male',
      bloodGroup: 'O-',
      allergies: 'Sulfa drugs',
      emergencyContactName: 'Elena Alvarez (Spouse)',
      emergencyContactPhone: '+1 (555) 742-1191',
      isSandbox: false,
      createdAt: now,
    },
  ];

  const appointments: Appointment[] = [
    {
      id: 'apt-101',
      patientId: 'pat-demo',
      patientName: 'Maya Lin',
      doctorId: 'doc-huang',
      doctorName: 'Dr. Sarah Huang, MD',
      doctorSpecialty: 'Cardiology',
      appointmentDate: tomorrow,
      timeSlot: '10:30 AM',
      visitType: 'In-Person',
      reason: 'Routine blood pressure follow-up & lipid panel review',
      status: 'Scheduled',
      doctorNotes: 'Bring 7-day home blood pressure cuff log.',
      createdAt: now,
    },
    {
      id: 'apt-102',
      patientId: 'pat-sample-2',
      patientName: 'Robert Alvarez',
      doctorId: 'doc-huang',
      doctorName: 'Dr. Sarah Huang, MD',
      doctorSpecialty: 'Cardiology',
      appointmentDate: today,
      timeSlot: '01:30 PM',
      visitType: 'Telehealth',
      reason: 'Medication titration check & occasional palpitations',
      status: 'Scheduled',
      doctorNotes: '',
      createdAt: now,
    },
    {
      id: 'apt-103',
      patientId: 'pat-demo',
      patientName: 'Maya Lin',
      doctorId: 'doc-sharma',
      doctorName: 'Dr. Priya Sharma, MD',
      doctorSpecialty: 'Family Medicine & Pulmonology',
      appointmentDate: '2026-11-18',
      timeSlot: '09:30 AM',
      visitType: 'In-Person',
      reason: 'Annual preventive physical & spirometry baseline',
      status: 'Completed',
      doctorNotes: 'Vitals stable. Continue regular aerobic exercise and vitamin D supplementation.',
      createdAt: now,
    },
  ];

  const medications: Medication[] = [
    {
      id: 'med-201',
      patientId: 'pat-demo',
      prescribedBy: 'Dr. Sarah Huang, MD',
      medicineName: 'Lisinopril',
      dosage: '10 mg',
      frequency: 'Once daily',
      scheduleTimes: ['08:00'],
      startDate: '2026-10-01',
      endDate: '2027-04-01',
      instructions: 'Take each morning with water; monitor blood pressure weekly.',
      active: true,
      takenToday: { '08:00': true },
      createdAt: now,
    },
    {
      id: 'med-202',
      patientId: 'pat-demo',
      prescribedBy: 'Dr. Priya Sharma, MD',
      medicineName: 'Vitamin D3 (Cholecalciferol)',
      dosage: '2000 IU',
      frequency: 'Once daily',
      scheduleTimes: ['13:00'],
      startDate: '2026-11-18',
      endDate: '2027-05-18',
      instructions: 'Take with lunch for optimal absorption.',
      active: true,
      takenToday: { '13:00': false },
      createdAt: now,
    },
    {
      id: 'med-203',
      patientId: 'pat-demo',
      prescribedBy: 'Dr. Kenneth Chen, MD',
      medicineName: 'Magnesium Glycinate',
      dosage: '200 mg',
      frequency: 'Evening',
      scheduleTimes: ['21:00'],
      startDate: '2026-11-20',
      endDate: '2027-02-20',
      instructions: 'Take 1 hour before bedtime for muscle relaxation and sleep quality.',
      active: true,
      takenToday: { '21:00': false },
      createdAt: now,
    },
  ];

  const healthRecords: HealthRecord[] = [
    {
      id: 'rec-301',
      patientId: 'pat-demo',
      patientName: 'Maya Lin',
      recordedBy: 'Dr. Sarah Huang, MD',
      recordType: 'Lab Report',
      title: 'Comprehensive Metabolic & Lipid Panel',
      summary: 'Fasting lipid panel and metabolic markers within healthy clinical ranges. HDL improved by 6 mg/dL since prior visit.',
      metrics: [
        { label: 'Total Cholesterol', value: '176', unit: 'mg/dL' },
        { label: 'LDL Cholesterol', value: '98', unit: 'mg/dL' },
        { label: 'HDL Cholesterol', value: '62', unit: 'mg/dL' },
        { label: 'Fasting Glucose', value: '89', unit: 'mg/dL' },
        { label: 'HbA1c', value: '5.2', unit: '%' },
      ],
      recordDate: '2026-11-25',
      createdAt: now,
    },
    {
      id: 'rec-302',
      patientId: 'pat-demo',
      patientName: 'Maya Lin',
      recordedBy: 'Dr. Priya Sharma, MD',
      recordType: 'Vitals & Checkup',
      title: 'Annual Preventive Wellness Checkup',
      summary: 'Normal cardiopulmonary exam with clear lung fields bilaterally. Recommended continued hydration and routine annual follow-up.',
      metrics: [
        { label: 'Blood Pressure', value: '118/76', unit: 'mmHg' },
        { label: 'Resting Pulse', value: '68', unit: 'bpm' },
        { label: 'SpO2', value: '99', unit: '%' },
        { label: 'Temperature', value: '36.7', unit: '°C' },
      ],
      recordDate: '2026-11-18',
      createdAt: now,
    },
    {
      id: 'rec-303',
      patientId: 'pat-sample-2',
      patientName: 'Robert Alvarez',
      recordedBy: 'Dr. Sarah Huang, MD',
      recordType: 'Diagnosis Summary',
      title: 'Mild Essential Hypertension Management',
      summary: 'Initiated lifestyle sodium reduction and ambulatory BP monitoring. Follow-up telehealth consult scheduled.',
      metrics: [
        { label: 'Blood Pressure', value: '138/86', unit: 'mmHg' },
        { label: 'Resting Pulse', value: '76', unit: 'bpm' },
      ],
      recordDate: '2026-12-01',
      createdAt: now,
    },
  ];

  const symptomAssessments: SymptomAssessment[] = [];

  return {
    users,
    appointments,
    medications,
    healthRecords,
    symptomAssessments,
  };
}

let cachedDb: HealthcareDatabase | null = null;

export function getDb(): HealthcareDatabase {
  if (cachedDb) return cachedDb;
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as HealthcareDatabase;
      if (parsed && Array.isArray(parsed.users)) {
        cachedDb = parsed;
        return cachedDb;
      }
    }
  } catch (err) {
    console.error('Failed to read local store, reinitializing:', err);
  }
  cachedDb = createSeedDatabase();
  persistDb();
  return cachedDb;
}

export function persistDb(): void {
  if (!cachedDb) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(cachedDb, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

export function getDoctorsList(): DoctorSummary[] {
  const db = getDb();
  return db.users
    .filter((u) => u.role === 'doctor')
    .map((doc) => ({
      id: doc.id,
      fullName: doc.fullName,
      specialty: doc.specialty || 'General Medicine',
      bio: doc.bio || 'Board-certified physician at MedPulse Clinic.',
      avatarUrl: doc.avatarUrl || '/src/assets/images/doctor_marcus_chen_1797056281606.jpg',
      roomNumber: doc.roomNumber || 'Suite 200',
      availableSlots: DOCTOR_AVAILABILITY[doc.id] || ['09:00 AM', '11:00 AM', '02:00 PM', '04:00 PM'],
    }));
}

export function seedStarterRecordsForPatient(patientId: string, patientName: string): void {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);
  const now = new Date().toISOString();

  db.healthRecords.unshift({
    id: `rec-${crypto.randomUUID().slice(0, 8)}`,
    patientId,
    patientName,
    recordedBy: 'MedPulse Intake Screening',
    recordType: 'Vitals & Checkup',
    title: 'Initial Patient Baseline Profile',
    summary: 'Initial onboarding health record created upon patient registration. Ready for clinician updates and lab uploads.',
    metrics: [
      { label: 'Blood Pressure', value: '120/78', unit: 'mmHg' },
      { label: 'Resting Pulse', value: '72', unit: 'bpm' },
      { label: 'SpO2', value: '99', unit: '%' },
    ],
    recordDate: today,
    createdAt: now,
  });

  db.medications.unshift({
    id: `med-${crypto.randomUUID().slice(0, 8)}`,
    patientId,
    prescribedBy: 'Preventive Care Schedule',
    medicineName: 'Daily Multivitamin',
    dosage: '1 tablet',
    frequency: 'Once daily',
    scheduleTimes: ['08:30'],
    startDate: today,
    endDate: '2027-12-31',
    instructions: 'Take after breakfast with a glass of water.',
    active: true,
    takenToday: { '08:30': false },
    createdAt: now,
  });

  persistDb();
}

export function findSandboxUser(role: UserRole): StoredUser | undefined {
  const db = getDb();
  return db.users.find((u) => u.role === role && u.isSandbox);
}
