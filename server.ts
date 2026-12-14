import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import 'dotenv/config';

import {
  DAILY_HEALTH_TIPS,
  EMERGENCY_DIRECTORY,
  MEDICINE_REFERENCE,
  findSandboxUser,
  getDb,
  getDoctorsList,
  hashPassword,
  persistDb,
  seedStarterRecordsForPatient,
  toPublicUser,
  verifyPassword,
} from './server/store.ts';
import { predictDiseaseRisks, SYMPTOM_CATALOG } from './server/mlPredictor.ts';
import {
  answerHealthQuestion,
  generateSymptomGuidance,
  lookupMedicineInfo,
} from './server/geminiService.ts';
import type {
  AppointmentStatus,
  HealthRecordType,
  ReportAttachment,
  UserRole,
  VisitType,
  VitalsInput,
} from './src/types.ts';

const PORT = 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

interface TokenPayload {
  userId: string;
  role: UserRole;
  exp: number;
}

interface AuthRequest extends Request {
  auth?: TokenPayload;
}

function signSessionToken(userId: string, role: UserRole): string {
  const payload: TokenPayload = {
    userId,
    role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenPayload;
    if (!parsed.userId || !parsed.role || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireDoctor(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.auth || req.auth.role !== 'doctor') {
    res.status(403).json({ error: 'Clinician access required.' });
    return;
  }
  next();
}

function sanitizeStr(value: unknown, maxLen = 400): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Public metadata endpoints
  app.get('/api/doctors', (_req, res) => {
    res.json({ doctors: getDoctorsList() });
  });

  app.get('/api/emergency', (_req, res) => {
    res.json({ directory: EMERGENCY_DIRECTORY });
  });

  app.get('/api/symptoms/catalog', (_req, res) => {
    res.json({ catalog: SYMPTOM_CATALOG });
  });

  app.get('/api/medicines/info', (_req, res) => {
    res.json({ medicines: MEDICINE_REFERENCE });
  });

  app.get('/api/health-tips', (_req, res) => {
    res.json({ tips: DAILY_HEALTH_TIPS });
  });

  // AI Health Chatbot (Protected)
  app.post('/api/ai/chat', requireAuth, async (req: AuthRequest, res) => {
    const rawMessages: unknown[] = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages = rawMessages
      .filter((m): m is { role: 'user' | 'assistant'; content: string } => {
        if (typeof m !== 'object' || m === null) return false;
        const item = m as { role?: unknown; content?: unknown };
        return (
          (item.role === 'user' || item.role === 'assistant') &&
          typeof item.content === 'string' &&
          item.content.trim().length > 0
        );
      })
      .map((m) => ({
        role: m.role,
        content: sanitizeStr(m.content, 1000),
      }))
      .slice(-10);

    if (messages.length === 0) {
      res.status(400).json({ error: 'Please enter a healthcare question.' });
      return;
    }

    try {
      const result = await answerHealthQuestion(messages);
      res.json(result);
    } catch (err: unknown) {
      console.error('AI health chat error:', err);
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to reach AI health assistant. Please verify your API key in Settings > Secrets.';
      res.status(502).json({ error: message });
    }
  });

  // AI Medicine Reference Lookup (Protected)
  app.post('/api/ai/medicine-info', requireAuth, async (req: AuthRequest, res) => {
    const query = sanitizeStr(req.body?.query, 100);
    if (query.length < 2) {
      res.status(400).json({ error: 'Please enter a medicine name to look up.' });
      return;
    }
    try {
      const medicine = await lookupMedicineInfo(query);
      res.json({ medicine });
    } catch (err: unknown) {
      console.error('AI medicine lookup error:', err);
      const message =
        err instanceof Error ? err.message : 'Unable to retrieve medication information.';
      res.status(502).json({ error: message });
    }
  });

  // Auth: Register (Patient or Doctor)
  app.post('/api/auth/register', (req, res) => {
    const roleRaw = req.body?.role;
    const role: UserRole = roleRaw === 'doctor' ? 'doctor' : 'patient';
    const email = sanitizeStr(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const fullName = sanitizeStr(req.body?.fullName, 120);

    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }
    if (fullName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }

    const db = getDb();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const id = `${role === 'doctor' ? 'doc' : 'pat'}-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    const newUser = {
      id,
      role,
      email,
      passwordHash: hashPassword(password),
      fullName: role === 'doctor' && !fullName.startsWith('Dr.') ? `Dr. ${fullName}` : fullName,
      phone: sanitizeStr(req.body?.phone, 40) || '+1 (555) 010-0000',
      dateOfBirth: sanitizeStr(req.body?.dateOfBirth, 20) || '1992-01-01',
      gender: sanitizeStr(req.body?.gender, 32) || 'Prefer not to say',
      bloodGroup: sanitizeStr(req.body?.bloodGroup, 10) || 'O+',
      allergies: sanitizeStr(req.body?.allergies, 240) || 'None reported',
      emergencyContactName: sanitizeStr(req.body?.emergencyContactName, 120) || 'Not set',
      emergencyContactPhone: sanitizeStr(req.body?.emergencyContactPhone, 40) || '911',
      specialty: role === 'doctor' ? sanitizeStr(req.body?.specialty, 80) || 'General Medicine' : undefined,
      licenseNumber: role === 'doctor' ? sanitizeStr(req.body?.licenseNumber, 40) || 'MD-PENDING' : undefined,
      avatarUrl: role === 'doctor' ? '/src/assets/images/doctor_marcus_chen_1797056281606.jpg' : undefined,
      bio: role === 'doctor' ? 'Registered MedPulse clinician available for consultations.' : undefined,
      roomNumber: role === 'doctor' ? 'Suite 204' : undefined,
      isSandbox: false,
      createdAt: now,
    };

    db.users.push(newUser);
    persistDb();

    if (role === 'patient' && req.body?.includeStarterRecords !== false) {
      seedStarterRecordsForPatient(newUser.id, newUser.fullName);
    }

    const token = signSessionToken(newUser.id, newUser.role);
    res.status(201).json({ token, user: toPublicUser(newUser) });
  });

  // Auth: Standard Email/Password Login
  app.post('/api/auth/login', (req, res) => {
    const email = sanitizeStr(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signSessionToken(user.id, user.role);
    res.json({ token, user: toPublicUser(user) });
  });

  // Auth: Explicit Sandbox Demo Session (isolated server-side demo user, zero hardcoded passwords)
  app.post('/api/auth/sandbox', (req, res) => {
    const role: UserRole = req.body?.role === 'doctor' ? 'doctor' : 'patient';
    const user = findSandboxUser(role);
    if (!user) {
      res.status(404).json({ error: 'Sandbox profile unavailable.' });
      return;
    }
    const token = signSessionToken(user.id, user.role);
    res.json({ token, user: toPublicUser(user) });
  });

  // Current User Profile
  app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    res.json({ user: toPublicUser(user) });
  });

  app.patch('/api/me', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }

    const fields = [
      'fullName',
      'phone',
      'dateOfBirth',
      'gender',
      'bloodGroup',
      'allergies',
      'emergencyContactName',
      'emergencyContactPhone',
    ] as const;

    for (const f of fields) {
      if (typeof req.body?.[f] === 'string') {
        const val = sanitizeStr(req.body[f], 240);
        if (val) {
          user[f] = val;
        }
      }
    }
    if (user.role === 'doctor' && typeof req.body?.specialty === 'string') {
      user.specialty = sanitizeStr(req.body.specialty, 80) || user.specialty;
    }

    persistDb();
    res.json({ user: toPublicUser(user) });
  });

  // AI Symptom Checker + ML Disease Prediction
  app.get('/api/assessments', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const items = db.symptomAssessments
      .filter((a) => a.patientId === req.auth!.userId)
      .slice(0, 20);
    res.json({ assessments: items });
  });

  app.post('/api/ai/symptom-check', requireAuth, async (req: AuthRequest, res) => {
    const symptomsRaw: unknown[] = Array.isArray(req.body?.symptoms) ? req.body.symptoms : [];
    const symptoms: string[] = symptomsRaw
      .filter((s): s is string => typeof s === 'string')
      .map((s: string) => sanitizeStr(s, 60))
      .slice(0, 20);
    const freeText = sanitizeStr(req.body?.freeText, 1200);

    if (symptoms.length === 0 && freeText.length < 3) {
      res.status(400).json({ error: 'Please select at least one symptom or describe how you feel.' });
      return;
    }

    const rawVitals = req.body?.vitals ?? {};
    const vitals: VitalsInput = {
      age: Math.min(120, Math.max(1, Number(rawVitals.age) || 32)),
      temperatureC: Math.min(43, Math.max(34, Number(rawVitals.temperatureC) || 36.8)),
      heartRate: Math.min(220, Math.max(35, Number(rawVitals.heartRate) || 74)),
      systolicBp: Math.min(240, Math.max(70, Number(rawVitals.systolicBp) || 118)),
      spo2: Math.min(100, Math.max(70, Number(rawVitals.spo2) || 98)),
    };

    const mlPredictions = predictDiseaseRisks(symptoms, freeText, vitals);
    const symptomLabels = symptoms.map(
      (id) => SYMPTOM_CATALOG.find((item) => item.id === id)?.label ?? id
    );

    let aiGuidance = null;
    let aiError: string | undefined;

    try {
      aiGuidance = await generateSymptomGuidance({
        symptoms: symptomLabels,
        freeText,
        vitals,
        mlPredictions,
      });
    } catch (err: unknown) {
      console.error('Gemini symptom check error:', err);
      aiError =
        err instanceof Error
          ? err.message
          : 'Unable to reach AI health assistant. Please verify your API key in Settings > Secrets.';
    }

    const assessment = {
      id: `asm-${crypto.randomUUID().slice(0, 8)}`,
      patientId: req.auth!.userId,
      symptoms: symptomLabels,
      freeText,
      vitals,
      mlPredictions,
      aiGuidance,
      aiError,
      createdAt: new Date().toISOString(),
    };

    const db = getDb();
    db.symptomAssessments.unshift(assessment);
    persistDb();

    res.json({ assessment });
  });

  // Appointments
  app.get('/api/appointments', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const { userId, role } = req.auth!;
    const list =
      role === 'doctor'
        ? db.appointments.filter((a) => a.doctorId === userId || a.doctorId === 'doc-huang')
        : db.appointments.filter((a) => a.patientId === userId);
    res.json({ appointments: list });
  });

  app.post('/api/appointments', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const patient = db.users.find((u) => u.id === req.auth!.userId);
    if (!patient) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }

    const doctorId = sanitizeStr(req.body?.doctorId, 40);
    const doctor = db.users.find((u) => u.id === doctorId && u.role === 'doctor');
    if (!doctor) {
      res.status(400).json({ error: 'Selected doctor was not found.' });
      return;
    }

    const appointmentDate = sanitizeStr(req.body?.appointmentDate, 20);
    const timeSlot = sanitizeStr(req.body?.timeSlot, 20);
    const visitType: VisitType = req.body?.visitType === 'Telehealth' ? 'Telehealth' : 'In-Person';
    const reason = sanitizeStr(req.body?.reason, 400);

    if (!appointmentDate || !timeSlot || reason.length < 3) {
      res.status(400).json({ error: 'Please choose a date, time slot, and brief reason for your visit.' });
      return;
    }

    const conflict = db.appointments.find(
      (a) =>
        a.doctorId === doctor.id &&
        a.appointmentDate === appointmentDate &&
        a.timeSlot === timeSlot &&
        a.status === 'Scheduled'
    );
    if (conflict) {
      res.status(409).json({ error: 'That time slot is already booked. Please choose another slot.' });
      return;
    }

    const appointment = {
      id: `apt-${crypto.randomUUID().slice(0, 8)}`,
      patientId: patient.id,
      patientName: patient.fullName,
      doctorId: doctor.id,
      doctorName: doctor.fullName,
      doctorSpecialty: doctor.specialty || 'General Medicine',
      appointmentDate,
      timeSlot,
      visitType,
      reason,
      status: 'Scheduled' as AppointmentStatus,
      doctorNotes: '',
      createdAt: new Date().toISOString(),
    };

    db.appointments.unshift(appointment);
    persistDb();
    res.status(201).json({ appointment });
  });

  app.patch('/api/appointments/:id', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const apt = db.appointments.find((a) => a.id === req.params.id);
    if (!apt) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }

    const { userId, role } = req.auth!;
    const isOwnerPatient = role === 'patient' && apt.patientId === userId;
    const isDoctor = role === 'doctor';
    if (!isOwnerPatient && !isDoctor) {
      res.status(403).json({ error: 'You do not have permission to update this appointment.' });
      return;
    }

    const nextStatus = req.body?.status;
    if (nextStatus === 'Cancelled') {
      apt.status = 'Cancelled';
    } else if (nextStatus === 'Completed' && isDoctor) {
      apt.status = 'Completed';
    } else if (nextStatus === 'Scheduled' && isDoctor) {
      apt.status = 'Scheduled';
    }

    if (isDoctor && typeof req.body?.doctorNotes === 'string') {
      apt.doctorNotes = sanitizeStr(req.body.doctorNotes, 600);
    }

    persistDb();
    res.json({ appointment: apt });
  });

  // Medications & Reminders
  app.get('/api/medications', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const targetPatientId =
      req.auth!.role === 'doctor' && typeof req.query.patientId === 'string'
        ? req.query.patientId
        : req.auth!.userId;
    const items = db.medications.filter((m) => m.patientId === targetPatientId);
    res.json({ medications: items });
  });

  app.post('/api/medications', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const currentUser = db.users.find((u) => u.id === req.auth!.userId);
    if (!currentUser) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const targetPatientId =
      req.auth!.role === 'doctor' && typeof req.body?.patientId === 'string'
        ? sanitizeStr(req.body.patientId, 40)
        : req.auth!.userId;

    const targetPatient = db.users.find((u) => u.id === targetPatientId && u.role === 'patient');
    if (!targetPatient) {
      res.status(400).json({ error: 'Patient profile not found.' });
      return;
    }

    const medicineName = sanitizeStr(req.body?.medicineName, 120);
    const dosage = sanitizeStr(req.body?.dosage, 60);
    const frequency = sanitizeStr(req.body?.frequency, 60) || 'Once daily';
    const rawTimes: unknown[] = Array.isArray(req.body?.scheduleTimes) ? req.body.scheduleTimes : ['08:00'];
    const scheduleTimes: string[] = rawTimes
      .filter((t): t is string => typeof t === 'string')
      .map((t: string) => sanitizeStr(t, 12))
      .filter(Boolean)
      .slice(0, 6);

    if (medicineName.length < 2 || dosage.length < 1 || scheduleTimes.length === 0) {
      res.status(400).json({ error: 'Medicine name, dosage, and at least one reminder time are required.' });
      return;
    }

    const takenToday: Record<string, boolean> = {};
    for (const time of scheduleTimes) {
      takenToday[time] = false;
    }

    const med = {
      id: `med-${crypto.randomUUID().slice(0, 8)}`,
      patientId: targetPatient.id,
      prescribedBy:
        req.auth!.role === 'doctor'
          ? currentUser.fullName
          : sanitizeStr(req.body?.prescribedBy, 100) || 'Self-Logged Schedule',
      medicineName,
      dosage,
      frequency,
      scheduleTimes,
      startDate: sanitizeStr(req.body?.startDate, 20) || new Date().toISOString().slice(0, 10),
      endDate: sanitizeStr(req.body?.endDate, 20) || '2027-12-31',
      instructions: sanitizeStr(req.body?.instructions, 300) || 'Take as directed.',
      active: true,
      takenToday,
      createdAt: new Date().toISOString(),
    };

    db.medications.unshift(med);
    persistDb();
    res.status(201).json({ medication: med });
  });

  app.patch('/api/medications/:id/toggle', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const med = db.medications.find((m) => m.id === req.params.id);
    if (!med) {
      res.status(404).json({ error: 'Medication reminder not found.' });
      return;
    }
    if (med.patientId !== req.auth!.userId && req.auth!.role !== 'doctor') {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    const timeKey = sanitizeStr(req.body?.time, 12);
    if (!timeKey || !(timeKey in med.takenToday)) {
      res.status(400).json({ error: 'Invalid schedule time slot.' });
      return;
    }
    med.takenToday[timeKey] = !med.takenToday[timeKey];
    persistDb();
    res.json({ medication: med });
  });

  app.delete('/api/medications/:id', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const idx = db.medications.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Medication not found.' });
      return;
    }
    if (db.medications[idx].patientId !== req.auth!.userId && req.auth!.role !== 'doctor') {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    db.medications.splice(idx, 1);
    persistDb();
    res.json({ deleted: true });
  });

  // Health Records
  app.get('/api/records', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const targetPatientId =
      req.auth!.role === 'doctor' && typeof req.query.patientId === 'string'
        ? req.query.patientId
        : req.auth!.userId;
    const items = db.healthRecords.filter((r) => r.patientId === targetPatientId);
    res.json({ records: items });
  });

  app.post('/api/records', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const actor = db.users.find((u) => u.id === req.auth!.userId);
    if (!actor) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const targetPatientId =
      req.auth!.role === 'doctor' && typeof req.body?.patientId === 'string'
        ? sanitizeStr(req.body.patientId, 40)
        : req.auth!.userId;

    const targetPatient = db.users.find((u) => u.id === targetPatientId && u.role === 'patient');
    if (!targetPatient) {
      res.status(400).json({ error: 'Patient profile not found.' });
      return;
    }

    const allowedTypes: HealthRecordType[] = [
      'Lab Report',
      'Diagnosis Summary',
      'Prescription',
      'Vitals & Checkup',
      'Imaging',
    ];
    const recordType: HealthRecordType = allowedTypes.includes(req.body?.recordType)
      ? req.body.recordType
      : 'Vitals & Checkup';

    const title = sanitizeStr(req.body?.title, 160);
    const summary = sanitizeStr(req.body?.summary, 1000);
    if (title.length < 3 || summary.length < 5) {
      res.status(400).json({ error: 'Record title and clinical summary are required.' });
      return;
    }

    const rawMetrics: unknown[] = Array.isArray(req.body?.metrics) ? req.body.metrics : [];
    const metrics = rawMetrics
      .filter((m): m is { label: string; value: string; unit?: string } => {
        return typeof m === 'object' && m !== null && typeof (m as { label?: unknown }).label === 'string';
      })
      .map((m: { label: string; value: string; unit?: string }) => ({
        label: sanitizeStr(m.label, 50),
        value: sanitizeStr(m.value, 30),
        unit: sanitizeStr(m.unit ?? '', 20),
      }))
      .filter((m: { label: string; value: string; unit: string }) => m.label && m.value)
      .slice(0, 8);

    let attachment: ReportAttachment | undefined;
    const rawAtt = req.body?.attachment;
    if (rawAtt && typeof rawAtt === 'object') {
      const fileName = sanitizeStr((rawAtt as { fileName?: unknown }).fileName, 120);
      const mimeType = sanitizeStr((rawAtt as { mimeType?: unknown }).mimeType, 60);
      const dataUrl =
        typeof (rawAtt as { dataUrl?: unknown }).dataUrl === 'string'
          ? (rawAtt as { dataUrl: string }).dataUrl
          : '';
      const allowedMimes = ['application/pdf', 'image/png', 'image/jpeg', 'text/plain'];
      const expectedPrefix = `data:${mimeType};base64,`;
      if (
        fileName &&
        allowedMimes.includes(mimeType) &&
        dataUrl.startsWith(expectedPrefix) &&
        dataUrl.length <= 750_000
      ) {
        attachment = { fileName, mimeType, dataUrl };
      } else if (dataUrl.length > 750_000) {
        res.status(400).json({ error: 'Uploaded report file must be 500 KB or smaller.' });
        return;
      } else if (fileName || dataUrl) {
        res.status(400).json({ error: 'Supported report formats are PDF, PNG, JPG, or TXT.' });
        return;
      }
    }

    const record = {
      id: `rec-${crypto.randomUUID().slice(0, 8)}`,
      patientId: targetPatient.id,
      patientName: targetPatient.fullName,
      recordedBy: req.auth!.role === 'doctor' ? actor.fullName : 'Patient Self-Uploaded',
      recordType,
      title,
      summary,
      metrics,
      attachment,
      recordDate: sanitizeStr(req.body?.recordDate, 20) || new Date().toISOString().slice(0, 10),
      createdAt: new Date().toISOString(),
    };

    db.healthRecords.unshift(record);
    persistDb();
    res.status(201).json({ record });
  });

  // Doctor Portal Endpoints (Protected by requireAuth + requireDoctor)
  app.get('/api/doctor/patients', requireAuth, requireDoctor, (_req: AuthRequest, res) => {
    const db = getDb();
    const patients = db.users
      .filter((u) => u.role === 'patient')
      .map((u) => toPublicUser(u));
    res.json({ patients });
  });

  app.get('/api/doctor/patients/:patientId/chart', requireAuth, requireDoctor, (req: AuthRequest, res) => {
    const db = getDb();
    const patient = db.users.find((u) => u.id === req.params.patientId && u.role === 'patient');
    if (!patient) {
      res.status(404).json({ error: 'Patient not found.' });
      return;
    }
    const records = db.healthRecords.filter((r) => r.patientId === patient.id);
    const medications = db.medications.filter((m) => m.patientId === patient.id);
    const appointments = db.appointments.filter((a) => a.patientId === patient.id);
    const assessments = db.symptomAssessments.filter((s) => s.patientId === patient.id).slice(0, 10);

    res.json({
      patient: toPublicUser(patient),
      records,
      medications,
      appointments,
      assessments,
    });
  });

  // Serve Vite middleware in dev, or built dist/ in production
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));
  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MedPulse Healthcare server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
