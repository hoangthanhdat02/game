# Cafe Games Hub (1 Repo — 2 Trò Chơi — 1 Link Chung)

Vào 1 link duy nhất, ở sảnh chính chọn trò muốn chơi:
- **Ai Là Gián Điệp** (`/gian-diep`) — 3 đến 16 người, mỗi người 1 điện thoại, có micro thoại online tùy chọn.
- **Ma Sói Tự Động** (`/ma-soi`) — 4 đến 16 người, không cần quản trò, 15 vai trò & 3 phe, 12 file MP3 giọng đọc tiếng Việt + rung báo thức, micro thoại online phân quyền theo vai trò & ban ngày/ban đêm.

## Cấu trúc repo
```text
cafe-games/
├── hub-gian-diep/   # Trang sảnh chung (/) + Ai Là Gián Điệp (/gian-diep) + API
├── ma-soi/          # Ma Sói Tự Động (/ma-soi) + API
├── render.yaml      # Blueprint deploy cả 3 service lên Render trong 1 lần bấm
└── DEPLOY_GUIDE.md  # Hướng dẫn đưa lên web (GitHub → Render → Vercel)
```

Xem chi tiết triển khai trong [DEPLOY_GUIDE.md](./DEPLOY_GUIDE.md).
