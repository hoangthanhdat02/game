import { Controller, Get, Module } from '@nestjs/common';
import { WordsModule } from '../words/words.module';
import { WordsService } from '../words/words.service';

@Controller()
export class HealthController {
  constructor(private readonly wordsService: WordsService) {}

  @Get('health')
  getLiveness(): { status: 'ok'; service: string; timestamp: string } {
    return {
      status: 'ok',
      service: 'cafe-spy-api',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('ready')
  getReadiness(): { status: 'ready'; wordPairsCount: number; timestamp: string } {
    const totalPairs = this.wordsService.getTotalPairCount();
    return {
      status: 'ready',
      wordPairsCount: totalPairs,
      timestamp: new Date().toISOString(),
    };
  }
}

@Module({
  imports: [WordsModule],
  controllers: [HealthController],
})
export class HealthModule {}
