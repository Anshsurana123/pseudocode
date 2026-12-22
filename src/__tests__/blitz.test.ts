import { describe, expect, it } from 'vitest';
import { generateBlitzQuestion, type BlitzCategory } from '../data/blitzGenerator';

describe('Speed Blitz Procedural Question Generator', () => {
  const categories: BlitzCategory[] = ['all', 'operators', 'strings', 'logic', 'traps'];

  it('generates 200 valid unambiguous questions across all categories', () => {
    for (const cat of categories) {
      for (let i = 0; i < 40; i++) {
        const q = generateBlitzQuestion(cat);
        expect(q.prompt.length).toBeGreaterThan(0);
        expect(q.options.length).toBe(4);
        if (new Set(q.options).size !== 4) {
          console.error('DUPE BLITZ:', q);
        }
        expect(new Set(q.options).size).toBe(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(4);
        expect(q.explanation.length).toBeGreaterThan(0);
      }
    }
  });
});
