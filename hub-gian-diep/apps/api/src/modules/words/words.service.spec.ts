import { CURATED_WORD_PAIRS } from './word-pairs.data';
import { WordsService } from './words.module';

describe('WordsService & Curated Vietnamese Word Pairs', () => {
  const service = new WordsService();

  it('contains at least 125 curated high-similarity pairs balanced across 6 categories', () => {
    expect(service.getTotalPairCount()).toBeGreaterThanOrEqual(125);
    const categories = service.getCategoriesMeta();
    const specific = categories.filter((c) => c.id !== 'ALL');
    expect(specific).toHaveLength(6);
    for (const cat of specific) {
      expect(cat.pairCount).toBeGreaterThanOrEqual(20);
    }
  });

  it('has unique IDs, distinct non-empty wordA/wordB, and a sharedTraitHint on every pair', () => {
    const ids = new Set<string>();
    const allWords = new Set<string>();

    for (const pair of CURATED_WORD_PAIRS) {
      expect(ids.has(pair.id)).toBe(false);
      ids.add(pair.id);

      const normA = pair.wordA.trim().toLocaleLowerCase('vi-VN');
      const normB = pair.wordB.trim().toLocaleLowerCase('vi-VN');
      expect(normA.length).toBeGreaterThan(1);
      expect(normB.length).toBeGreaterThan(1);
      expect(normA).not.toBe(normB);
      expect(pair.sharedTraitHint.trim().length).toBeGreaterThan(15);

      expect(allWords.has(normA)).toBe(false);
      expect(allWords.has(normB)).toBe(false);
      allWords.add(normA);
      allWords.add(normB);
    }
  });

  it('never repeats a word pair in a session until the category pool is exhausted', () => {
    const used = new Set<string>();
    const totalCafePairs = CURATED_WORD_PAIRS.filter(
      (p) => p.category === 'CAFE_DRINKS',
    ).length;

    const drawnIds: string[] = [];
    for (let i = 0; i < totalCafePairs; i += 1) {
      const deal = service.pickWordDeal('CAFE_DRINKS', used);
      expect(drawnIds).not.toContain(deal.pairId);
      drawnIds.push(deal.pairId);
    }

    expect(used.size).toBe(totalCafePairs);
    const recycled = service.pickWordDeal('CAFE_DRINKS', used);
    expect(recycled.category).toBe('CAFE_DRINKS');
    expect(used.size).toBe(1);
  });
});
