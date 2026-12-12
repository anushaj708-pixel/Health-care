import type { DiseaseRiskPrediction, MlFeatureContribution, VitalsInput } from '../src/types.ts';

export interface SymptomCatalogItem {
  id: string;
  label: string;
  system: 'Respiratory' | 'Cardiovascular' | 'Neurological' | 'Gastrointestinal' | 'Metabolic & General';
}

export const SYMPTOM_CATALOG: SymptomCatalogItem[] = [
  { id: 'fever', label: 'Fever or Chills', system: 'Metabolic & General' },
  { id: 'cough', label: 'Persistent Cough', system: 'Respiratory' },
  { id: 'shortness_of_breath', label: 'Shortness of Breath', system: 'Respiratory' },
  { id: 'sore_throat', label: 'Sore Throat', system: 'Respiratory' },
  { id: 'nasal_congestion', label: 'Nasal Congestion / Sneezing', system: 'Respiratory' },
  { id: 'chest_tightness', label: 'Chest Tightness or Pressure', system: 'Cardiovascular' },
  { id: 'palpitations', label: 'Rapid or Irregular Heartbeat', system: 'Cardiovascular' },
  { id: 'dizziness', label: 'Dizziness or Lightheadedness', system: 'Cardiovascular' },
  { id: 'headache', label: 'Throbbing Headache', system: 'Neurological' },
  { id: 'photophobia', label: 'Light / Sound Sensitivity', system: 'Neurological' },
  { id: 'fatigue', label: 'Unusual Fatigue or Weakness', system: 'Metabolic & General' },
  { id: 'body_aches', label: 'Muscle or Joint Aches', system: 'Metabolic & General' },
  { id: 'nausea', label: 'Nausea or Vomiting', system: 'Gastrointestinal' },
  { id: 'abdominal_pain', label: 'Abdominal Cramps or Pain', system: 'Gastrointestinal' },
  { id: 'diarrhea', label: 'Loose Stools / Diarrhea', system: 'Gastrointestinal' },
  { id: 'excessive_thirst', label: 'Excessive Thirst', system: 'Metabolic & General' },
  { id: 'frequent_urination', label: 'Frequent or Burning Urination', system: 'Metabolic & General' },
  { id: 'itchy_eyes', label: 'Itchy or Watery Eyes', system: 'Respiratory' },
  { id: 'insomnia', label: 'Sleep Disruption / Restlessness', system: 'Neurological' },
  { id: 'pale_skin', label: 'Pale Skin or Cold Extremities', system: 'Cardiovascular' },
];

interface ConditionModel {
  condition: string;
  category: string;
  recommendedSpecialty: string;
  bias: number;
  symptomWeights: Record<string, number>;
  vitalRule: (v: VitalsInput) => Array<{ feature: string; score: number }>;
}

const CONDITION_MODELS: ConditionModel[] = [
  {
    condition: 'Seasonal Influenza / Viral URI',
    category: 'Infectious & Respiratory',
    recommendedSpecialty: 'Family Medicine & Pulmonology',
    bias: -1.85,
    symptomWeights: {
      fever: 1.45,
      cough: 1.15,
      sore_throat: 0.95,
      body_aches: 1.25,
      fatigue: 0.75,
      headache: 0.55,
      nasal_congestion: 0.7,
    },
    vitalRule: (v) => {
      const items: Array<{ feature: string; score: number }> = [];
      if (v.temperatureC >= 37.8) items.push({ feature: `Elevated temp (${v.temperatureC.toFixed(1)}°C)`, score: 1.15 });
      if (v.heartRate >= 98) items.push({ feature: `Elevated pulse (${v.heartRate} bpm)`, score: 0.4 });
      return items;
    },
  },
  {
    condition: 'Lower Respiratory / Pneumonia Risk',
    category: 'Pulmonary',
    recommendedSpecialty: 'Family Medicine & Pulmonology',
    bias: -2.45,
    symptomWeights: {
      shortness_of_breath: 1.75,
      cough: 1.35,
      fever: 1.15,
      chest_tightness: 1.05,
      fatigue: 0.65,
    },
    vitalRule: (v) => {
      const items: Array<{ feature: string; score: number }> = [];
      if (v.spo2 > 0 && v.spo2 <= 94) items.push({ feature: `Reduced SpO2 (${v.spo2}%)`, score: 1.85 });
      if (v.temperatureC >= 38.2) items.push({ feature: `High fever (${v.temperatureC.toFixed(1)}°C)`, score: 0.95 });
      if (v.age >= 60) items.push({ feature: `Age factor (${v.age} yrs)`, score: 0.45 });
      return items;
    },
  },
  {
    condition: 'Hypertensive / Cardiovascular Stress',
    category: 'Cardiovascular',
    recommendedSpecialty: 'Cardiology',
    bias: -2.35,
    symptomWeights: {
      chest_tightness: 1.55,
      palpitations: 1.35,
      dizziness: 1.05,
      shortness_of_breath: 1.1,
      headache: 0.55,
    },
    vitalRule: (v) => {
      const items: Array<{ feature: string; score: number }> = [];
      if (v.systolicBp >= 140) items.push({ feature: `Elevated systolic BP (${v.systolicBp} mmHg)`, score: 1.65 });
      if (v.heartRate >= 105) items.push({ feature: `Tachycardia (${v.heartRate} bpm)`, score: 0.9 });
      if (v.age >= 50) items.push({ feature: `Age factor (${v.age} yrs)`, score: 0.5 });
      return items;
    },
  },
  {
    condition: 'Acute Migraine / Tension Headache',
    category: 'Neurological',
    recommendedSpecialty: 'Internal Medicine',
    bias: -1.9,
    symptomWeights: {
      headache: 1.85,
      photophobia: 1.6,
      nausea: 0.95,
      dizziness: 0.65,
      insomnia: 0.55,
    },
    vitalRule: () => [],
  },
  {
    condition: 'Acute Gastroenteritis / GI Distress',
    category: 'Gastrointestinal',
    recommendedSpecialty: 'Internal Medicine',
    bias: -2.05,
    symptomWeights: {
      nausea: 1.55,
      abdominal_pain: 1.65,
      diarrhea: 1.65,
      fever: 0.6,
      fatigue: 0.45,
    },
    vitalRule: (v) => {
      const items: Array<{ feature: string; score: number }> = [];
      if (v.temperatureC >= 37.6) items.push({ feature: `Low-grade fever (${v.temperatureC.toFixed(1)}°C)`, score: 0.45 });
      return items;
    },
  },
  {
    condition: 'Metabolic / Glycemic Dysregulation Risk',
    category: 'Endocrine & Metabolic',
    recommendedSpecialty: 'Internal Medicine',
    bias: -2.4,
    symptomWeights: {
      excessive_thirst: 1.75,
      frequent_urination: 1.6,
      fatigue: 1.05,
      dizziness: 0.65,
    },
    vitalRule: (v) => {
      const items: Array<{ feature: string; score: number }> = [];
      if (v.age >= 45) items.push({ feature: `Age metabolic factor (${v.age} yrs)`, score: 0.55 });
      if (v.systolicBp >= 135) items.push({ feature: `Elevated BP (${v.systolicBp} mmHg)`, score: 0.4 });
      return items;
    },
  },
  {
    condition: 'Iron-Deficiency Anemia / Fatigue Profile',
    category: 'Hematologic',
    recommendedSpecialty: 'Internal Medicine',
    bias: -2.25,
    symptomWeights: {
      fatigue: 1.45,
      pale_skin: 1.75,
      dizziness: 1.2,
      shortness_of_breath: 0.85,
      palpitations: 0.75,
    },
    vitalRule: (v) => {
      const items: Array<{ feature: string; score: number }> = [];
      if (v.heartRate >= 95) items.push({ feature: `Compensatory elevated pulse (${v.heartRate} bpm)`, score: 0.5 });
      return items;
    },
  },
  {
    condition: 'Seasonal Allergic Rhinitis',
    category: 'Allergy & Immunology',
    recommendedSpecialty: 'Family Medicine & Pulmonology',
    bias: -1.85,
    symptomWeights: {
      nasal_congestion: 1.65,
      itchy_eyes: 1.85,
      sore_throat: 0.65,
      cough: 0.55,
    },
    vitalRule: (v) => {
      const items: Array<{ feature: string; score: number }> = [];
      if (v.temperatureC < 37.3) items.push({ feature: 'Afebrile baseline temp', score: 0.35 });
      return items;
    },
  },
  {
    condition: 'Urinary Tract Infection Risk',
    category: 'Urologic',
    recommendedSpecialty: 'Internal Medicine',
    bias: -2.35,
    symptomWeights: {
      frequent_urination: 2.05,
      abdominal_pain: 1.15,
      fever: 0.85,
      fatigue: 0.45,
    },
    vitalRule: (v) => {
      const items: Array<{ feature: string; score: number }> = [];
      if (v.temperatureC >= 37.8) items.push({ feature: `Fever (${v.temperatureC.toFixed(1)}°C)`, score: 0.6 });
      return items;
    },
  },
  {
    condition: 'Autonomic Stress / Sleep Deprivation',
    category: 'Behavioral & Sleep Health',
    recommendedSpecialty: 'Internal Medicine',
    bias: -1.95,
    symptomWeights: {
      insomnia: 1.7,
      palpitations: 1.0,
      fatigue: 1.1,
      headache: 0.75,
      chest_tightness: 0.55,
    },
    vitalRule: (v) => {
      const items: Array<{ feature: string; score: number }> = [];
      if (v.heartRate >= 92 && v.temperatureC < 37.4) {
        items.push({ feature: `Elevated resting pulse without fever (${v.heartRate} bpm)`, score: 0.5 });
      }
      return items;
    },
  },
];

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

function labelForSymptom(id: string): string {
  return SYMPTOM_CATALOG.find((item) => item.id === id)?.label ?? id;
}

export function predictDiseaseRisks(
  selectedSymptoms: string[],
  freeText: string,
  vitals: VitalsInput
): DiseaseRiskPrediction[] {
  const activeSet = new Set(selectedSymptoms);

  // Extract lightweight NLP clinical keyword signals from freeText to augment checkbox features
  const text = freeText.toLowerCase();
  const keywordMap: Array<[RegExp, string]> = [
    [/\b(fever|chills|temp|hot)\b/, 'fever'],
    [/\b(cough|phlegm|wheez)\b/, 'cough'],
    [/\b(breath|dyspnea|winded)\b/, 'shortness_of_breath'],
    [/\b(throat|swallow)\b/, 'sore_throat'],
    [/\b(stuffy|sneez|runny nose|congestion)\b/, 'nasal_congestion'],
    [/\b(chest|tight|pressure)\b/, 'chest_tightness'],
    [/\b(heart|racing|palpitation)\b/, 'palpitations'],
    [/\b(dizz|lightheaded|vertigo)\b/, 'dizziness'],
    [/\b(headache|migraine)\b/, 'headache'],
    [/\b(tired|exhaust|fatigue|weak)\b/, 'fatigue'],
    [/\b(nausea|vomit|queasy)\b/, 'nausea'],
    [/\b(stomach|abdom|belly|cramp)\b/, 'abdominal_pain'],
    [/\b(diarrhea|loose stool)\b/, 'diarrhea'],
    [/\b(thirst|dry mouth)\b/, 'excessive_thirst'],
    [/\b(urin|bladder|burn)\b/, 'frequent_urination'],
    [/\b(itchy eyes|watery eyes|pollen|allerg)\b/, 'itchy_eyes'],
    [/\b(sleep|insomnia|awake)\b/, 'insomnia'],
  ];
  for (const [regex, symId] of keywordMap) {
    if (regex.test(text)) {
      activeSet.add(symId);
    }
  }

  const scored: DiseaseRiskPrediction[] = CONDITION_MODELS.map((model) => {
    let logit = model.bias;
    const contributions: MlFeatureContribution[] = [];

    for (const symId of activeSet) {
      const weight = model.symptomWeights[symId];
      if (weight) {
        logit += weight;
        contributions.push({
          feature: labelForSymptom(symId),
          impact: Number((weight * 18).toFixed(1)),
        });
      }
    }

    const vitalContribs = model.vitalRule(vitals);
    for (const vc of vitalContribs) {
      logit += vc.score;
      contributions.push({
        feature: vc.feature,
        impact: Number((vc.score * 18).toFixed(1)),
      });
    }

    // Penalize unrelated noise slightly when very few symptoms match
    if (contributions.length === 0) {
      logit -= 1.2;
    }

    const rawProb = sigmoid(logit);
    const probability = Math.min(94, Math.max(4, Math.round(rawProb * 100)));
    const riskLevel: DiseaseRiskPrediction['riskLevel'] =
      probability >= 62 ? 'Elevated' : probability >= 35 ? 'Moderate' : 'Low';

    contributions.sort((a, b) => b.impact - a.impact);

    return {
      condition: model.condition,
      category: model.category,
      probability,
      riskLevel,
      recommendedSpecialty: model.recommendedSpecialty,
      matchedIndicators: contributions.slice(0, 4),
    };
  });

  scored.sort((a, b) => b.probability - a.probability);
  return scored.slice(0, 5);
}
