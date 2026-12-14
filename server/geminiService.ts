import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AiSymptomGuidance,
  DiseaseRiskPrediction,
  MedicineInfoItem,
  VitalsInput,
} from '../src/types.ts';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const DISCLAIMER_TEXT =
  'Informational support only — not a medical diagnosis. Always consult a qualified healthcare professional before making medical decisions.';

export async function generateSymptomGuidance(params: {
  symptoms: string[];
  freeText: string;
  vitals: VitalsInput;
  mlPredictions: DiseaseRiskPrediction[];
}): Promise<AiSymptomGuidance> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured. Please check Settings > Secrets.');
  }

  const topPredictionsText = params.mlPredictions
    .slice(0, 3)
    .map((p) => `${p.condition} (${p.probability}% model score, ${p.riskLevel})`)
    .join('; ');

  const prompt = [
    'Analyze the following patient-reported symptoms, vital signs, and machine learning screening indicators.',
    `Reported Symptoms: ${params.symptoms.length > 0 ? params.symptoms.join(', ') : 'None selected'}`,
    `Additional Patient Notes: ${params.freeText || 'None provided'}`,
    `Patient Age & Vitals: Age ${params.vitals.age}, Temp ${params.vitals.temperatureC}°C, Heart Rate ${params.vitals.heartRate} bpm, Systolic BP ${params.vitals.systolicBp} mmHg, SpO2 ${params.vitals.spo2}%`,
    `ML Risk Model Top Signals: ${topPredictionsText}`,
    'Provide clear, calm, non-diagnostic general health information in plain language.',
    'Do NOT claim a definitive diagnosis. Emphasize consulting a licensed physician and outline clear red-flag symptoms that warrant urgent care.',
  ].join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction:
        'You are a careful clinical health information assistant inside a patient healthcare portal. Never diagnose conditions definitively. Always present balanced, evidence-informed general health guidance, clear self-care steps, red-flag warning signs, and the most appropriate medical specialty to consult. Keep lists concise (2 to 4 bullet items per array).',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: {
            type: Type.STRING,
            description:
              'A clear 2-3 sentence educational summary explaining what these symptoms and vitals may generally relate to without diagnosing.',
          },
          urgency: {
            type: Type.STRING,
            enum: ['Routine Self-Care', 'Schedule Doctor Visit', 'Prompt Urgent Evaluation'],
            description: 'Recommended next-step care urgency tier.',
          },
          possibleFactors: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 to 4 general factors or possibilities worth discussing with a clinician.',
          },
          selfCareSteps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 to 4 safe, practical comfort and monitoring steps.',
          },
          whenToSeekCare: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 to 4 warning signs requiring prompt or emergency medical care.',
          },
          recommendedSpecialty: {
            type: Type.STRING,
            description:
              'Best matching medical specialty (e.g. Cardiology, Internal Medicine, Family Medicine & Pulmonology).',
          },
        },
        required: [
          'summary',
          'urgency',
          'possibleFactors',
          'selfCareSteps',
          'whenToSeekCare',
          'recommendedSpecialty',
        ],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Empty response returned from AI health assistant.');
  }

  const parsed = JSON.parse(rawText) as Omit<AiSymptomGuidance, 'disclaimer'>;
  return {
    ...parsed,
    disclaimer: DISCLAIMER_TEXT,
  };
}

export async function answerHealthQuestion(
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
): Promise<{ reply: string; disclaimer: string }> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured. Please check Settings > Secrets.');
  }

  const transcript = messages
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'Patient' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${transcript}\nAssistant:`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction:
        'You are a helpful, calm healthcare information chatbot inside MedPulse Smart Healthcare. Answer basic healthcare, wellness, preventive care, lab term, and medication-literacy questions in clear, plain English (2-4 concise paragraphs or short bullet points). Never prescribe medications, never give a definitive medical diagnosis, and remind the user to consult a qualified physician for personal medical decisions or urgent symptoms.',
    },
  });

  const reply = (response.text ?? '').trim();
  if (!reply) {
    throw new Error('No response returned from the AI health chatbot.');
  }

  return {
    reply,
    disclaimer: DISCLAIMER_TEXT,
  };
}

export async function lookupMedicineInfo(query: string): Promise<MedicineInfoItem> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured. Please check Settings > Secrets.');
  }

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Provide concise general patient education about the medication or supplement: "${query}". Do not prescribe or give personalized dosing instructions.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction:
        'You provide neutral, accurate, non-prescriptive patient education about medications. Keep each field concise (1-2 sentences).',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          genericName: { type: Type.STRING },
          category: { type: Type.STRING },
          commonUses: { type: Type.STRING },
          typicalNotes: { type: Type.STRING },
          precautions: { type: Type.STRING },
        },
        required: [
          'name',
          'genericName',
          'category',
          'commonUses',
          'typicalNotes',
          'precautions',
        ],
      },
    },
  });

  const raw = (response.text ?? '').trim();
  if (!raw) {
    throw new Error('No medication reference returned.');
  }
  const parsed = JSON.parse(raw) as Omit<MedicineInfoItem, 'id'>;
  return {
    id: `medref-ai-${Date.now()}`,
    ...parsed,
  };
}
