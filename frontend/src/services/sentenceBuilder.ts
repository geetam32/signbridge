import type { SentenceConstructionResult, SupportedLanguage } from '../types/sign';
import { ISL_DICTIONARY } from '../data/islDictionary';

interface PhraseRule {
  pattern: string[];
  en: string;
  te: string;
  hi: string;
  alternatives: string[];
  name: string;
}

const DETERMINISTIC_RULES: PhraseRule[] = [
  {
    pattern: ['I', 'WATER', 'WANT'],
    en: 'I want some water.',
    te: 'నాకు కొంచెం నీళ్ళు కావాలి.',
    hi: 'मुझे थोड़ा पानी चाहिए।',
    alternatives: ['Could I please have some water?', 'I need water.'],
    name: 'ISL SOV: Subject + Object + WANT',
  },
  {
    pattern: ['WATER', 'WANT'],
    en: 'I want some water.',
    te: 'నాకు నీళ్ళు కావాలి.',
    hi: 'मुझे पानी चाहिए।',
    alternatives: ['Please give me water.', 'May I have water?'],
    name: 'ISL Pro-Drop: Object + WANT',
  },
  {
    pattern: ['I', 'FOOD', 'WANT'],
    en: 'I want some food.',
    te: 'నాకు భోజనం కావాలి.',
    hi: 'मुझे खाना चाहिए।',
    alternatives: ['I would like to eat.', 'I need food.'],
    name: 'ISL SOV: Subject + FOOD + WANT',
  },
  {
    pattern: ['I', 'HELP', 'NEED'],
    en: 'I need help.',
    te: 'నాకు సహాయం కావాలి.',
    hi: 'मुझे मदद चाहिए।',
    alternatives: ['Please help me.', 'Could you assist me?'],
    name: 'ISL SOV: Subject + HELP + NEED',
  },
  {
    pattern: ['HELP', 'PLEASE'],
    en: 'Please help me.',
    te: 'దయచేసి నాకు సహాయం చేయండి.',
    hi: 'कृपया मेरी मदद करें।',
    alternatives: ['I need assistance, please.', 'Can you help me?'],
    name: 'Polite Request: HELP + PLEASE',
  },
  {
    pattern: ['I', 'DOCTOR', 'NEED'],
    en: 'I need a doctor.',
    te: 'నాకు డాక్టర్ అవసరం ఉంది.',
    hi: 'मुझे डॉक्टर की ज़रूरत है।',
    alternatives: ['Please call a doctor.', 'I need medical attention.'],
    name: 'ISL SOV: Subject + DOCTOR + NEED',
  },
  {
    pattern: ['I', 'PAIN'],
    en: 'I am in pain.',
    te: 'నాకు నొప్పిగా ఉంది.',
    hi: 'मुझे दर्द हो रहा है।',
    alternatives: ['It hurts.', 'I need medical help for pain.'],
    name: 'State expression: I + PAIN',
  },
  {
    pattern: ['BATHROOM', 'WHERE'],
    en: 'Where is the bathroom?',
    te: 'బాత్రూమ్ ఎక్కడ ఉంది?',
    hi: 'शौचालय कहाँ है?',
    alternatives: ['Could you direct me to the restroom?', 'Where is the washroom?'],
    name: 'ISL WH-Final: BATHROOM + WHERE',
  },
  {
    pattern: ['HELLO', 'NAME', 'WHAT'],
    en: 'Hello, what is your name?',
    te: 'నమస్కారం, మీ పేరు ఏమిటి?',
    hi: 'नमस्ते, आपका नाम क्या है?',
    alternatives: ['Hi! May I know your name?'],
    name: 'ISL Greeting + WH-Final',
  },
  {
    pattern: ['HELLO', 'I', 'HELP', 'NEED'],
    en: 'Hello, I need help.',
    te: 'నమస్కారం, నాకు సహాయం కావాలి.',
    hi: 'नमस्ते, मुझे मदद चाहिए।',
    alternatives: ['Hello, could you please help me?'],
    name: 'Public Service Desk Greeting + Request',
  },
  {
    pattern: ['BUS', 'STOP', 'WHERE'],
    en: 'Where is the bus stop?',
    te: 'బస్ స్టాప్ ఎక్కడ ఉంది?',
    hi: 'बस स्टॉप कहाँ है?',
    alternatives: ['Could you show me the bus stop?'],
    name: 'ISL WH-Final: BUS + STOP + WHERE',
  },
  {
    pattern: ['THANK_YOU'],
    en: 'Thank you.',
    te: 'ధన్యవాదాలు.',
    hi: 'धन्यवाद।',
    alternatives: ['Thank you very much.', 'Thanks!'],
    name: 'Single-sign greeting',
  },
];

function lookupTokenMeaning(gloss: string, lang: SupportedLanguage): string {
  const entry = ISL_DICTIONARY.find((item) => item.gloss === gloss);
  if (!entry) return gloss.toLowerCase().replace(/_/g, ' ');
  return entry.meanings[lang];
}

export function buildSentenceFromTokens(rawTokens: string[]): SentenceConstructionResult {
  const tokens = rawTokens.map((t) => t.trim().toUpperCase()).filter(Boolean);

  if (tokens.length === 0) {
    return {
      tokens: [],
      suggestedSentence: '',
      alternatives: [],
      translations: { en: '', te: '', hi: '' },
      ruleApplied: 'No signs recognized yet',
      usedLlmRefinement: false,
    };
  }

  // Exact pattern match
  const exactMatch = DETERMINISTIC_RULES.find(
    (rule) =>
      rule.pattern.length === tokens.length &&
      rule.pattern.every((p, idx) => p === tokens[idx])
  );

  if (exactMatch) {
    return {
      tokens,
      suggestedSentence: exactMatch.en,
      alternatives: exactMatch.alternatives,
      translations: {
        en: exactMatch.en,
        te: exactMatch.te,
        hi: exactMatch.hi,
      },
      ruleApplied: exactMatch.name,
      usedLlmRefinement: false,
    };
  }

  // Heuristic ISL SOV -> English SVO reordering for general token sequences
  const enWords = [...tokens];
  const hasSubjectI = enWords[0] === 'I';
  const lastToken = enWords[enWords.length - 1];
  const isVerbLast = ['WANT', 'NEED', 'LEARN'].includes(lastToken);
  const isWhLast = ['WHAT', 'WHERE'].includes(lastToken);

  let suggestedEn = '';
  let ruleApplied = 'Token-to-meaning composition';

  if (hasSubjectI && enWords.length === 3 && isVerbLast) {
    const obj = lookupTokenMeaning(enWords[1], 'en').toLowerCase();
    const verb = lookupTokenMeaning(enWords[2], 'en').toLowerCase();
    suggestedEn = `I ${verb} ${obj}.`;
    ruleApplied = 'Heuristic ISL SOV → English SVO';
  } else if (enWords.length >= 2 && isWhLast) {
    const wh = lookupTokenMeaning(lastToken, 'en');
    const rest = enWords
      .slice(0, -1)
      .map((t) => lookupTokenMeaning(t, 'en').toLowerCase())
      .join(' ');
    suggestedEn = `${wh} is ${rest}?`;
    ruleApplied = 'Heuristic ISL WH-final → Question';
  } else {
    const mapped = enWords.map((t) => lookupTokenMeaning(t, 'en'));
    const joined = mapped.join(' ');
    suggestedEn = joined.charAt(0).toUpperCase() + joined.slice(1).toLowerCase() + '.';
  }

  const teJoined = tokens.map((t) => lookupTokenMeaning(t, 'te')).join(' ');
  const hiJoined = tokens.map((t) => lookupTokenMeaning(t, 'hi')).join(' ');

  return {
    tokens,
    suggestedSentence: suggestedEn,
    alternatives: [
      tokens.map((t) => lookupTokenMeaning(t, 'en')).join(' '),
    ],
    translations: {
      en: suggestedEn,
      te: teJoined,
      hi: hiJoined,
    },
    ruleApplied,
    usedLlmRefinement: false,
  };
}

export async function refineSentenceWithBackend(
  tokens: string[],
  draftSentence: string,
  apiBaseUrl: string
): Promise<{ refinedSentence: string; usedLlm: boolean; note?: string }> {
  try {
    const response = await fetch(`${apiBaseUrl}/api/refine-sentence`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tokens, draft_sentence: draftSentence }),
    });
    if (!response.ok) {
      return { refinedSentence: draftSentence, usedLlm: false, note: 'Backend refinement unavailable' };
    }
    const data = (await response.json()) as {
      refined_sentence: string;
      used_llm: boolean;
      note?: string;
    };
    return {
      refinedSentence: data.refined_sentence || draftSentence,
      usedLlm: Boolean(data.used_llm),
      note: data.note,
    };
  } catch {
    return { refinedSentence: draftSentence, usedLlm: false, note: 'Offline or backend unreachable' };
  }
}

export async function translateWithBackend(
  text: string,
  targetLanguage: SupportedLanguage,
  apiBaseUrl: string
): Promise<{ translatedText: string; usedLlm: boolean }> {
  if (!text.trim() || targetLanguage === 'en') {
    return { translatedText: text, usedLlm: false };
  }
  try {
    const response = await fetch(`${apiBaseUrl}/api/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, target_language: targetLanguage }),
    });
    if (!response.ok) {
      return { translatedText: text, usedLlm: false };
    }
    const data = (await response.json()) as {
      translated_text: string;
      used_llm: boolean;
    };
    return {
      translatedText: data.translated_text || text,
      usedLlm: Boolean(data.used_llm),
    };
  } catch {
    return { translatedText: text, usedLlm: false };
  }
}
