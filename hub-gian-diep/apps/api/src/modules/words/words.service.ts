import { Injectable } from '@nestjs/common';
import { randomInt } from 'node:crypto';
import {
  WORD_CATEGORIES,
  type SpecificWordCategoryId,
  type WordCategoryId,
  type WordPairEntry,
} from '@cafe-spy/shared';
import { CURATED_WORD_PAIRS } from './word-pairs.data';

export interface SelectedWordDeal {
  pairId: string;
  category: SpecificWordCategoryId;
  categoryLabel: string;
  civilianWord: string;
  spyWord: string;
  sharedTraitHint: string;
}

export interface CategoryMetaItem {
  id: WordCategoryId;
  label: string;
  description: string;
  pairCount: number;
}

@Injectable()
export class WordsService {
  getTotalPairCount(): number {
    return CURATED_WORD_PAIRS.length;
  }

  getCategoriesMeta(): CategoryMetaItem[] {
    return WORD_CATEGORIES.map((category) => {
      const pairCount =
        category.id === 'ALL'
          ? CURATED_WORD_PAIRS.length
          : CURATED_WORD_PAIRS.filter((p) => p.category === category.id).length;
      return {
        id: category.id,
        label: category.label,
        description: category.description,
        pairCount,
      };
    });
  }

  pickWordDeal(category: WordCategoryId, usedPairIds: Set<string>): SelectedWordDeal {
    const pool: readonly WordPairEntry[] =
      category === 'ALL'
        ? CURATED_WORD_PAIRS
        : CURATED_WORD_PAIRS.filter((p) => p.category === category);

    let unused = pool.filter((p) => !usedPairIds.has(p.id));
    if (unused.length === 0) {
      for (const item of pool) {
        usedPairIds.delete(item.id);
      }
      unused = [...pool];
    }

    const pickedIndex = randomInt(0, unused.length);
    const pair = unused[pickedIndex] ?? pool[0]!;
    usedPairIds.add(pair.id);

    const swapDirection = randomInt(0, 2) === 1;
    const civilianWord = swapDirection ? pair.wordB : pair.wordA;
    const spyWord = swapDirection ? pair.wordA : pair.wordB;

    const categoryMeta = WORD_CATEGORIES.find((c) => c.id === pair.category);

    return {
      pairId: pair.id,
      category: pair.category,
      categoryLabel: categoryMeta?.label ?? 'Chủ đề chung',
      civilianWord,
      spyWord,
      sharedTraitHint: pair.sharedTraitHint,
    };
  }
}
