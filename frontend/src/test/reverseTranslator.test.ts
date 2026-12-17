import { describe, expect, it } from 'vitest';
import { translateTextToAsl } from '../services/reverseTranslator';

describe('reverseTranslator', () => {
  it('maps English input to ASL glosses and places WH-words at the end', () => {
    const res = translateTextToAsl('Where is the bathroom');
    expect(res.aslGlossSequence).toEqual(['BATHROOM', 'WHERE']);
    expect(res.unsupportedTokens).toEqual([]);
  });

  it('reports unsupported words honestly instead of fabricating signs', () => {
    const res = translateTextToAsl('Hello astronaut');
    expect(res.aslGlossSequence).toEqual(['HELLO']);
    expect(res.unsupportedTokens).toEqual(['astronaut']);
  });
});
