import { createElement as h } from 'react';
import { importJsx, unescapeReact } from '../../shared/ui/jsx-harness.mjs';

import { readFileSync } from 'node:fs';

const { RulesEditor, renderToStaticMarkup } = await importJsx(new URL('./noti-rules.jsx', import.meta.url));
const { AppCardTypeEditor } = await importJsx(new URL('./noti-classify.jsx', import.meta.url));
const { BlockEditor } = await importJsx(new URL('./noti-block.jsx', import.meta.url));
const assert = (ok, what) => { if (!ok) throw new Error(what); };
const html = (El, props) => unescapeReact(renderToStaticMarkup(h(El, props)));

const noop = async () => 'ok';

const rulesHtml = html(RulesEditor, {
  initial: [
    { match: '\\stt\\s', type: 'thanh toán thẻ' },
    { match: '', type: 'Trả tiền nợ' },
  ],
  hints: [],
  error: '',
  onChange: () => {},
  onApply: noop,
  applyHint: '',
});
assert(rulesHtml.includes('thanh toán thẻ'), 'danh sách bày TRANSACTION TYPE của rule');
assert(rulesHtml.includes('\\stt\\s'), 'danh sách bày REGEX của rule');
assert(rulesHtml.includes('Thêm luật'), 'có nút thêm luật');
assert(!rulesHtml.includes('<input'), 'DANH SÁCH không có ô nhập nào (form chỉ hiện khi bấm một rule)');

assert(!rulesHtml.includes('Đóng'), 'chưa chọn rule thì không có form sửa (nút Đóng)');
assert(!rulesHtml.includes('Sửa rule 1'), 'chưa chọn rule thì không có tiêu đề form');

assert(rulesHtml.includes('>1<') && rulesHtml.includes('>2<'), 'danh sách đánh số thứ tự rule');

assert(rulesHtml.includes('mọi nội dung'), 'rule không regex được giải nghĩa');

const apps = [{ key: 'techcombank', label: 'Techcombank' }, { key: 'bidv', label: 'BIDV' }];
const cardHtml = html(AppCardTypeEditor, {
  initial: [
    { app_key: 'techcombank', match: '', account_match: '1994', card_type: 'debit' },
    { app_key: 'bidv', match: 'GD THE', account_match: '', card_type: 'credit' },
  ],
  apps,
  cardTypes: [{ value: 'credit', label: 'credit' }, { value: 'debit', label: 'debit' }],
  error: '',
  onChange: () => {},
  onApply: noop,
  applyHint: '',
});
assert(cardHtml.includes('Techcombank') && cardHtml.includes('BIDV'), 'danh sách bày NHÃN app');
assert(cardHtml.includes('TK: 1994'), 'danh sách bày regex TÀI KHOẢN');
assert(cardHtml.includes('nội dung: GD THE'), 'danh sách bày regex NỘI DUNG');
assert(cardHtml.includes('debit') && cardHtml.includes('credit'), 'danh sách bày LOẠI THẺ');
assert(!cardHtml.includes('<input'), 'DANH SÁCH không có ô nhập nào');
assert(!cardHtml.includes('<select'), 'DANH SÁCH không có ô chọn nào (form chỉ hiện khi bấm một rule)');
assert(!cardHtml.includes('Đóng'), 'chưa chọn rule thì không có form sửa (nút Đóng)');

const allApp = html(AppCardTypeEditor, {
  initial: [{ app_key: 'mb', match: '', account_match: '', card_type: 'debit' }],
  apps, cardTypes: [{ value: 'credit', label: 'credit' }, { value: 'debit', label: 'debit' }],
  error: '', onChange: () => {}, onApply: noop, applyHint: '',
});
assert(allApp.includes('mọi thông báo'), 'rule cả-app được giải nghĩa');

const withErr = html(RulesEditor, {
  initial: [], hints: [], error: 'regex hỏng', onChange: () => {}, onApply: noop, applyHint: '',
});
assert(withErr.includes('regex hỏng'), 'lỗi file luật hiện trên danh sách');
assert(withErr.includes('Chưa có luật nào'), 'danh sách rỗng nói thẳng');
const srcOf = (name) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8');
for (const name of ['noti-rules.jsx', 'noti-classify.jsx']) {
  const src = srcOf(name);
  assert(/editing !== null \? \(\s*\n\s*<section/.test(src),
    `${name}: form sửa là <section> hiện khi editing !== null`);
  assert(!/editing === null \? \(\s*\n\s*<>/.test(src),
    `${name}: danh sách KHÔNG bị thay bằng form (không còn nhánh ternary hai màn hình)`);
  assert(src.includes('setEditing(null)') && src.includes('Đóng'),
    `${name}: form có nút Đóng quay về danh sách`);
}

const blockHtml = html(BlockEditor, {
  initial: [{ app_key: 'techcombank', match: 'Kèo hời' }, { app_key: '', match: 'TỶ GIÁ' }],
  apps, error: '', onChange: () => {},
});
assert(blockHtml.includes('Kèo hời') && blockHtml.includes('TỶ GIÁ'), 'chặn QC: danh sách bày regex');
assert(blockHtml.includes('Mọi app'), 'chặn QC: rule mọi-app đọc được');
assert(!blockHtml.includes('<input') && !blockHtml.includes('<select'), 'chặn QC: danh sách không có ô nhập');
assert(!blockHtml.includes('Đóng'), 'chặn QC: chưa chọn rule thì không có form');
for (const [name] of [['noti-block.jsx']]) {
  const src = srcOf(name);
  assert(/editing !== null \? \(\s*\n\s*<section/.test(src), `${name}: form ở đáy khi chọn rule`);
  assert(src.includes('Đóng') && src.includes('setEditing(null)'), `${name}: nút Đóng quay về danh sách`);
}

for (const [name, applyPath] of [['noti-rules.jsx', "'/apply'"], ['noti-classify.jsx', "'/notify/card-type/apply'"]]) {
  const src = srcOf(name);
  assert(src.includes(applyPath), `${name}: nút Lưu gọi ${applyPath}`);
  assert(!src.includes('ApplyButton'), `${name}: không còn nút Áp dụng riêng`);
}

console.log('noti-editors selftest OK');
