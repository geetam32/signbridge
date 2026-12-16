import { describe, expect, it } from 'vitest';
import { translateTextToIsl } from '../services/reverseTranslator';

describe('reverseTranslator', () => {
  it('maps English input to ISL glosses and places WH-words at the end', () => {
    const res = translateTextToIsl('Where is the bathroom');
    expect(res.islGlossSequence).toEqual(['BATHROOM', 'WHERE']);
    expect(res.unsupportedTokens).toEqual([]);
  });

  it('reports unsupported words honestly instead of fabricating signs', () => {
    const res = translateTextToIsl('Hello astronaut');
    expect(res.islGlossSequence).toEqual(['HELLO']);
    expect(res.unsupportedTokens).toEqual(['astronaut']);
  });
});
