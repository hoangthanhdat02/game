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
  CastVoteSchema,
  CompleteTurnSchema,
  CreateRoomSchema,
  JoinRoomSchema,
  KickPlayerSchema,
  MrWhiteGuessSchema,
  RoomCodeParamSchema,
  StartGameSchema,
  ToggleVoiceMuteSchema,
  UpdateProfileSchema,
  UpdateRoomSettingsSchema,
  type CastVoteInput,
  type CompleteTurnInput,
  type CreateOrJoinRoomResponse,
  type CreateRoomInput,
  type JoinRoomInput,
  type KickPlayerInput,
  type MrWhiteGuessInput,
  type PlayerRoomView,
  type StartGameInput,
  type ToggleVoiceMuteInput,
  type UpdateProfileInput,
  type UpdateRoomSettingsInput,
} from '@cafe-spy/shared';
import {
  OptionalPlayerToken,
  RequiredPlayerToken,
} from '../../common/player-token.decorator';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { RoomsGateway } from './rooms.gateway';
import { RoomsService } from './rooms.service';

const roomCodePipe = new ZodValidationPipe(RoomCodeParamSchema);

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
    @Param('code', roomCodePipe) code: string,
    @OptionalPlayerToken() token: string | null,
  ): { room: PlayerRoomView } {
    return {
      room: this.roomsService.getRoomForToken(code, token),
    };
  }

  @Post(':code/join')
  @HttpCode(HttpStatus.CREATED)
  joinRoom(
    @Param('code', roomCodePipe) code: string,
    @Body(new ZodValidationPipe(JoinRoomSchema)) body: JoinRoomInput,
  ): CreateOrJoinRoomResponse {
    const result = this.roomsService.joinRoom(code, body);
    this.roomsGateway.broadcastRoomState(code);
    return result;
  }

  @Patch(':code/profile')
  updateProfile(
    @Param('code', roomCodePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(UpdateProfileSchema)) body: UpdateProfileInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.updateProfile(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Patch(':code/settings')
  updateSettings(
    @Param('code', roomCodePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(UpdateRoomSettingsSchema)) body: UpdateRoomSettingsInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.updateSettings(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/voice/mute')
  @HttpCode(HttpStatus.OK)
  toggleVoiceMute(
    @Param('code', roomCodePipe) code: string,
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
    @Param('code', roomCodePipe) code: string,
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
    @Param('code', roomCodePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): void {
    this.roomsService.leaveRoom(code, token);
    this.roomsGateway.broadcastRoomState(code);
  }

  @Post(':code/start')
  @HttpCode(HttpStatus.OK)
  startGame(
    @Param('code', roomCodePipe) code: string,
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
    @Param('code', roomCodePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.markPlayerReady(code, token);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/begin-speaking')
  @HttpCode(HttpStatus.OK)
  forceBeginSpeaking(
    @Param('code', roomCodePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.forceBeginSpeaking(code, token);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/turn')
  @HttpCode(HttpStatus.OK)
  completeTurn(
    @Param('code', roomCodePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(CompleteTurnSchema)) body: CompleteTurnInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.completeSpeakingTurn(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/vote')
  @HttpCode(HttpStatus.OK)
  castVote(
    @Param('code', roomCodePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(CastVoteSchema)) body: CastVoteInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.castVote(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/finalize-votes')
  @HttpCode(HttpStatus.OK)
  forceFinalizeVotes(
    @Param('code', roomCodePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.forceFinalizeVotes(code, token);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/mr-white-guess')
  @HttpCode(HttpStatus.OK)
  submitMrWhiteGuess(
    @Param('code', roomCodePipe) code: string,
    @RequiredPlayerToken() token: string,
    @Body(new ZodValidationPipe(MrWhiteGuessSchema)) body: MrWhiteGuessInput,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.submitMrWhiteGuess(code, token, body);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }

  @Post(':code/reset')
  @HttpCode(HttpStatus.OK)
  backToLobby(
    @Param('code', roomCodePipe) code: string,
    @RequiredPlayerToken() token: string,
  ): { room: PlayerRoomView } {
    const room = this.roomsService.backToLobby(code, token);
    this.roomsGateway.broadcastRoomState(code);
    return { room };
  }
}
