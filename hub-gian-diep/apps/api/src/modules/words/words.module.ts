import { Controller, Get, Module } from '@nestjs/common';
import { WordsService, type CategoryMetaItem } from './words.service';

export { WordsService, type CategoryMetaItem, type SelectedWordDeal } from './words.service';

@Controller('v1/categories')
export class WordsController {
  constructor(private readonly wordsService: WordsService) {}

  @Get()
  listCategories(): { data: CategoryMetaItem[] } {
    return {
      data: this.wordsService.getCategoriesMeta(),
    };
  }
}

@Module({
  controllers: [WordsController],
  providers: [WordsService],
  exports: [WordsService],
})
export class WordsModule {}
