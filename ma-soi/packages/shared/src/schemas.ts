import { z } from 'zod';
import {
  ALLOWED_NIGHT_TIMERS,
  MAX_PLAYERS,
  MIN_PLAYERS,
} from './roles';

export const PlayerNameSchema = z
  .string()
  .trim()
  .min(1, 'Tên hiển thị không được để trống.')
  .max(24, 'Tên hiển thị tối đa 24 ký tự.');

export const RoomCodeParamSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{4,6}$/, 'Mã bàn gồm 4-6 chữ cái hoặc chữ số.');

export const RoleSetupCountsSchema = z
  .object({
    WEREWOLF: z.number().int().min(0).max(6),
    ALPHA_WOLF: z.number().int().min(0).max(1),
    WOLF_CUB: z.number().int().min(0).max(1),
    WHITE_WOLF: z.number().int().min(0).max(1),
    GUARD: z.number().int().min(0).max(2),
    SEER: z.number().int().min(0).max(2),
    WITCH: z.number().int().min(0).max(2),
    HUNTER: z.number().int().min(0).max(2),
    CUPID: z.number().int().min(0).max(1),
    ELDER: z.number().int().min(0).max(1),
    MAYOR: z.number().int().min(0).max(1),
    FOOL: z.number().int().min(0).max(1),
    TANNER: z.number().int().min(0).max(1),
    PIPER: z.number().int().min(0).max(1),
  })
  .strict();

export const CreateRoomSchema = z
  .object({
    hostName: PlayerNameSchema,
    maxPlayers: z.number().int().min(MIN_PLAYERS).max(MAX_PLAYERS).default(6),
    nightTimerSeconds: z
      .number()
      .int()
      .refine((v): v is (typeof ALLOWED_NIGHT_TIMERS)[number] =>
        (ALLOWED_NIGHT_TIMERS as readonly number[]).includes(v),
      )
      .default(25),
    soundEnabled: z.boolean().default(true),
    voiceEnabled: z.boolean().default(false),
    spectatorRevealRoles: z.boolean().default(false),
  })
  .strict();

export type CreateRoomInput = z.infer<typeof CreateRoomSchema>;

export const JoinRoomSchema = z
  .object({
    playerName: PlayerNameSchema,
  })
  .strict();

export type JoinRoomInput = z.infer<typeof JoinRoomSchema>;

export const UpdateSettingsSchema = z
  .object({
    maxPlayers: z.number().int().min(MIN_PLAYERS).max(MAX_PLAYERS).optional(),
    nightTimerSeconds: z
      .number()
      .int()
      .refine((v): v is (typeof ALLOWED_NIGHT_TIMERS)[number] =>
        (ALLOWED_NIGHT_TIMERS as readonly number[]).includes(v),
      )
      .optional(),
    roles: RoleSetupCountsSchema.optional(),
    soundEnabled: z.boolean().optional(),
    voiceEnabled: z.boolean().optional(),
    spectatorRevealRoles: z.boolean().optional(),
  })
  .strict();

export type UpdateSettingsInput = z.infer<typeof UpdateSettingsSchema>;

export const StartGameSchema = z
  .object({
    autoFitSeats: z.boolean().optional(),
  })
  .strict();

export type StartGameInput = z.infer<typeof StartGameSchema>;

export const KickPlayerSchema = z
  .object({
    targetPlayerId: z.string().trim().min(1),
  })
  .strict();

export type KickPlayerInput = z.infer<typeof KickPlayerSchema>;

export const SingleTargetActionSchema = z
  .object({
    targetPlayerId: z.string().trim().min(1).nullable(),
    convertToWolf: z.boolean().optional(),
  })
  .strict();

export type SingleTargetActionInput = z.infer<typeof SingleTargetActionSchema>;

export const CupidActionSchema = z
  .object({
    targetPlayerIds: z.array(z.string().trim().min(1)).length(2),
  })
  .strict();

export type CupidActionInput = z.infer<typeof CupidActionSchema>;

export const WitchActionSchema = z
  .object({
    healVictim: z.boolean().default(false),
    poisonTargetPlayerId: z.string().trim().min(1).nullable().default(null),
  })
  .strict();

export type WitchActionInput = z.infer<typeof WitchActionSchema>;

export const DayVoteSchema = z
  .object({
    targetPlayerId: z.string().trim().min(1).nullable(),
  })
  .strict();

export type DayVoteInput = z.infer<typeof DayVoteSchema>;

export const ToggleVoiceMuteSchema = z
  .object({
    targetPlayerId: z.string().trim().min(1),
    muted: z.boolean(),
  })
  .strict();

export type ToggleVoiceMuteInput = z.infer<typeof ToggleVoiceMuteSchema>;

export const VoiceSignalSchema = z
  .object({
    roomCode: RoomCodeParamSchema,
    targetPlayerId: z.string().trim().min(1),
    signalType: z.enum(['offer', 'answer', 'ice-candidate']),
    sdp: z
      .object({
        type: z.enum(['offer', 'answer']),
        sdp: z.string().optional(),
      })
      .optional(),
    candidate: z
      .object({
        candidate: z.string(),
        sdpMid: z.string().nullable().optional(),
        sdpMLineIndex: z.number().nullable().optional(),
      })
      .optional(),
  })
  .strict();

export type VoiceSignalPayload = z.infer<typeof VoiceSignalSchema>;

export const VoiceMuteStateSchema = z
  .object({
    roomCode: RoomCodeParamSchema,
    isSelfMuted: z.boolean(),
  })
  .strict();

export type VoiceMuteStatePayload = z.infer<typeof VoiceMuteStateSchema>;
