import { describe, expect, it } from 'vitest';
import { buildSentenceFromTokens } from '../services/sentenceBuilder';

describe('sentenceBuilder', () => {
  it('constructs natural spoken output from ASL tokens', () => {
    const res = buildSentenceFromTokens(['I', 'WATER', 'WANT']);
    expect(res.suggestedSentence).toBe('I want some water.');
    expect(res.translations.te).toContain('నీళ్ళు');
    expect(res.translations.hi).toContain('पानी');
    expect(res.tokens).toEqual(['I', 'WATER', 'WANT']);
  });

  it('handles ASL Topic-Comment syntax', () => {
    const res = buildSentenceFromTokens(['WATER', 'I', 'WANT']);
    expect(res.suggestedSentence).toBe('I want some water.');
    expect(res.ruleApplied).toContain('Topic-Comment');
  });

  it('handles WH-final ASL questions', () => {
    const res = buildSentenceFromTokens(['BATHROOM', 'WHERE']);
    expect(res.suggestedSentence).toBe('Where is the bathroom?');
  });

  it('handles empty token list safely', () => {
    const res = buildSentenceFromTokens([]);
    expect(res.suggestedSentence).toBe('');
    expect(res.tokens).toEqual([]);
  });

  it('constructs I know sentence from I + KNOW tokens', () => {
    const res = buildSentenceFromTokens(['I', 'KNOW']);
    expect(res.suggestedSentence).toBe('I know.');
    expect(res.translations.te).toBe('నాకు తెలుసు.');
    expect(res.translations.hi).toBe('मुझे पता है।');
  });

  it('strips slash labels and number prefixes in fallback composition', () => {
    const res = buildSentenceFromTokens(['YES', 'I', 'KNOW']);
    expect(res.suggestedSentence).toBe('Yes I know.');
  });

  it('joins consecutive one-handed ASL A-Z fingerspelled letters into a word', () => {
    const res = buildSentenceFromTokens(['H', 'E', 'L', 'P']);
    expect(res.suggestedSentence).toBe('Help.');
  });
});
