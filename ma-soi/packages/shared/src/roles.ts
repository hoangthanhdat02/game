export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 16;
export const DEFAULT_MAX_PLAYERS = 6;
export const DEFAULT_NIGHT_TIMER_SECONDS = 25;
export const ALLOWED_NIGHT_TIMERS = [20, 25, 30] as const;
export type NightTimerSeconds = (typeof ALLOWED_NIGHT_TIMERS)[number];

export const ALL_ROLES = [
  // Phe Ma Sói (4)
  'WEREWOLF',
  'ALPHA_WOLF',
  'WOLF_CUB',
  'WHITE_WOLF',
  // Phe Dân Làng (9)
  'VILLAGER',
  'GUARD',
  'SEER',
  'WITCH',
  'HUNTER',
  'CUPID',
  'ELDER',
  'MAYOR',
  'FOOL',
  // Phe Độc Lập / Thứ 3 (2)
  'TANNER',
  'PIPER',
] as const;

export type WerewolfRole = (typeof ALL_ROLES)[number];
export type RoleTeam = 'VILLAGE' | 'WOLF' | 'SOLO';

export const WOLF_PACK_ROLES: readonly WerewolfRole[] = [
  'WEREWOLF',
  'ALPHA_WOLF',
  'WOLF_CUB',
  'WHITE_WOLF',
];

export function isWolfPackRole(role: WerewolfRole | null): boolean {
  return role !== null && WOLF_PACK_ROLES.includes(role);
}

export interface RoleDefinition {
  id: WerewolfRole;
  name: string;
  team: RoleTeam;
  teamLabel: string;
  wakesAtNight: boolean;
  wakeOrder: number | null;
  voiceWakePrompt: string;
  shortTagline: string;
  howToPlay: readonly string[];
  importantNotes: readonly string[];
  winCondition: string;
}

export const ROLE_DEFINITIONS: Record<WerewolfRole, RoleDefinition> = {
  WEREWOLF: {
    id: 'WEREWOLF',
    name: 'Ma Sói',
    team: 'WOLF',
    teamLabel: 'Phe Ma Sói',
    wakesAtNight: true,
    wakeOrder: 3,
    voiceWakePrompt: 'Ma Sói ơi, hãy thức dậy và chọn con mồi đêm nay.',
    shortTagline: 'Cắn 1 người mỗi đêm và ngụy trang ban ngày.',
    howToPlay: [
      'Khi máy rung báo tới lượt Ma Sói, mở mắt và chọn 1 người còn sống để cắn.',
      'Thấy tên đồng đội Sói trên màn hình để phối hợp thống nhất mục tiêu.',
      'Ban ngày đóng giả Dân làng để tránh bị cả làng treo cổ.',
    ],
    importantNotes: [
      'Nếu các Sói chọn khác nhau, mục tiêu nhiều phiếu nhất sẽ bị cắn.',
      'Không Sói nào chọn thì đêm đó coi như bỏ cắn.',
    ],
    winCondition: 'Số Ma Sói còn sống ≥ số người không thuộc phe Sói còn sống.',
  },
  ALPHA_WOLF: {
    id: 'ALPHA_WOLF',
    name: 'Sói Đầu Đàn',
    team: 'WOLF',
    teamLabel: 'Phe Ma Sói',
    wakesAtNight: true,
    wakeOrder: 3,
    voiceWakePrompt: 'Ma Sói ơi, hãy thức dậy và chọn con mồi đêm nay.',
    shortTagline: 'Cùng cắn với đàn Sói, có 1 lần biến nạn nhân thành Ma Sói.',
    howToPlay: [
      'Thức dậy cùng bầy Ma Sói mỗi đêm để chọn nạn nhân.',
      'Bật nút "Biến hóa thành Ma Sói (1 lần/ván)" nếu muốn kết nạp nạn nhân vào đàn Sói thay vì giết họ.',
      'Người bị cắn biến thành Ma Sói sẽ không chết vào sáng hôm sau.',
    ],
    importantNotes: [
      'Quyền biến hóa chỉ dùng duy nhất 1 lần trong cả ván.',
      'Nếu nạn nhân được Bảo vệ hoặc Phù thủy cứu thì việc biến hóa không xảy ra (không mất lượt).',
    ],
    winCondition: 'Cùng phe Ma Sói áp đảo dân làng.',
  },
  WOLF_CUB: {
    id: 'WOLF_CUB',
    name: 'Sói Con',
    team: 'WOLF',
    teamLabel: 'Phe Ma Sói',
    wakesAtNight: true,
    wakeOrder: 3,
    voiceWakePrompt: 'Ma Sói ơi, hãy thức dậy và chọn con mồi đêm nay.',
    shortTagline: 'Nếu Sói Con chết, đêm sau đàn Sói được cắn 2 người.',
    howToPlay: [
      'Thức dậy cùng bầy Ma Sói như Sói thường.',
      'Nếu bị treo cổ hoặc bị giết, sự hy sinh của bạn giúp đàn Sói nổi giận ở đêm kế tiếp.',
    ],
    importantNotes: [
      'Đêm ngay sau khi Sói Con chết, đàn Sói được chọn tới 2 nạn nhân cùng lúc!',
    ],
    winCondition: 'Cùng phe Ma Sói áp đảo dân làng.',
  },
  WHITE_WOLF: {
    id: 'WHITE_WOLF',
    name: 'Sói Trắng',
    team: 'SOLO',
    teamLabel: 'Phe Độc Lập (Đóng giả Sói)',
    wakesAtNight: true,
    wakeOrder: 6,
    voiceWakePrompt: 'Sói Trắng ơi, hãy thức dậy.',
    shortTagline: 'Đêm chẵn được cắn chết 1 Ma Sói khác để thắng một mình.',
    howToPlay: [
      'Mỗi đêm vẫn thức dậy chung với bầy Ma Sói để giả làm đồng đội.',
      'Vào ĐÊM CHẴN (Đêm 2, 4, 6...), bạn có thêm 1 lượt thức dậy riêng để cắn chết 1 Ma Sói khác (hoặc bỏ qua).',
    ],
    importantNotes: [
      'Tiên tri soi bạn vẫn ra kết quả "Thuộc phe Ma Sói".',
      'Không cần giết đồng đội quá sớm nếu phe Dân còn quá đông!',
    ],
    winCondition: 'Trở thành người duy nhất sống sót cuối cùng trong làng.',
  },
  VILLAGER: {
    id: 'VILLAGER',
    name: 'Dân làng',
    team: 'VILLAGE',
    teamLabel: 'Phe Dân Làng',
    wakesAtNight: false,
    wakeOrder: null,
    voiceWakePrompt: '',
    shortTagline: 'Vũ khí duy nhất là suy luận và lá phiếu ban ngày.',
    howToPlay: [
      'Ban đêm ngủ yên chờ trời sáng.',
      'Ban ngày lắng nghe lời khai, tìm sơ hở và bỏ phiếu treo cổ Ma Sói.',
    ],
    importantNotes: [
      'Đừng để lộ màn hình khi đang nhắm mắt.',
    ],
    winCondition: 'Tiêu diệt hết toàn bộ Ma Sói trong làng.',
  },
  GUARD: {
    id: 'GUARD',
    name: 'Bảo vệ',
    team: 'VILLAGE',
    teamLabel: 'Phe Dân Làng',
    wakesAtNight: true,
    wakeOrder: 2,
    voiceWakePrompt: 'Bảo vệ ơi, hãy thức dậy và chọn người cần che chở.',
    shortTagline: 'Mỗi đêm che chở 1 người khỏi nanh Ma Sói.',
    howToPlay: [
      'Chọn 1 người còn sống (có thể tự chọn mình) để che chở đêm nay.',
      'Nếu Ma Sói cắn trúng người đó, họ sống sót qua đêm.',
    ],
    importantNotes: [
      'KHÔNG được bảo vệ cùng 1 người trong 2 đêm liên tiếp.',
      'Không chặn được bình độc của Phù thủy.',
    ],
    winCondition: 'Tiêu diệt hết toàn bộ Ma Sói trong làng.',
  },
  SEER: {
    id: 'SEER',
    name: 'Tiên tri',
    team: 'VILLAGE',
    teamLabel: 'Phe Dân Làng',
    wakesAtNight: true,
    wakeOrder: 4,
    voiceWakePrompt: 'Tiên tri ơi, hãy thức dậy và chọn người để soi.',
    shortTagline: 'Mỗi đêm soi 1 người biết có phải Ma Sói không.',
    howToPlay: [
      'Chọn 1 người còn sống để soi danh tính.',
      'Màn hình báo ngay "Thuộc phe Ma Sói" hoặc "Không phải Ma Sói" và lưu lịch sử.',
    ],
    importantNotes: [
      'Mỗi đêm chỉ soi được duy nhất 1 người.',
      'Tiên tri soi cả Sói Đầu Đàn, Sói Con, Sói Trắng đều ra "Thuộc phe Ma Sói".',
    ],
    winCondition: 'Tiêu diệt hết toàn bộ Ma Sói trong làng.',
  },
  WITCH: {
    id: 'WITCH',
    name: 'Phù thủy',
    team: 'VILLAGE',
    teamLabel: 'Phe Dân Làng',
    wakesAtNight: true,
    wakeOrder: 5,
    voiceWakePrompt: 'Phù thủy ơi, hãy thức dậy để dùng bình thuốc của mình.',
    shortTagline: '1 bình cứu và 1 bình độc dùng cho cả ván.',
    howToPlay: [
      'Thấy tên nạn nhân bị Ma Sói cắn đêm nay → chọn Cứu hoặc Bỏ qua (Skip).',
      'Có thể dùng thêm Bình Độc để giết 1 người còn sống bất kỳ (hoặc Bỏ qua).',
    ],
    importantNotes: [
      'Mỗi bình chỉ dùng 1 lần/ván.',
      'Bình độc xuyên qua khiên Bảo vệ và làm Thợ săn không kịp bắn.',
    ],
    winCondition: 'Tiêu diệt hết toàn bộ Ma Sói trong làng.',
  },
  HUNTER: {
    id: 'HUNTER',
    name: 'Thợ săn',
    team: 'VILLAGE',
    teamLabel: 'Phe Dân Làng',
    wakesAtNight: false,
    wakeOrder: null,
    voiceWakePrompt: '',
    shortTagline: 'Khi chết (không do độc) được bắn theo 1 người.',
    howToPlay: [
      'Ban đêm ngủ yên như Dân làng.',
      'Khi bị Ma Sói cắn hoặc treo cổ, có 10 giây để bắn hạ 1 người còn sống bất kỳ.',
    ],
    importantNotes: [
      'Nếu trúng Bình Độc của Phù thủy sẽ không kịp bắn.',
    ],
    winCondition: 'Tiêu diệt hết toàn bộ Ma Sói trong làng.',
  },
  CUPID: {
    id: 'CUPID',
    name: 'Thần tình yêu',
    team: 'VILLAGE',
    teamLabel: 'Phe Dân Làng',
    wakesAtNight: true,
    wakeOrder: 1,
    voiceWakePrompt: 'Thần tình yêu ơi, hãy thức dậy và se duyên cho hai người.',
    shortTagline: 'Đêm 1 ghép 2 người thành cặp đôi sinh tử.',
    howToPlay: [
      'Chỉ thức dậy Đêm 1 để chọn 2 người bất kỳ ghép thành cặp đôi.',
      'Nếu 1 người chết, người kia cũng chết theo vì đau buồn.',
    ],
    importantNotes: [
      'Nếu cặp đôi gồm 1 Sói + 1 phe Dân, họ tạo thành phe thứ 3 và thắng khi còn đúng 2 người họ!',
    ],
    winCondition: 'Cùng phe Dân làng (hoặc cùng người yêu nếu tự ghép khác phe).',
  },
  ELDER: {
    id: 'ELDER',
    name: 'Già làng',
    team: 'VILLAGE',
    teamLabel: 'Phe Dân Làng',
    wakesAtNight: false,
    wakeOrder: null,
    voiceWakePrompt: '',
    shortTagline: 'Có 2 mạng trước nanh Ma Sói.',
    howToPlay: [
      'Chịu được lần cắn đầu tiên của Ma Sói mà không chết (giáp vỡ thầm lặng).',
      'Lần cắn thứ 2 hoặc bị treo cổ/đầu độc sẽ chết ngay.',
    ],
    importantNotes: [
      'Cực kỳ cứng cáp để làm khiên tâm lý dẫn dắt làng!',
    ],
    winCondition: 'Tiêu diệt hết toàn bộ Ma Sói trong làng.',
  },
  MAYOR: {
    id: 'MAYOR',
    name: 'Trưởng làng',
    team: 'VILLAGE',
    teamLabel: 'Phe Dân Làng',
    wakesAtNight: false,
    wakeOrder: null,
    voiceWakePrompt: '',
    shortTagline: 'Lá phiếu treo cổ ban ngày được tính 1,5 phiếu (phá thế hòa).',
    howToPlay: [
      'Mỗi khi bỏ phiếu treo cổ ban ngày, phiếu của bạn tự động có giá trị bằng 1,5 phiếu thường.',
      'Quan sát kỹ để dẫn dắt dân làng vote đúng Ma Sói.',
    ],
    importantNotes: [
      'Quyền lực ×1,5 hoạt động âm thầm trên hệ thống đếm phiếu.',
    ],
    winCondition: 'Tiêu diệt hết toàn bộ Ma Sói trong làng.',
  },
  FOOL: {
    id: 'FOOL',
    name: 'Kẻ ngốc',
    team: 'VILLAGE',
    teamLabel: 'Phe Dân Làng',
    wakesAtNight: false,
    wakeOrder: null,
    voiceWakePrompt: '',
    shortTagline: 'Bị treo cổ lần đầu không chết nhưng mất quyền bỏ phiếu.',
    howToPlay: [
      'Nếu lỡ bị cả làng treo cổ, bạn lật bài là Kẻ ngốc nên được tha mạng.',
      'Sau đó bạn vẫn ở lại thảo luận giúp làng nhưng không còn quyền bỏ phiếu treo cổ.',
    ],
    importantNotes: [
      'Miễn nhiễm với treo cổ ban ngày đúng 1 lần; vẫn bị Ma Sói cắn hoặc trúng độc chết như thường.',
    ],
    winCondition: 'Tiêu diệt hết toàn bộ Ma Sói trong làng.',
  },
  TANNER: {
    id: 'TANNER',
    name: 'Kẻ chán đời',
    team: 'SOLO',
    teamLabel: 'Phe Độc Lập',
    wakesAtNight: false,
    wakeOrder: null,
    voiceWakePrompt: '',
    shortTagline: 'Cố tình diễn nghi để lừa cả làng treo cổ chính mình.',
    howToPlay: [
      'Không đứng về phe Dân hay phe Sói.',
      'Ban ngày hãy tỏ ra đáng nghi vừa đủ để cả làng vote treo cổ bạn!',
    ],
    importantNotes: [
      'Nếu bị Ma Sói cắn hoặc trúng độc chết thì bạn THUA — bắt buộc phải chết trên giá treo cổ!',
    ],
    winCondition: 'Bị cả làng bỏ phiếu treo cổ thành công → THẮNG NGAY LẬP TỨC!',
  },
  PIPER: {
    id: 'PIPER',
    name: 'Thổi sáo',
    team: 'SOLO',
    teamLabel: 'Phe Độc Lập',
    wakesAtNight: true,
    wakeOrder: 7,
    voiceWakePrompt: 'Người thổi sáo ơi, hãy thức dậy và thôi miên một người.',
    shortTagline: 'Mỗi đêm thôi miên 1 người, thôi miên hết người sống là thắng.',
    howToPlay: [
      'Mỗi đêm thức dậy riêng và chọn 1 người còn sống chưa bị thôi miên.',
      'Thắng ngay khi tất cả những người còn sống khác (dù Sói hay Dân) đều đã bị bạn thôi miên.',
    ],
    importantNotes: [
      'Nạn nhân bị thôi miên không biết mình đã dính bùa.',
    ],
    winCondition: 'Toàn bộ người chơi còn sống khác đều đã bị thôi miên.',
  },
};

export interface RoleSetupCounts {
  WEREWOLF: number;
  ALPHA_WOLF: number;
  WOLF_CUB: number;
  WHITE_WOLF: number;
  GUARD: number;
  SEER: number;
  WITCH: number;
  HUNTER: number;
  CUPID: number;
  ELDER: number;
  MAYOR: number;
  FOOL: number;
  TANNER: number;
  PIPER: number;
}

export function createEmptyRoleSetup(): RoleSetupCounts {
  return {
    WEREWOLF: 0,
    ALPHA_WOLF: 0,
    WOLF_CUB: 0,
    WHITE_WOLF: 0,
    GUARD: 0,
    SEER: 0,
    WITCH: 0,
    HUNTER: 0,
    CUPID: 0,
    ELDER: 0,
    MAYOR: 0,
    FOOL: 0,
    TANNER: 0,
    PIPER: 0,
  };
}

export function getTotalWolves(roles: RoleSetupCounts): number {
  return roles.WEREWOLF + roles.ALPHA_WOLF + roles.WOLF_CUB + roles.WHITE_WOLF;
}

export function getSpecialRoleTotal(roles: RoleSetupCounts): number {
  return Object.values(roles).reduce((sum, n) => sum + n, 0);
}

export function getRecommendedRoleSetup(playerCount: number): RoleSetupCounts {
  const clamped = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, Math.floor(playerCount)));
  const r = createEmptyRoleSetup();
  if (clamped <= 4) {
    r.WEREWOLF = 1;
    r.GUARD = 1;
    r.SEER = 1;
    return r;
  }
  if (clamped === 5) {
    r.WEREWOLF = 1;
    r.GUARD = 1;
    r.SEER = 1;
    r.WITCH = 1;
    return r;
  }
  if (clamped <= 7) {
    r.WEREWOLF = 2;
    r.GUARD = 1;
    r.SEER = 1;
    r.WITCH = 1;
    return r;
  }
  if (clamped <= 9) {
    r.WEREWOLF = 1;
    r.ALPHA_WOLF = 1;
    r.GUARD = 1;
    r.SEER = 1;
    r.WITCH = 1;
    r.HUNTER = 1;
    r.TANNER = 1;
    return r;
  }
  r.WEREWOLF = 1;
  r.ALPHA_WOLF = 1;
  r.WOLF_CUB = 1;
  r.GUARD = 1;
  r.SEER = 1;
  r.WITCH = 1;
  r.HUNTER = 1;
  r.CUPID = 1;
  r.ELDER = 1;
  r.TANNER = 1;
  return r;
}

export function validateRoleSetup(
  totalPlayers: number,
  roles: RoleSetupCounts,
): { valid: boolean; reason?: string; villagerCount: number } {
  if (!Number.isInteger(totalPlayers) || totalPlayers < MIN_PLAYERS || totalPlayers > MAX_PLAYERS) {
    return {
      valid: false,
      reason: `Số người chơi phải từ ${MIN_PLAYERS} đến ${MAX_PLAYERS} người.`,
      villagerCount: 0,
    };
  }
  const wolves = getTotalWolves(roles);
  if (wolves < 1) {
    return {
      valid: false,
      reason: 'Bộ bài cần ít nhất 1 lá thuộc phe Ma Sói.',
      villagerCount: 0,
    };
  }
  const specialTotal = getSpecialRoleTotal(roles);
  if (specialTotal > totalPlayers) {
    return {
      valid: false,
      reason: `Tổng số lá chức năng (${specialTotal}) vượt quá số người chơi (${totalPlayers}).`,
      villagerCount: 0,
    };
  }
  if (wolves >= totalPlayers - wolves) {
    return {
      valid: false,
      reason: 'Số Ma Sói phải ít hơn số người phe khác để cân bằng.',
      villagerCount: totalPlayers - specialTotal,
    };
  }
  return {
    valid: true,
    villagerCount: totalPlayers - specialTotal,
  };
}
