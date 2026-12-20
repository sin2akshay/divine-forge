import { describe, expect, it } from 'vitest';
import { withFuzzyPrefix } from '../src/lib/fuzzy';

describe('withFuzzyPrefix', () => {
  it('adds a tilde and moves the caret', () => {
    expect(withFuzzyPrefix('cold', 4, 'insertText')).toEqual({ value: '~cold', caret: 5 });
    expect(withFuzzyPrefix('cold', null, 'insertText')).toEqual({ value: '~cold', caret: 5 });
  });
  it('leaves tildes, empty text and deletions alone', () => {
    expect(withFuzzyPrefix('~cold', 5, 'insertText')).toBeNull();
    expect(withFuzzyPrefix('', 0, 'insertText')).toBeNull();
    expect(withFuzzyPrefix('cold', 4, 'deleteContentBackward')).toBeNull();
  });
});
