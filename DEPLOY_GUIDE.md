# Hướng dẫn đưa 1 Repo (2 Game) lên 1 Link Cố Định

Mục tiêu: **1 repo GitHub duy nhất**, **1 lần bấm Render Blueprint**, **1 link Vercel HTTPS cố định**. Khi mở link sẽ vào sảnh chính chọn chơi **Ai Là Gián Điệp** hoặc **Ma Sói Tự Động**.

---

## Bước 1: Tạo 1 repo trống trên GitHub và đẩy code lên
Vào https://github.com/new → tạo repo tên **`cafe-games`** (Public hoặc Private đều được).

Chạy 2 lệnh sau trong PowerShell:
```powershell
git -C "D:\dự ÁN CÁ NHÂN\cafe-games" remote add origin https://github.com/<TEN-GITHUB-CUA-BAN>/cafe-games.git
git -C "D:\dự ÁN CÁ NHÂN\cafe-games" push -u origin main
```

---

## Bước 2: Deploy cả 3 service backend/Ma Sói trên Render (1 lần bấm)
1. Đăng nhập https://render.com bằng GitHub.
2. Bấm **New → Blueprint** → chọn đúng repo **`cafe-games`**.
3. Render sẽ tự đọc file `render.yaml` ở thư mục gốc và tạo cùng lúc **3 service** (Singapore, Free):
   - `cafe-spy-api`
   - `ma-soi-api`
   - `ma-soi-web`
4. Bấm **Apply** → chờ build xong (~2–3 phút).
5. Copy URL của `ma-soi-api` (VD: `https://ma-soi-api.onrender.com`), vào **Environment** của `ma-soi-web` điền đúng 3 biến:
   - `INTERNAL_API_ORIGIN` = `https://ma-soi-api.onrender.com`
   - `NEXT_PUBLIC_API_URL` = `https://ma-soi-api.onrender.com`
   - `NEXT_PUBLIC_WS_URL` = `https://ma-soi-api.onrender.com`
6. Bấm **Save Changes → Manual Deploy → Deploy latest commit** cho `ma-soi-web`.
7. Copy URL của `cafe-spy-api` và `ma-soi-web`.

---

## Bước 3: Deploy Trang Sảnh Chung lên Vercel (Link gửi cho bạn bè)
1. Đăng nhập https://vercel.com bằng GitHub → **Add New → Project** → chọn repo **`cafe-games`**.
2. Ở phần **Root Directory**, bấm **Edit** và chọn **`hub-gian-diep/apps/web`**.
3. Ở phần **Environment Variables**, thêm đúng 4 biến:
   - `INTERNAL_API_ORIGIN` = `https://cafe-spy-api.onrender.com`
   - `NEXT_PUBLIC_API_URL` = `https://cafe-spy-api.onrender.com`
   - `NEXT_PUBLIC_WS_URL` = `https://cafe-spy-api.onrender.com`
   - `INTERNAL_MA_SOI_ORIGIN` = `https://ma-soi-web.onrender.com`
4. Bấm **Deploy** → bạn nhận được **1 link HTTPS cố định** (VD: `https://cafe-games.vercel.app`)!

---

## Mẹo dùng lâu dài
- Link Vercel **không hết hạn**, mở ra là vào sảnh chọn game ngay.
- Lưu link ra **Màn hình chính** điện thoại để mở như app.
- **Micro online (WebRTC)** tự hoạt động ngay nhờ HTTPS trên Vercel & Render.
- **Gói Free Render:** nếu 15 phút không ai truy cập server sẽ tạm ngủ, mở lại chờ ~30–50 giây là tự thức dậy.
