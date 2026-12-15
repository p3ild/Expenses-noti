# noti

Project độc lập cho mục **Thông báo biến động số dư** — tách từ project `credit` để bàn giao.

- Backend: Node.js ESM, Express 5, express-session, đọc/ghi dữ liệu TSV tại `data/v2/noti_tcb.tsv`, cấu hình luật trong các file `noti-*.jsonc`.
- Frontend: React 19, Vite 7, Tailwind CSS 4, antd 5, zustand.
- Chức năng: dán thông báo ngân hàng → bóc tách theo parser từng app → lưu → phân loại, lọc, thống kê chi tiêu, sửa từng thông báo, quản lý luật phân loại / loại thẻ / chặn quảng cáo.

## Cấu trúc

```
noti/
  scripts/
    api/
      server.mjs              HTTP server (API + phục vụ bản build web/)
      app-config.mjs          cấu hình đường dẫn/port dùng chung cho server và Vite
      api.selftest.mjs        test tích hợp API: auth, notify CRUD, parse, refs
      routes/
        auth.mjs              health, login, logout, me, trang React
        common.mjs            session/auth helper và helper gửi trang
        notify.mjs            toàn bộ endpoint /api/notify
        gd.mjs                gdFields dùng cho ref-cache
    core-engine/              module dùng chung đã rút gọn (string-util, jsonc, v2-tsv, ...)
    notify/                   parser ngân hàng, store, classify, rules, block, settings, app-card-type
    test-be.mjs               runner test backend
    test-fe.mjs               runner test frontend
  web/
    src/pages/noti/           trang danh sách, chi tiết, biểu đồ, popup sửa luật/phân loại/chặn
    src/pages/login/          trang đăng nhập
    src/shared/               component/helper dùng chung đã copy theo dependency của noti
    src/store/noti.js         zustand store
    vite.config.js
  data/v2/noti_tcb.tsv        dữ liệu thông báo (TSV)
  noti-app-cardtype.jsonc     rule loại thẻ theo app
  noti-block.jsonc            rule chặn thông báo không phải biến động số dư
  noti-rules.jsonc            rule phân loại transaction_type
  noti-settings.jsonc         gốc URL công khai để dựng link thông báo
  ecosystem.config.cjs        cấu hình PM2
  .env.example                mẫu biến môi trường
  .env.development            cấu hình dev hiện tại
```

## Yêu cầu

- Node.js 20+ (đã test với Node 24).
- npm.

## Cài đặt

```bash
npm install
npm --prefix web install
```

## Cấu hình

Sửa `.env.development` (hoặc copy từ `.env.example`):

| Biến | Ý nghĩa |
| --- | --- |
| `PORT` | port server API, mặc định `5004` |
| `NODE_ENV` | `development` / `production` |
| `APP_BASE_PATH` | tiền tố đường dẫn khi mount dưới subpath, ví dụ `noti`; để trống = chạy ở gốc `/` |
| `APP_PUBLIC_URL` | gốc URL công khai dùng khi cấu hình `public_base_url` để trống |
| `LOGIN_USERNAME`, `LOGIN_PASSWORD` | tài khoản đăng nhập |
| `AUTH_DISABLED` | `true` = bỏ qua đăng nhập ở `/api` (chỉ có tác dụng khi `NODE_ENV` khác `production`) |
| `SESSION_SECRET` | secret ký cookie session `noti.sid`; bắt buộc đổi khi chạy production |
| `V2_TSV_DIR` | thư mục dữ liệu TSV, mặc định `data/v2` |
| `DATA_SOURCE` | hiện dùng `tsv` |

`.env.development` đang bật `AUTH_DISABLED=true` để chạy Vite dev thuận tiện. Muốn thử luồng đăng nhập, đặt `AUTH_DISABLED=false` và chạy bản build qua server (`npm run build && npm start`).

Các file `noti-*.jsonc` được popup trên giao diện ghi lại và phải giữ phần header `// ...` đầu file (selftest kiểm tra điều này). Nên backup hoặc quản lý bằng git khi sửa tay.

## Chạy

### Dev

Chạy server API ở terminal 1:

```bash
npm start
```

Chạy Vite dev server ở terminal 2:

```bash
npm run dev
```

Vite chạy tại `http://localhost:5778`, proxy `${APP_BASE_PATH}/api` sang server API ở cổng `PORT` (mặc định `5004`). Trong dev, `AUTH_DISABLED=true` giúp gọi API trực tiếp từ Vite mà không cần đăng nhập.

### Build và chạy single server

```bash
npm run build
npm start
```

Server phục vụ luôn `web/dist` tại `/` (hoặc `${APP_BASE_PATH}/`), trang đăng nhập ở `/`, trang thông báo ở `/noti`, chi tiết ở `/noti/<id>`.

### PM2

```bash
npm run build
pm2 start ecosystem.config.cjs
```

Nhớ tạo `.env.development` (hoặc file env tương ứng) trên máy chạy thật với `SESSION_SECRET`, tài khoản đăng nhập và `AUTH_DISABLED=false`.

## Test

```bash
npm test
```

Hoặc chạy riêng:

```bash
npm run test:be
npm run test:fe
```

- `test:be` chạy:
  - `scripts/api/api.selftest.mjs`: test tích hợp HTTP với dữ liệu copy vào thư mục tạm — health, chặn auth, login/logout, danh sách, refs, parse, tạo/đọc/xoá thông báo.
  - Toàn bộ selftest module trong `scripts/notify/`: parser 10 ngân hàng (TCB, MB, BIDV, SOL, Sacombank, Sacombank Card, LPBank, VIB, Eximbank, UOB), danh mục app, loại thẻ theo app, rules, block, settings, secret, store, classify, ref-cache.
- `test:fe` chạy toàn bộ `web/src/**/*.selftest.mjs` (8 bộ): login, noti-detail, noti-editor, noti-editors, noti-filter, noti-heatmap, noti-spending, noti-totals. Test JSX dùng `web/src/shared/ui/jsx-harness.mjs` bundle bằng esbuild trong `web/node_modules`.

## API chính

Tất cả dưới `${APP_BASE_PATH}/api`:

- `GET /health`, `POST /login`, `POST /logout`, `GET /me`
- `GET /notify` — danh sách thông báo (kèm `count`, `notifications`)
- `POST /notify` (hoặc `PUT`) — tạo mới; có `id` thì cập nhật; hỗ trợ `?force=1`, `?dryRun=1`, `?help=1`
- `GET /notify/:id` — một thông báo kèm `type_options`
- `POST /notify/parse`, `GET /notify/:id/parse` — bóc tách thử / bóc lại
- `PATCH /notify` — sửa nhanh (ví dụ `card_type`)
- `DELETE /notify?id=<id>&confirm=1` — xoá một thông báo
- `GET/PUT /notify/rules`, `POST /notify/rules/apply` — luật phân loại
- `GET/PUT /notify/card-type`, `POST /notify/card-type/apply` — rule loại thẻ theo app
- `GET/PUT /notify/block` — rule chặn
- `GET/PUT /notify/settings` — cấu hình URL công khai
- `GET /notify/refs` — danh mục gợi ý (loại GD lấy từ `money_type` đã lưu và các trường phân loại lấy từ dữ liệu thông báo)

## Ghi chú khi bàn giao

- `scripts/api/routes/gd.mjs` được rút gọn chỉ còn `gdFields` để `ref-cache` và `ref-cache.selftest` chạy độc lập, không còn phụ thuộc Google Sheets hay các module GD khác của `credit`.
- `/notify/refs` trong bản độc lập dựng gợi ý từ chính dữ liệu `noti_tcb.tsv` (không đọc sổ GD bên `credit`).
- `scripts/core-engine/query.mjs` và `scripts/core-engine/fillback.mjs` chỉ còn phần `fmt_vnd` và `generate_id` mà mục noti cần.
- `data/v2/noti_tcb.tsv` đã được thay bằng dữ liệu mẫu (mock), không chứa giao dịch hay số dư thật; `.env.development` đang bị ignore bởi `.gitignore`, khi khởi tạo repo mới cần commit `.env.example` và tạo `.env.development` trên từng môi trường.
