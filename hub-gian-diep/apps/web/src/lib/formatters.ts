import type { PlayerRole, RoomPhase, WinningTeam } from '@cafe-spy/shared';

export function formatRoleLabel(role: PlayerRole): string {
  switch (role) {
    case 'CIVILIAN':
      return 'Dân thường';
    case 'SPY':
      return 'Gián điệp';
    case 'MR_WHITE':
      return 'Ông Trắng';
  }
}

export function formatPhaseLabel(phase: RoomPhase): string {
  switch (phase) {
    case 'LOBBY':
      return 'Đang gom bàn';
    case 'ROLE_REVEAL':
      return 'Chia bài & Đọc luật';
    case 'SPEAKING':
      return 'Mô tả theo vòng';
    case 'VOTING':
      return 'Bỏ phiếu tìm Gián điệp';
    case 'MR_WHITE_GUESS':
      return 'Ông Trắng lật kèo';
    case 'GAME_OVER':
      return 'Tổng kết ván';
  }
}

export function formatWinningTeamHeadline(team: WinningTeam): string {
  switch (team) {
    case 'CIVILIAN':
      return 'Phe Dân Thường Chiến Thắng!';
    case 'UNDERCOVER':
      return 'Phe Gián Điệp Ẩn Mình Thành Công!';
    case 'MR_WHITE':
      return 'Ông Trắng Đoán Trúng Từ Lật Kèo!';
  }
}
