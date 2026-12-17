import { ASL_DICTIONARY } from '../data/aslDictionary';
import type { SignDictionaryEntry } from '../types/sign';

export interface ReverseTranslationResult {
  originalText: string;
  matchedSigns: SignDictionaryEntry[];
  unsupportedTokens: string[];
  aslGlossSequence: string[];
}

const STOP_WORDS = new Set([
  'am', 'is', 'are', 'was', 'were', 'be', 'been',
  'the', 'a', 'an', 'some', 'to', 'of', 'for', 'in', 'on', 'at', 'do', 'does', 'did',
  'can', 'could', 'would', 'will', 'may', 'might', 'my', 'your', 'me',
]);

const SYNONYM_TO_GLOSS: Record<string, string> = {
  hi: 'HELLO',
  hello: 'HELLO',
  thanks: 'THANK_YOU',
  thank: 'THANK_YOU',
  please: 'PLEASE',
  sorry: 'SORRY',
  apologize: 'SORRY',
  i: 'I',
  you: 'YOU',
  yes: 'YES',
  yeah: 'YES',
  ok: 'YES',
  no: 'NO',
  not: 'NO',
  want: 'WANT',
  like: 'WANT',
  need: 'NEED',
  require: 'NEED',
  water: 'WATER',
  drink: 'WATER',
  food: 'FOOD',
  eat: 'FOOD',
  hungry: 'FOOD',
  help: 'HELP',
  assist: 'HELP',
  assistance: 'HELP',
  doctor: 'DOCTOR',
  hospital: 'DOCTOR',
  pain: 'PAIN',
  hurt: 'PAIN',
  emergency: 'EMERGENCY',
  name: 'NAME',
  what: 'WHAT',
  where: 'WHERE',
  bathroom: 'BATHROOM',
  washroom: 'BATHROOM',
  restroom: 'BATHROOM',
  toilet: 'BATHROOM',
  school: 'SCHOOL',
  college: 'SCHOOL',
  book: 'BOOK',
  learn: 'LEARN',
  study: 'LEARN',
  know: 'KNOW',
  bus: 'BUS',
  stop: 'STOP',
  wait: 'STOP',
};

export function translateTextToAsl(inputText: string): ReverseTranslationResult {
  const cleaned = inputText
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .trim();

  if (!cleaned) {
    return {
      originalText: inputText,
      matchedSigns: [],
      unsupportedTokens: [],
      aslGlossSequence: [],
    };
  }

  const words = cleaned.split(/\s+/);
  const matchedSigns: SignDictionaryEntry[] = [];
  const unsupportedTokens: string[] = [];
  const seenGlosses = new Set<string>();

  for (let i = 0; i < words.length; i++) {
    const word = words[i];

    // Multi-word phrase check: "thank you"
    if (word === 'thank' && words[i + 1] === 'you') {
      const entry = ASL_DICTIONARY.find((s) => s.gloss === 'THANK_YOU');
      if (entry && !seenGlosses.has(entry.gloss)) {
        matchedSigns.push(entry);
        seenGlosses.add(entry.gloss);
      }
      i++;
      continue;
    }

    if (STOP_WORDS.has(word)) {
      continue;
    }

    const mappedGloss = SYNONYM_TO_GLOSS[word] ?? word.toUpperCase();
    const entry = ASL_DICTIONARY.find((s) => s.gloss === mappedGloss);

    if (entry) {
      matchedSigns.push(entry);
      seenGlosses.add(entry.gloss);
    } else {
      unsupportedTokens.push(word);
    }
  }

  // Reorder WH-question words to the end for authentic ASL WH-final syntax
  const whSigns = matchedSigns.filter((s) => s.gloss === 'WHAT' || s.gloss === 'WHERE');
  const nonWhSigns = matchedSigns.filter((s) => s.gloss !== 'WHAT' && s.gloss !== 'WHERE');
  const orderedSigns = [...nonWhSigns, ...whSigns];

  return {
    originalText: inputText,
    matchedSigns: orderedSigns,
    unsupportedTokens,
    aslGlossSequence: orderedSigns.map((s) => s.gloss),
  };
}
