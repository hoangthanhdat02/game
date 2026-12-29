import { z } from 'zod';
import {
  CAFE_AVATARS,
  CAFE_DRINKS,
  FIRST_TURN_MODES,
  MAX_PLAYERS,
  MIN_PLAYERS,
  WORD_CATEGORIES,
} from './constants';

const avatarIds = CAFE_AVATARS.map((a) => a.id) as [
  (typeof CAFE_AVATARS)[number]['id'],
  ...Array<(typeof CAFE_AVATARS)[number]['id']>,
];

const drinkIds = CAFE_DRINKS.map((d) => d.id) as [
  (typeof CAFE_DRINKS)[number]['id'],
  ...Array<(typeof CAFE_DRINKS)[number]['id']>,
];

const categoryIds = WORD_CATEGORIES.map((c) => c.id) as [
  (typeof WORD_CATEGORIES)[number]['id'],
  ...Array<(typeof WORD_CATEGORIES)[number]['id']>,
];

const firstTurnModeIds = FIRST_TURN_MODES.map((m) => m.id) as [
  (typeof FIRST_TURN_MODES)[number]['id'],
  ...Array<(typeof FIRST_TURN_MODES)[number]['id']>,
];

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

export const CreateRoomSchema = z
  .object({
    hostName: PlayerNameSchema,
    avatarId: z.enum(avatarIds).default('barista'),
    drinkId: z.enum(drinkIds).default('ca-phe-sua'),
    maxPlayers: z.number().int().min(MIN_PLAYERS).max(MAX_PLAYERS).default(6),
    category: z.enum(categoryIds).default('ALL'),
    firstTurnMode: z.enum(firstTurnModeIds).default('CIVILIAN_FIRST'),
    voiceEnabled: z.boolean().default(false),
  })
  .strict();

export type CreateRoomInput = z.infer<typeof CreateRoomSchema>;

export const JoinRoomSchema = z
  .object({
    playerName: PlayerNameSchema,
    avatarId: z.enum(avatarIds).default('glasses'),
    drinkId: z.enum(drinkIds).default('bac-xiu'),
    seatIndex: z.number().int().min(0).max(MAX_PLAYERS - 1).optional(),
  })
  .strict();

export type JoinRoomInput = z.infer<typeof JoinRoomSchema>;

export const UpdateProfileSchema = z
  .object({
    playerName: PlayerNameSchema.optional(),
    avatarId: z.enum(avatarIds).optional(),
    drinkId: z.enum(drinkIds).optional(),
    seatIndex: z.number().int().min(0).max(MAX_PLAYERS - 1).optional(),
  })
  .strict();

export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;

export const UpdateRoomSettingsSchema = z
  .object({
    maxPlayers: z.number().int().min(MIN_PLAYERS).max(MAX_PLAYERS).optional(),
    spyCount: z.number().int().min(1).max(MAX_PLAYERS - 2).optional(),
    mrWhiteCount: z.number().int().min(0).max(MAX_PLAYERS - 2).optional(),
    category: z.enum(categoryIds).optional(),
    firstTurnMode: z.enum(firstTurnModeIds).optional(),
    voiceEnabled: z.boolean().optional(),
  })
  .strict();

export type UpdateRoomSettingsInput = z.infer<typeof UpdateRoomSettingsSchema>;

export const StartGameSchema = z
  .object({
    autoFitSeats: z.boolean().optional(),
  })
  .strict();

export type StartGameInput = z.infer<typeof StartGameSchema>;

export const CompleteTurnSchema = z
  .object({
    clueText: z
      .string()
      .trim()
      .max(80, 'Ghi chú mô tả tối đa 80 ký tự.')
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
  })
  .strict();

export type CompleteTurnInput = z.infer<typeof CompleteTurnSchema>;

export const CastVoteSchema = z
  .object({
    targetPlayerId: z.string().trim().min(1, 'Vui lòng chọn người bạn nghi ngờ.'),
  })
  .strict();

export type CastVoteInput = z.infer<typeof CastVoteSchema>;

export const MrWhiteGuessSchema = z
  .object({
    guessWord: z
      .string()
      .trim()
      .max(50, 'Từ khóa đoán tối đa 50 ký tự.')
      .optional()
      .default(''),
    giveUp: z.boolean().optional().default(false),
  })
  .strict();

export type MrWhiteGuessInput = z.infer<typeof MrWhiteGuessSchema>;

export const KickPlayerSchema = z
  .object({
    targetPlayerId: z.string().trim().min(1),
  })
  .strict();

export type KickPlayerInput = z.infer<typeof KickPlayerSchema>;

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
