import type { EmergencyPhrase } from '../types/conversation';

export const DEFAULT_EMERGENCY_PHRASES: EmergencyPhrase[] = [
  {
    id: 'emg-help',
    gloss: 'HELP',
    category: 'safety',
    text: {
      en: 'I need help.',
      te: 'నాకు సహాయం కావాలి.',
      hi: 'मुझे मदद चाहिए।',
    },
  },
  {
    id: 'emg-doctor',
    gloss: 'DOCTOR',
    category: 'medical',
    text: {
      en: 'I need a doctor.',
      te: 'నాకు డాక్టర్ కావాలి.',
      hi: 'मुझे डॉक्टर की ज़रूरत है।',
    },
  },
  {
    id: 'emg-water',
    gloss: 'WATER',
    category: 'medical',
    text: {
      en: 'I need water.',
      te: 'నాకు నీళ్ళు కావాలి.',
      hi: 'मुझे पानी चाहिए।',
    },
  },
  {
    id: 'emg-pain',
    gloss: 'PAIN',
    category: 'medical',
    text: {
      en: 'I am in pain.',
      te: 'నాకు నొప్పిగా ఉంది.',
      hi: 'मुझे दर्द हो रहा है।',
    },
  },
  {
    id: 'emg-family',
    gloss: 'FAMILY',
    category: 'safety',
    text: {
      en: 'Please contact my family.',
      te: 'దయచేసి మా కుటుంబానికి తెలియజేయండి.',
      hi: 'कृपया मेरे परिवार से संपर्क करें।',
    },
  },
  {
    id: 'emg-deaf',
    gloss: 'DEAF',
    category: 'communication',
    text: {
      en: 'I cannot hear you.',
      te: 'నాకు మీ మాటలు వినిపించడం లేదు.',
      hi: 'मैं आपकी आवाज़ नहीं सुन सकता/सकती।',
    },
  },
  {
    id: 'emg-write',
    gloss: 'WRITE',
    category: 'communication',
    text: {
      en: 'Please write your message.',
      te: 'దయచేసి మీ సందేశాన్ని వ్రాసి చూపించండి.',
      hi: 'कृपया अपना संदेश लिखकर दिखाएं।',
    },
  },
  {
    id: 'emg-interpreter',
    gloss: 'INTERPRETER',
    category: 'communication',
    text: {
      en: 'Please contact an interpreter.',
      te: 'దయచేసి సైన్ లాంగ్వేజ్ అనువాదకుడిని సంప్రదించండి.',
      hi: 'कृपया एक सांकेतिक भाषा दुभाषिए से संपर्क करें।',
    },
  },
  {
    id: 'emg-lost',
    gloss: 'LOST',
    category: 'safety',
    text: {
      en: 'I am lost.',
      te: 'నేను దారి తప్పిపోయాను.',
      hi: 'मैं रास्ता भटक गया/गई हूँ।',
    },
  },
];
