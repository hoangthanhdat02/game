import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  CreateRoomSchema,
  CupidActionSchema,
  DayVoteSchema,
  JoinRoomSchema,
  KickPlayerSchema,
  RoomCodeParamSchema,
  SingleTargetActionSchema,
  StartGameSchema,
  ToggleVoiceMuteSchema,
  UpdateSettingsSchema,
  WitchActionSchema,
  type CreateOrJoinRoomResponse,
  type CreateRoomInput,
  type CupidActionInput,
  type DayVoteInput,
  type JoinRoomInput,
  type KickPlayerInput,
  type PlayerRoomView,
  type SingleTargetActionInput,
  type StartGameInput,
  type ToggleVoiceMuteInput,
  type UpdateSettingsInput,
  type WitchActionInput,
} from '@ma-soi/shared';
import { OptionalPlayerToken, RequiredPlayerToken } from '../../common/player-token.decorator';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { RoomsGateway } from './rooms.gateway';
import { RoomsService } from './rooms.service';

const codePipe = new ZodValidationPipe(RoomCodeParamSchema);

@Controller('v1/rooms')
export class RoomsController {
  constructor(
    private readonly roomsService: RoomsService,
    private readonly roomsGateway: RoomsGateway,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  createRoom(
    @Body(new ZodValidationPipe(CreateRoomSchema)) body: CreateRoomInput,
  ): CreateOrJoinRoomResponse {
    return this.roomsService.createRoom(body);
  }

  @Get(':code')
  getRoom(
    @Param('code', codePipe) code: string,
    @OptionalPlayerToken() token: string | null,
  ): { room: PlayerRoomView } {
    return { room: this.roomsService.getRoomForToken(code, token) };
  }

  @Post(':code/join')
  @HttpCode(HttpStatus.CREATED)
  joinRoom(
    @Param('code', codePipe) code: string,
    @Body(new ZodValidationPipe(JoinRoomSchema)) body: JoinRoomInput,
  ): CreateOrJoinRoomResponse {
    const res = this.roomsService.joinRoom(code, body);
    this.roomsGateway.broadcastRoomState(code);
    return res;
  }

  @Patch(':code/settings')
  updateSettings(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(UpdateSettingsSchema)) body: UpdateSettingsInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.updateSettings(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/voice/mute')
  @HttpCode(HttpStatus.OK)
  toggleVoiceMute(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(ToggleVoiceMuteSchema)) body: ToggleVoiceMuteInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.togglePlayerVoiceMute(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/kick')
  @HttpCode(HttpStatus.OK)
  kickPlayer(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(KickPlayerSchema)) body: KickPlayerInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.kickPlayer(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Delete(':code/leave')
  @HttpCode(HttpStatus.NO_CONTENT)
  leaveRoom(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): void {
    this.roomsService.leaveRoom(code, token);
    this.roomsGateway.broadcastRoomState(code);
  }

  @Post(':code/start')
  @HttpCode(HttpStatus.OK)
  startGame(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(StartGameSchema)) body: StartGameInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.startGame(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/ready')
  @HttpCode(HttpStatus.OK)
  markReady(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.markReady(code, token);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/force-night')
  @HttpCode(HttpStatus.OK)
  forceStartNight(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.forceStartNight(code, token);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/skip-night-step')
  @HttpCode(HttpStatus.OK)
  skipNightStep(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.skipCurrentNightStep(code, token);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/action/cupid')
  @HttpCode(HttpStatus.OK)
  cupidAction(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(CupidActionSchema)) body: CupidActionInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.submitCupidAction(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/action/guard')
  @HttpCode(HttpStatus.OK)
  guardAction(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(SingleTargetActionSchema)) body: SingleTargetActionInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.submitGuardAction(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/action/werewolf')
  @HttpCode(HttpStatus.OK)
  wolfAction(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(SingleTargetActionSchema)) body: SingleTargetActionInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.submitWerewolfAction(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/action/white-wolf')
  @HttpCode(HttpStatus.OK)
  whiteWolfAction(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(SingleTargetActionSchema)) body: SingleTargetActionInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.submitWhiteWolfAction(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/action/piper')
  @HttpCode(HttpStatus.OK)
  piperAction(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(SingleTargetActionSchema)) body: SingleTargetActionInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.submitPiperAction(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/action/seer')
  @HttpCode(HttpStatus.OK)
  seerAction(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(SingleTargetActionSchema)) body: SingleTargetActionInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.submitSeerAction(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/action/witch')
  @HttpCode(HttpStatus.OK)
  witchAction(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(WitchActionSchema)) body: WitchActionInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.submitWitchAction(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/action/hunter')
  @HttpCode(HttpStatus.OK)
  hunterShot(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(SingleTargetActionSchema)) body: SingleTargetActionInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.submitHunterShot(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/day/discuss')
  @HttpCode(HttpStatus.OK)
  beginDiscuss(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.beginDayDiscussion(code, token);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/day/open-mayor-vote')
  @HttpCode(HttpStatus.OK)
  openMayorVote(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.openMayorVote(code, token);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/day/mayor-vote')
  @HttpCode(HttpStatus.OK)
  castMayorVote(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(DayVoteSchema)) body: DayVoteInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.castMayorVote(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/day/finalize-mayor-vote')
  @HttpCode(HttpStatus.OK)
  finalizeMayorVote(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.forceFinalizeMayorVote(code, token);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/day/open-vote')
  @HttpCode(HttpStatus.OK)
  openVote(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.openDayVote(code, token);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/day/vote')
  @HttpCode(HttpStatus.OK)
  castVote(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(DayVoteSchema)) body: DayVoteInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.castDayVote(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/day/finalize-vote')
  @HttpCode(HttpStatus.OK)
  finalizeVote(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.forceFinalizeDayVote(code, token);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/day/next-night')
  @HttpCode(HttpStatus.OK)
  nextNight(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.startNextNight(code, token);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/reset')
  @HttpCode(HttpStatus.OK)
  reset(
    @Param('code', codePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.backToLobby(code, token);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }
}
