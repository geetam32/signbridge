import { describe, expect, it } from 'vitest';
import { buildSentenceFromTokens } from '../services/sentenceBuilder';

describe('sentenceBuilder', () => {
  it('constructs natural English, Telugu, and Hindi from ISL SOV tokens', () => {
    const res = buildSentenceFromTokens(['I', 'WATER', 'WANT']);
    expect(res.suggestedSentence).toBe('I want some water.');
    expect(res.translations.te).toContain('నీళ్ళు');
    expect(res.translations.hi).toContain('पानी');
    expect(res.tokens).toEqual(['I', 'WATER', 'WANT']);
  });

  it('handles WH-final ISL questions', () => {
    const res = buildSentenceFromTokens(['BATHROOM', 'WHERE']);
    expect(res.suggestedSentence).toBe('Where is the bathroom?');
  });

  it('handles empty token list safely', () => {
    const res = buildSentenceFromTokens([]);
    expect(res.suggestedSentence).toBe('');
    expect(res.tokens).toEqual([]);
  });
});
