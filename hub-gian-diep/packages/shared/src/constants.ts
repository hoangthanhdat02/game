export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 16;
export const DEFAULT_MAX_PLAYERS = 6;

export const CAFE_DRINKS = [
  { id: 'ca-phe-sua', label: 'Cà phê sữa đá', shortLabel: 'Cà phê sữa' },
  { id: 'bac-xiu', label: 'Bạc xỉu cốt dừa', shortLabel: 'Bạc xỉu' },
  { id: 'tra-dao', label: 'Trà đào cam sả', shortLabel: 'Trà đào' },
  { id: 'matcha', label: 'Matcha kem sữa', shortLabel: 'Matcha' },
  { id: 'tra-chanh', label: 'Trà chanh giã tay', shortLabel: 'Trà chanh' },
  { id: 'cacao', label: 'Cacao nóng', shortLabel: 'Cacao' },
  { id: 'sinh-to-bo', label: 'Sinh tố bơ', shortLabel: 'Sinh tố bơ' },
  { id: 'dua-tuoi', label: 'Dừa tắc mát lạnh', shortLabel: 'Dừa tắc' },
] as const;

export type CafeDrinkId = (typeof CAFE_DRINKS)[number]['id'];

export const CAFE_AVATARS = [
  { id: 'barista', label: 'Tạp dề nâu' },
  { id: 'glasses', label: 'Kính tròn' },
  { id: 'bucket-hat', label: 'Mũ tai bèo' },
  { id: 'headphones', label: 'Tai nghe' },
  { id: 'beret', label: 'Mũ nồi' },
  { id: 'curly', label: 'Tóc xoăn' },
  { id: 'cap', label: 'Mũ lưỡi trai' },
  { id: 'bun', label: 'Tóc búi' },
  { id: 'bandana', label: 'Khăn rằn' },
  { id: 'bob', label: 'Tóc ngắn' },
  { id: 'hoodie', label: 'Áo nỉ ấm' },
  { id: 'floral', label: 'Áo hoa retro' },
] as const;

export type CafeAvatarId = (typeof CAFE_AVATARS)[number]['id'];

export const WORD_CATEGORIES = [
  { id: 'ALL', label: 'Tất cả chủ đề', description: 'Trộn ngẫu nhiên mọi chủ đề thú vị nhất' },
  { id: 'CAFE_DRINKS', label: 'Quán xá & Đồ uống', description: 'Đồ uống, món bánh ngay trên bàn cà phê' },
  { id: 'VIET_FOOD', label: 'Ẩm thực & Ăn vặt', description: 'Món ngon đường phố và bữa ăn quen thuộc' },
  { id: 'DAILY_TECH', label: 'Đời sống & Công nghệ', description: 'Ứng dụng, mạng xã hội và tiện ích hằng ngày' },
  { id: 'TRAVEL_PLACES', label: 'Địa điểm & Vi vu', description: 'Điểm hẹn cuối tuần và du lịch bụi' },
  { id: 'POP_ROMANCE', label: 'Giải trí & Tình cảm', description: 'Phim ảnh, âm nhạc và chuyện hẹn hò' },
  { id: 'EVERYDAY_ITEMS', label: 'Đồ vật quen thuộc', description: 'Vật dụng cá nhân ai cũng từng dùng' },
] as const;

export type WordCategoryId = (typeof WORD_CATEGORIES)[number]['id'];
export type SpecificWordCategoryId = Exclude<WordCategoryId, 'ALL'>;

export const FIRST_TURN_MODES = [
  {
    id: 'CIVILIAN_FIRST',
    label: 'Bảo vệ lượt mở màn',
    description: 'Người nói đầu tiên vòng 1 luôn thuộc phe Dân thường để tránh Gián điệp lỡ lời lộ ngay từ đầu.',
  },
  {
    id: 'RANDOM_NO_WHITE',
    label: 'Ngẫu nhiên (Trừ Ông Trắng)',
    description: 'Bất kỳ ai có từ khóa đều có thể mở màn vòng 1; chỉ Ông Trắng không phải nói đầu tiên.',
  },
] as const;

export type FirstTurnMode = (typeof FIRST_TURN_MODES)[number]['id'];

export const PLAYER_ROLES = ['CIVILIAN', 'SPY', 'MR_WHITE'] as const;
export type PlayerRole = (typeof PLAYER_ROLES)[number];

export const ROOM_PHASES = [
  'LOBBY',
  'ROLE_REVEAL',
  'SPEAKING',
  'VOTING',
  'MR_WHITE_GUESS',
  'GAME_OVER',
] as const;
export type RoomPhase = (typeof ROOM_PHASES)[number];

export const WINNING_TEAMS = ['CIVILIAN', 'UNDERCOVER', 'MR_WHITE'] as const;
export type WinningTeam = (typeof WINNING_TEAMS)[number];

export interface RecommendedRoleDistribution {
  spyCount: number;
  mrWhiteCount: number;
  civilianCount: number;
}

export function getRecommendedRoles(playerCount: number): RecommendedRoleDistribution {
  const clamped = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, Math.floor(playerCount)));
  if (clamped <= 6) {
    return { spyCount: 1, mrWhiteCount: 0, civilianCount: clamped - 1 };
  }
  if (clamped <= 9) {
    return { spyCount: 2, mrWhiteCount: 0, civilianCount: clamped - 2 };
  }
  return { spyCount: 3, mrWhiteCount: 0, civilianCount: clamped - 3 };
}

export interface RoleValidationResult {
  valid: boolean;
  reason?: string;
  civilianCount: number;
}

export function validateRoleDistribution(
  totalPlayers: number,
  spyCount: number,
  mrWhiteCount: number,
): RoleValidationResult {
  if (!Number.isInteger(totalPlayers) || totalPlayers < MIN_PLAYERS || totalPlayers > MAX_PLAYERS) {
    return {
      valid: false,
      reason: `Số người chơi phải từ ${MIN_PLAYERS} đến ${MAX_PLAYERS} người.`,
      civilianCount: 0,
    };
  }
  if (!Number.isInteger(spyCount) || spyCount < 1) {
    return {
      valid: false,
      reason: 'Bàn chơi cần ít nhất 1 Gián điệp.',
      civilianCount: 0,
    };
  }
  if (!Number.isInteger(mrWhiteCount) || mrWhiteCount < 0) {
    return {
      valid: false,
      reason: 'Số lượng Ông Trắng không hợp lệ.',
      civilianCount: 0,
    };
  }
  if (totalPlayers === 3 && mrWhiteCount > 0) {
    return {
      valid: false,
      reason: 'Bàn 3 người không thể có Ông Trắng (cần 2 Dân thường và 1 Gián điệp).',
      civilianCount: totalPlayers - spyCount - mrWhiteCount,
    };
  }
  const civilianCount = totalPlayers - spyCount - mrWhiteCount;
  if (civilianCount <= spyCount) {
    return {
      valid: false,
      reason: 'Số Dân thường phải nhiều hơn số Gián điệp để đảm bảo cân bằng.',
      civilianCount,
    };
  }
  if (civilianCount < spyCount + mrWhiteCount) {
    return {
      valid: false,
      reason: 'Tổng số Gián điệp và Ông Trắng không được vượt quá số Dân thường.',
      civilianCount,
    };
  }
  return { valid: true, civilianCount };
}
