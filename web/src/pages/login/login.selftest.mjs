import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { importJsx, stripIcons, unescapeReact } from '../../shared/ui/jsx-harness.mjs';

globalThis.window = { APP_CONFIG: {}, location: { search: '' } };

const { LoginForm, BrandPanel, renderToStaticMarkup } = await importJsx(
  new URL('./Login.jsx', import.meta.url)
);

const page = readFileSync(new URL('./Login.jsx', import.meta.url), 'utf8');
const draw = (props = {}) =>
  unescapeReact(renderToStaticMarkup(h(LoginForm, { onSubmit: () => {}, ...props })));

const empty = stripIcons(draw());
const failing = stripIcons(draw({ message: 'Sai username hoặc password', messageType: 'error' }));
const waiting = draw({ message: 'Đang đăng nhập…', busy: true });

const tagOf = (html, field) => {
  const tag = html.match(new RegExp(`<input[^>]*id="${field}"[^>]*>`));
  assert.ok(tag, `không thấy <input id="${field}">`);
  return tag[0];
};

assert.match(empty, /<form id="login-form">/, 'form giữ id #login-form — đường gửi cũ vẫn trỏ vào đây');
assert.match(
  empty,
  /<button id="submit-button" type="submit"/,
  'nút gửi giữ id #submit-button và type=submit'
);
assert.match(
  empty,
  /<p id="message" role="status" aria-live="polite" hidden/,
  '#message rỗng: vẫn có mặt, vẫn aria-live — đổi trạng thái là trình đọc màn hình đọc lại'
);

for (const field of ['username', 'password']) {
  assert.match(
    empty,
    new RegExp(`<label for="${field}"`),
    `ô ${field} phải có <label for> thật — không dùng placeholder thay nhãn`
  );
  assert.match(
    tagOf(empty, field),
    new RegExp(`name="${field}"`),
    `ô ${field} phải mang name="${field}" để FormData đọc được`
  );
}

assert.match(tagOf(empty, 'username'), /\srequired/, 'ô tên đăng nhập bắt buộc');
assert.match(
  tagOf(empty, 'username'),
  /autocomplete="username"/,
  'autocomplete="username" — trình quản lý mật khẩu phải điền được'
);
assert.match(
  tagOf(empty, 'password'),
  /autocomplete="current-password"/,
  'autocomplete="current-password" — WCAG 2.2 yêu cầu cho phép trình quản lý mật khẩu'
);
assert.match(tagOf(empty, 'password'), /\srequired/, 'ô mật khẩu bắt buộc');
assert.match(tagOf(empty, 'password'), /type="password"/, 'mặc định mật khẩu bị che');
assert.doesNotMatch(page, /onPaste|onpaste/, 'không chặn dán vào ô mật khẩu');

const reveal = renderToStaticMarkup(h(LoginForm, { onSubmit: () => {} })).match(
  /<button type="button"[^>]*aria-label="Hiện mật khẩu"[^>]*>/
);
assert.ok(reveal, 'nút hiện mật khẩu có nhãn riêng');
assert.match(
  reveal[0],
  /aria-pressed="false"/,
  'nút hiện mật khẩu khai aria-pressed — trạng thái bật/tắt đọc được'
);
assert.match(reveal[0], /title="Hiện mật khẩu"/, 'nút hiện mật khẩu có title cho chuột');
assert.match(page, /type=\{showPassword \? 'text' : 'password'\}/, 'nút đổi type của ô mật khẩu theo state');

assert.match(failing, /Sai username hoặc password/, 'thông báo lỗi của server hiện nguyên văn');
assert.match(failing, /border-skin-bad-ring/, 'lỗi mang họ màu bad — nhìn ra ngay, không chỉ đổi chữ');
assert.match(
  draw({ message: 'Sai username hoặc password', messageType: 'error' }),
  /data-icon="circle-exclamation"/,
  'lỗi có icon riêng, không dựa vào màu'
);
assert.match(
  draw({ message: 'Đăng nhập thành công: Q', messageType: 'success' }),
  /data-icon="circle-check"/,
  'thành công có icon riêng'
);

assert.match(waiting, /disabled/, 'đang gửi thì nút bị khoá');
assert.match(waiting, /Đang đăng nhập…/, 'đang gửi thì nút đổi chữ');
assert.match(
  waiting,
  /animate-spin/,
  'đang gửi thì có vòng quay; đang có sẵn chữ nên không cần cờ loading của base.css'
);

const aside = unescapeReact(renderToStaticMarkup(h(BrandPanel)));
assert.match(
  aside,
  /<aside class="[^"]*hidden[^"]*lg:flex/,
  'panel thương hiệu chỉ hiện từ lg — mobile lấy logo gọn phía trên form'
);
assert.match(
  aside,
  /<p class="m-0 text-\[30px\]/,
  'tiêu đề panel là <p>: mỗi trang chỉ một <h1> (tiêu đề form)'
);

assert.match(page, /document\.title = 'Đăng nhập — noti'/, 'tiêu đề tab theo tên page');
assert.match(page, /fetch\(`\$\{API\}\/login`/, 'vẫn gọi đúng API login');
assert.match(page, /nextPath\(\) \|\| LOGIN_PAGE/, 'xong thì về `next` nếu có, không thì trang chủ');

console.log('login selftest OK');
