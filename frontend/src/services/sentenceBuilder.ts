import type { SentenceConstructionResult, SupportedLanguage } from '../types/sign';
import { ASL_DICTIONARY } from '../data/aslDictionary';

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
    name: 'ASL Topic-Comment: I + WATER + WANT',
  },
  {
    pattern: ['WATER', 'I', 'WANT'],
    en: 'I want some water.',
    te: 'నాకు కొంచెం నీళ్ళు కావాలి.',
    hi: 'मुझे थोड़ा पानी चाहिए।',
    alternatives: ['Water, I want some.', 'Could I have water?'],
    name: 'ASL Topic-Comment: WATER (Topic) + I + WANT',
  },
  {
    pattern: ['WATER', 'WANT'],
    en: 'I want some water.',
    te: 'నాకు నీళ్ళు కావాలి.',
    hi: 'मुझे पानी चाहिए।',
    alternatives: ['Please give me water.', 'May I have water?'],
    name: 'ASL Pro-Drop: Object + WANT',
  },
  {
    pattern: ['I', 'FOOD', 'WANT'],
    en: 'I want some food.',
    te: 'నాకు భోజనం కావాలి.',
    hi: 'मुझे खाना चाहिए।',
    alternatives: ['I would like to eat.', 'I need food.'],
    name: 'ASL Topic-Comment: I + FOOD + WANT',
  },
  {
    pattern: ['I', 'HELP', 'NEED'],
    en: 'I need help.',
    te: 'నాకు సహాయం కావాలి.',
    hi: 'मुझे मदद चाहिए।',
    alternatives: ['Please help me.', 'Could you assist me?'],
    name: 'ASL Topic-Comment: I + HELP + NEED',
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
    name: 'ASL Topic-Comment: I + DOCTOR + NEED',
  },
  {
    pattern: ['I', 'PAIN'],
    en: 'I am in pain.',
    te: 'నాకు నొప్పిగా ఉంది.',
    hi: 'मुझे दर्द हो रहा है।',
    alternatives: ['It hurts.', 'I need medical help for pain.'],
    name: 'ASL State Expression: I + PAIN',
  },
  {
    pattern: ['BATHROOM', 'WHERE'],
    en: 'Where is the bathroom?',
    te: 'బాత్రూమ్ ఎక్కడ ఉంది?',
    hi: 'शौचालय कहाँ है?',
    alternatives: ['Could you direct me to the restroom?', 'Where is the washroom?'],
    name: 'ASL WH-Final: BATHROOM + WHERE',
  },
  {
    pattern: ['HELLO', 'NAME', 'WHAT'],
    en: 'Hello, what is your name?',
    te: 'నమస్కారం, మీ పేరు ఏమిటి?',
    hi: 'नमस्ते, आपका नाम क्या है?',
    alternatives: ['Hi! May I know your name?'],
    name: 'ASL Greeting + WH-Final',
  },
  {
    pattern: ['YOU', 'NAME', 'WHAT'],
    en: 'What is your name?',
    te: 'మీ పేరు ఏమిటి?',
    hi: 'आपका नाम क्या है?',
    alternatives: ['May I ask your name?'],
    name: 'ASL WH-Final: YOU + NAME + WHAT',
  },
  {
    pattern: ['HELLO', 'I', 'HELP', 'NEED'],
    en: 'Hello, I need help.',
    te: 'నమస్కారం, నాకు సహాయం కావాలి.',
    hi: 'नमस्ते, मुझे मदद चाहिए।',
    alternatives: ['Hello, could you please help me?'],
    name: 'ASL Greeting + Request',
  },
  {
    pattern: ['BUS', 'STOP', 'WHERE'],
    en: 'Where is the bus stop?',
    te: 'బస్ స్టాప్ ఎక్కడ ఉంది?',
    hi: 'बस स्टॉप कहाँ है?',
    alternatives: ['Could you show me the bus stop?'],
    name: 'ASL WH-Final: BUS + STOP + WHERE',
  },
  {
    pattern: ['THANK_YOU'],
    en: 'Thank you.',
    te: 'ధన్యవాదాలు.',
    hi: 'धन्यवाद।',
    alternatives: ['Thank you very much.', 'Thanks!'],
    name: 'Single-sign ASL expression',
  },
  {
    pattern: ['I', 'KNOW'],
    en: 'I know.',
    te: 'నాకు తెలుసు.',
    hi: 'मुझे पता है।',
    alternatives: ['Yes, I know.', 'I understand.'],
    name: 'ASL Cognitive: I + KNOW',
  },
  {
    pattern: ['KNOW'],
    en: 'I know.',
    te: 'నాకు తెలుసు.',
    hi: 'मुझे पता है।',
    alternatives: ['I know about that.'],
    name: 'ASL Pro-Drop: KNOW',
  },
  {
    pattern: ['I', 'NO', 'KNOW'],
    en: "I don't know.",
    te: 'నాకు తెలియదు.',
    hi: 'मुझे नहीं पता।',
    alternatives: ['I am not sure.'],
    name: 'ASL Negation: I + NO + KNOW',
  },
];

function lookupTokenMeaning(gloss: string, lang: SupportedLanguage): string {
  if (/^[A-Z]$/.test(gloss)) {
    return gloss === 'I' ? 'I' : gloss.toLowerCase();
  }
  const entry = ASL_DICTIONARY.find((item) => item.gloss === gloss);
  if (!entry) return gloss.toLowerCase().replace(/_/g, ' ');
  const raw = entry.meanings[lang];
  if (lang !== 'en') return raw;
  const primary = raw.split('/')[0].trim();
  const cleaned = primary.replace(/^(Number|Letter)\s+/i, '').trim();
  return cleaned === 'I' ? 'I' : cleaned.toLowerCase();
}

function collapseFingerspelledRuns(tokens: string[]): string[] {
  const result: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    if (/^[A-Z]$/.test(tokens[i])) {
      let j = i;
      while (j < tokens.length && /^[A-Z]$/.test(tokens[j])) {
        j++;
      }
      if (j - i >= 2) {
        result.push(tokens.slice(i, j).join(''));
      } else {
        result.push(tokens[i]);
      }
      i = j;
    } else {
      result.push(tokens[i]);
      i++;
    }
  }
  return result;
}

export function buildSentenceFromTokens(rawTokens: string[]): SentenceConstructionResult {
  const tokens = rawTokens.map((t) => t.trim().toUpperCase()).filter(Boolean);

  if (tokens.length === 0) {
    return {
      tokens: [],
      suggestedSentence: '',
      alternatives: [],
      translations: { en: '', te: '', hi: '' },
      ruleApplied: 'No ASL signs recognized yet',
      usedLlmRefinement: false,
    };
  }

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

  // Heuristic ASL Topic-Comment / WH-final -> English SVO
  const collapsedTokens = collapseFingerspelledRuns(tokens);
  const isFingerspelled = collapsedTokens.length !== tokens.length;
  const enWords = [...collapsedTokens];
  const hasSubjectI = enWords[0] === 'I';
  const lastToken = enWords[enWords.length - 1];
  const isVerbLast = ['WANT', 'NEED', 'LEARN'].includes(lastToken);
  const isWhLast = ['WHAT', 'WHERE'].includes(lastToken);

  let suggestedEn = '';
  let ruleApplied = isFingerspelled
    ? 'One-handed ASL A–Z fingerspelling composition'
    : 'ASL gloss-to-English composition';

  if (hasSubjectI && enWords.length === 3 && isVerbLast) {
    const obj = lookupTokenMeaning(enWords[1], 'en').toLowerCase();
    const verb = lookupTokenMeaning(enWords[2], 'en').toLowerCase();
    suggestedEn = `I ${verb} ${obj}.`;
    ruleApplied = 'Heuristic ASL Topic-Comment → English SVO';
  } else if (enWords.length >= 2 && isWhLast) {
    const whRaw = lookupTokenMeaning(lastToken, 'en');
    const wh = whRaw.charAt(0).toUpperCase() + whRaw.slice(1);
    const rest = enWords
      .slice(0, -1)
      .map((t) => lookupTokenMeaning(t, 'en'))
      .join(' ');
    suggestedEn = `${wh} is ${rest}?`;
    ruleApplied = 'Heuristic ASL WH-Final → Question';
  } else {
    const mapped = enWords.map((t) => lookupTokenMeaning(t, 'en'));
    const joined = mapped.join(' ');
    suggestedEn =
      (joined.charAt(0).toUpperCase() + joined.slice(1)).replace(/\bi\b/g, 'I') + '.';
  }

  const teJoined = collapsedTokens.map((t) => lookupTokenMeaning(t, 'te')).join(' ');
  const hiJoined = collapsedTokens.map((t) => lookupTokenMeaning(t, 'hi')).join(' ');

  return {
    tokens,
    suggestedSentence: suggestedEn,
    alternatives: [
      collapsedTokens.map((t) => lookupTokenMeaning(t, 'en')).join(' '),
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
