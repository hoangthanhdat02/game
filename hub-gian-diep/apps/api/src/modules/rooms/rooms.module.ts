import { Module } from '@nestjs/common';
import { WordsModule } from '../words/words.module';
import { RoomsController } from './rooms.controller';
import { RoomsGateway } from './rooms.gateway';
import { InMemoryRoomsRepository, ROOMS_REPOSITORY } from './rooms.repository';
import { RoomsService } from './rooms.service';

@Module({
  imports: [WordsModule],
  controllers: [RoomsController],
  providers: [
    {
      provide: ROOMS_REPOSITORY,
      useClass: InMemoryRoomsRepository,
    },
    RoomsService,
    RoomsGateway,
  ],
  exports: [RoomsService],
})
export class RoomsModule {}
