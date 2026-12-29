# Bàn Cà Phê Gián Điệp (Ai Là Gián Điệp — Multi-Phone Web Game)

Trò chơi **Ai Là Gián Điệp (Undercover)** thiết kế riêng cho nhóm bạn đi cà phê, nơi **mỗi người cầm điện thoại riêng**, ngồi xung quanh một chiếc bàn gỗ trực quan hiển thị đúng số ghế mà chủ phòng thiết lập (linh hoạt từ **3 đến 16 người chơi**).

## Điểm nổi bật

- **Mỗi người 1 điện thoại riêng biệt:** Quét mã QR hoặc nhập mã bàn 4 ký tự để ngồi vào ghế. Máy chủ NestJS chỉ gửi từ khóa bí mật tới đúng token của từng điện thoại (chống nhìn trộm qua mạng/API).
- **Bàn cà phê trực quan theo số ghế chủ phòng chọn:** Chủ phòng tăng/giảm số người chơi (`3–16 ghế`), sơ đồ ghế gỗ và ly nước quanh bàn cà phê tự động co giãn theo thời gian thực.
- **126 cặp từ khóa tiếng Việt độ tương đồng cao (6 chủ đề):** Các cặp từ sát nghĩa nhau (*Bạc xỉu / Cà phê sữa đá*, *Trà đào cam sả / Trà vải hoa hồng*, *Đà Lạt / Sa Pa*...) kết hợp chế độ **Bảo vệ lượt mở màn** giúp tránh việc người nói đầu tiên là Gián điệp bị lộ từ ngay vòng 1.
- **Luật chơi hiển thị ngay khi chia bài:** Ngay khi phát lá bài trên màn hình từng người, cẩm nang luật chơi ngắn gọn theo đúng cơ cấu vai trò của bàn hiện ngay bên dưới để người mới hiểu ngay trong 15 giây.
- **Đầy đủ các pha gay cấn:** Đổi ghế & chọn món nước ở sảnh chờ, úp/mở bài chống nhìn ké, ghi chú câu mô tả theo chiều kim đồng hồ, bỏ phiếu kín xử lý hòa phiếu (tie-break), và pha **Ông Trắng đoán từ lật kèo**.

## Kiến trúc Monorepo

- `packages/shared` (`@cafe-spy/shared`): Kiểu dữ liệu TypeScript nghiêm ngặt, Discriminated Unions cho trạng thái bàn chơi, hằng số vai trò và Zod schemas dùng chung.
- `apps/api` (`@cafe-spy/api`): NestJS 11 REST API + Socket.IO Gateway đồng bộ thời gian thực, kiểm tra đầu vào bằng Zod Pipe, chuẩn hóa lỗi `{ error: { code, message, details, requestId } }`, `/health` & `/ready`.
- `apps/web` (`@cafe-spy/web`): Next.js 15 App Router + React 19 + Tailwind CSS với phong cách quán cà phê Việt ấm áp, không lạm dụng hiệu ứng AI màu mè.

## Chạy nhanh trên máy & chơi cùng bạn bè qua Wi-Fi / 4G Hotspot

1. Cài đặt dependencies:
   ```bash
   pnpm install
   ```

2. Chạy đồng thời Backend (`:4567`) và Frontend (`:3500`):
   ```bash
   pnpm dev
   ```

3. Mở trên máy tính hoặc điện thoại:
   - Trên máy chủ: `http://localhost:3500`
   - Trên điện thoại bạn bè dùng chung Wi-Fi / điểm phát sóng cá nhân: truy cập `http://<IP-LAN-của-máy>:3500` (hoặc bấm **Hiện mã QR** ngay trong bàn chơi để cả nhóm quét camera vào thẳng phòng!).

## Kiểm thử & Build Production

```bash
pnpm run typecheck   # Kiểm tra kiểu TypeScript toàn bộ workspace
pnpm test            # Unit tests (kho 126 cặp từ + bộ máy luật chơi)
pnpm run test:e2e    # Supertest + Socket.IO E2E giả lập nhiều điện thoại chơi trọn vẹn 1 ván
pnpm run build       # Build production cho shared, NestJS API và Next.js Web
```

## Chạy bằng Docker Compose

```bash
docker compose up --build -d
```
