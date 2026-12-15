import { createElement as h } from 'react';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { importJsx, unescapeReact } from '../../shared/ui/jsx-harness.mjs';

globalThis.window = { APP_CONFIG: {} };

const mod = await importJsx(new URL('./noti-editor.jsx', import.meta.url));
const { NotiEditForm, notiDetailSpec, renderToStaticMarkup } = mod;
const { SummaryTables } = await importJsx(new URL('./Noti.jsx', import.meta.url));
const src = (name) => fs.readFileSync(new URL(name, import.meta.url), 'utf8');
const html = (El, props) => unescapeReact(renderToStaticMarkup(h(El, props)));

const ROW = {
  id: 'abc123',
  app: 'Techcombank',
  received_at: '02/12/2026 13:27:34',
  signed_amount: '-65.000',
  amount: '65.000',
  transaction_type: 'thanh toán thẻ',
  money_type: 'siêu thị',
  card_type: 'debit',
  card_type_stored: 'debit',
  device_detail: 'iPhone',
  subject: 'Tú',
  card_holder: 'Thẻ của Duy',
  card_product: 'MB_VISA',
  note: 'ăn trưa',
  noti: 'TK: 5506061994\nSố tiền GD: -65.000 VND',
  url: 'https://dev.tkyt.vn/cc/noti/abc123',
  type_options: ['thanh toán thẻ', 'Trả tiền nợ'],
};
const REFS = {
  money_type: ['Du lịch', 'siêu thị', 'Shopee'],
  subject: ['Tú', 'Lan'],
  card_holder: ['Thẻ của Duy'],
  card_product: ['MB_VISA'],
  note: ['ăn trưa'],
};

const form = html(NotiEditForm, {
  initial: {
    app: ROW.app,
    device_detail: ROW.device_detail,
    card_type: ROW.card_type_stored,
    transaction_type: ROW.transaction_type,
    money_type: ROW.money_type,
    noti: ROW.noti,
    subject: ROW.subject,
    card_holder: ROW.card_holder,
    card_product: ROW.card_product,
    note: ROW.note,
  },
  refs: REFS,
  types: ROW.type_options,
});
assert(form.includes('Ứng dụng gửi'), 'form sửa có ô Ứng dụng gửi');
assert(form.includes('Thiết bị'), 'form sửa có ô Thiết bị');
assert(form.includes('Loại (nhãn phân loại thông báo)'), 'form sửa có ô Loại');
assert(form.includes('Tiêu gì?'), 'form sửa có ô Tiêu gì? riêng (money_type), không dùng chung ô Loại');
assert(
  form.includes('data-field="money_type"') && form.includes('data-value="Du lịch"'),
  'chip của ô Tiêu gì? ghi data-field money_type (không phải transaction_type)'
);
assert(form.includes('siêu thị'), 'chip của ô Tiêu gì? lấy từ danh mục GD');
assert(form.includes('Loại thẻ'), 'form sửa có ô Loại thẻ');
assert(form.includes('Áp cho <b>cả app Techcombank</b>'), 'form sửa có lựa chọn áp rule cho cả app');
assert(form.includes('Trả tiền nợ'), 'ô Loại gợi ý các loại đã có');
assert(
  !form.includes('<select id="ne-type"') &&
    form.includes('data-field="transaction_type"') &&
    form.includes('data-value="thanh toán thẻ"'),
  'ô Loại dùng chip (data-field transaction_type), không còn select'
);
assert(
  form.includes('Đối tượng tiêu') &&
    form.includes('Chủ thẻ') &&
    form.includes('Sản phẩm thẻ') &&
    form.includes('Ghi chú'),
  'form có đủ 4 ô gán ref'
);

for (const label of [
  'Ứng dụng gửi',
  'Thiết bị',
  'Loại (nhãn phân loại thông báo)',
  'Loại thẻ (credit/debit)',
  'Tiêu gì?',
  'Đối tượng tiêu',
  'Chủ thẻ',
  'Sản phẩm thẻ',
  'Ghi chú',
  'Nội dung noti (sửa thì server đọc lại số tiền / số dư / tài khoản)',
]) {
  assert(
    form.includes(label) || src('./noti-editor.jsx').includes(label),
    `popup có nhãn "${label}" khớp trang chi tiết`
  );
}
assert(
  form.includes('Nội dung noti (sửa thì server đọc lại số tiền / số dư / tài khoản)'),
  'form có ô nội dung noti — sửa body là server bóc lại trường dẫn xuất'
);
assert(form.includes('MB_VISA'), 'chip ref của ô Sản phẩm thẻ có mặt');
const order = [
  'ne-type',
  'ne-money-type',
  'ne-card',
  'ne-app',
  'ne-device',
  'ne-subject',
  'ne-card_holder',
  'ne-card_product',
  'ne-note',
  'ne-noti',
];
for (let i = 1; i < order.length; i += 1) {
  assert(
    form.indexOf(`id="${order[i - 1]}"`) < form.indexOf(`id="${order[i]}"`),
    `form xếp ô ${order[i - 1]} trước ô ${order[i]}`
  );
}
assert(!form.includes('Loại thẻ (gán)'), 'không còn nhãn Loại thẻ (gán) trùng tên');
assert(
  form.includes('credit (tín dụng)') && form.includes('debit (ghi nợ)'),
  'select loại thẻ ghi rõ credit/debit'
);

const masked = html(NotiEditForm, {
  initial: {
    app: ROW.app,
    device_detail: '',
    card_type: 'debit',
    transaction_type: '',
    money_type: '',
    noti: ROW.noti,
    subject: '',
    card_holder: '',
    card_product: '',
    note: '',
  },
  cardTypeNote: 'Đang ghi debit nhưng rule theo app đè thành credit. Tick ô dưới để lựa chọn này thắng rule.',
});
assert(
  masked.includes('rule theo app đè thành credit'),
  'form bày cảnh báo khi rule theo app đè lựa chọn đã lưu'
);

const spec = notiDetailSpec(ROW);
assert.equal(spec.wide, true, 'hộp chi tiết + sửa là hộp rộng (đủ chỗ cho lưới ô)');
assert.equal(spec.eyebrow, 'Thông báo', 'nhãn nhỏ của hộp');
assert.match(JSON.stringify(spec.hero), /65\.000/, 'dải đầu bày số tiền');
assert.match(JSON.stringify(spec.hero), /−65\.000/, 'dải đầu bày số tiền âm có dấu −');
assert.match(JSON.stringify(spec.hero), /02\/12\/2026 13:27:34/, 'dải đầu bày thời điểm nhận');

const bodyHtml = unescapeReact(renderToStaticMarkup(h('div', null, spec.body)));
assert(bodyHtml.includes('Ứng dụng gửi'), 'form sửa nằm NGAY trong thân hộp, không phải mở bằng nút Sửa');
assert(bodyHtml.includes('Số dư'), 'thẻ thông báo vẫn nằm trên đầu hộp');
assert(bodyHtml.indexOf('Số dư') < bodyHtml.indexOf('Ứng dụng gửi'), 'thẻ ở trên, form sửa ở đáy hộp');

const labels = spec.actions.flat().map((a) => a.label);
assert(labels.includes('Đang tải đầy đủ…'), 'dòng nạp LUÔN có mặt ngay khi mở hộp (không cần bấm Sửa)');
assert(labels.includes('Lưu') && labels.includes('Mở trang riêng'), 'chân hộp có Lưu và link trang riêng');
assert(!labels.includes('Sửa'), 'không còn nút Sửa riêng — form sửa đã hiện sẵn');
for (const l of ['Gợi ý parse', 'Tải lại ref', 'Xoá']) {
  assert(labels.includes(l), `hộp có nút "${l}" như trang chi tiết`);
}
assert(!labels.includes('Bỏ gợi ý'), 'chưa có gợi ý thì không có nút Bỏ gợi ý');

const SRC = src('./noti-editor.jsx');
assert.match(
  SRC,
  /callApi\(`\/notify\/\$\{encodeURIComponent\(id\)\}\/parse`\)/,
  'hộp có Gợi ý parse — GET /notify/<id>/parse'
);
assert.match(
  SRC,
  /callApi\('\/notify\/refs\?refresh=1'\)/,
  'hộp có Tải lại ref — GET /notify/refs?refresh=1'
);
assert.match(SRC, /method: 'DELETE'/, 'hộp xoá được — DELETE /notify?id=<id>&confirm=1');
assert.match(
  SRC,
  /querySelector\('\.pop-foot \[data-value="delete"\]'\)[\s\S]*?removeAttribute\('data-keep-open'\)/,
  'nút Xoá bấm lần hai mới xoá thật (arm tại chỗ, không đóng hộp)'
);
assert.match(SRC, /TABLE_ROWS/, 'hộp bày bảng diff của Gợi ý parse');
assert.match(SRC, /aria-live="polite"/, 'hộp có dòng thông báo sống (đang bóc / đã tải lại / lỗi)');
assert.match(
  SRC,
  /if \(!json\.supported\)|json\.supported/,
  'hộp xử lý app chưa có parser giống trang chi tiết'
);

assert.match(
  SRC,
  /onMount: \(dialog, hub\) => \{[\s\S]*?load\(hub\);/,
  'mở hộp là tự nạp đầy đủ ngay (không đợi bấm nút nạp)'
);
assert.match(SRC, /value: 'load'/, 'dòng nạp luôn khai trong actions');
assert.match(
  SRC,
  /callApi\(`\/notify\/\$\{encodeURIComponent\(id\)\}`\)/,
  'hộp đọc ĐÚNG một thông báo theo id (kèm type_options)'
);
assert.match(SRC, /callApi\('\/notify\/refs'\)/, 'hộp nạp ref cho 4 ô chọn');
assert.match(SRC, /Array\.isArray\(fresh\?\.type_options\)/, 'ô Loại dùng type_options của response by-id');
assert.doesNotMatch(SRC, /callApi\('\/notify'\)/, 'không kéo cả danh sách rồi tự tìm dòng');
assert.match(SRC, /method: 'POST',[\s\S]*?id,/, 'Lưu gửi POST /notify kèm id (cập nhật đúng dòng)');
for (const k of [
  'noti',
  'app',
  'device_detail',
  'card_type',
  'transaction_type',
  'money_type',
  'subject',
  'card_holder',
  'card_product',
  'note',
]) {
  assert.match(SRC, new RegExp(`\\b${k}: form\\.${k}`), `payload Lưu có trường ${k}`);
}
assert.match(SRC, /apply_to_app: true/, 'payload Lưu chuyển apply_to_app khi tick ô áp rule');
assert.match(
  SRC,
  /if \(out\?\.skipped\) return \{ ok: false, message: out\.reason/,
  'server từ chối lưu thì hộp báo lỗi, không báo thành công'
);
assert.match(SRC, /if \(onDone\) await onDone\(\);/, 'lưu xong nạp lại danh sách qua onDone');

const notiSrc = src('./Noti.jsx');
const notiFlat = notiSrc.replace(/\s+/g, ' ');
assert.match(
  notiFlat,
  /import \{ notiTotals, notiByDay, notiByCard, notiMonths, notiWeekSeries, compareNet, hasPeriodData, notiDayKey, UNDATED,? \} from '\.\/noti-totals\.js';/,
  'Noti.jsx dùng helper tính tổng'
);
assert.match(
  notiSrc,
  /import \{ NO_TYPE, notiFiltered \} from '\.\/noti-filter\.js';/,
  'lọc tách ra module riêng'
);
assert.match(
  notiSrc,
  /const list = notiFiltered\(notifications, filterValues\)/,
  'danh sách đã lọc tính MỘT lần ở trang, dùng chung cho tổng kết và bảng'
);
assert.equal(
  (notiSrc.match(/multi: true/g) || []).length,
  5,
  'năm ô lọc chip (Thiết bị / Loại GD / Ứng dụng / parse / Loại thẻ) đều chọn được nhiều giá trị'
);
assert.match(
  notiSrc,
  /const facetRows = \(key\) => \{[\s\S]*?delete rest\[key\];/,
  'gợi ý từng ô lọc tính lại trên các dòng khớp MỌI ô lọc khác đang chọn'
);
assert.match(
  notiFlat,
  /const cardStates = statesOf\( facetSet\('card'/,
  'chip loại thẻ chỉ gợi ý giá trị còn trong tập đã lọc'
);
assert.match(
  notiSrc,
  /facetSet\('type', \(r\) => \[r\.transaction_type, r\.money_type\]\)/,
  'ô Loại GD gộp cả transaction_type lẫn money_type'
);
assert.match(
  notiSrc,
  /facetSet\('device', \(r\) => \[r\.device_detail\]\)/,
  'ô Thiết bị lấy từ device_detail'
);
assert.match(notiSrc, /id: 'device',\s+label: 'Thiết bị'/, 'bộ lọc thiết bị có mặt');
assert.match(
  notiSrc,
  /id: 'device',[\s\S]*?id: 'type',[\s\S]*?id: 'app',/,
  'Thiết bị và Loại GD đứng trước Ứng dụng trong khu lọc'
);
assert.match(
  notiSrc,
  /<Section id="summary" icon="chart-simple" title="Tổng kết"/,
  'Tổng kết là SECTION riêng, tách khỏi bảng'
);
assert.match(
  notiSrc,
  /<NotiSummary\s+rows=\{list\}\s+selectedDate=\{selectedDate\}\s+onSelectDate=\{setSelectedDate\}\s+\/>/,
  'section Tổng kết nhận đúng danh sách đã lọc và ngày đang chọn'
);
assert.match(notiSrc, /const totals = notiTotals\(rows\)/, 'tổng vào/ra tính trên danh sách ĐÃ LỌC');
assert.doesNotMatch(notiSrc, /title="Tổng vào"/, 'đã bỏ card Tổng vào riêng');
assert.doesNotMatch(notiSrc, /title="Tổng ra"/, 'đã bỏ card Tổng ra riêng');
assert.match(notiSrc, /title="Tổng kết"/, 'mọi số gộp về MỘT card Tổng kết');
assert.match(notiSrc, /title="Tổng kết"\n\s+wide\n\s+split\n/, 'card Tổng kết tách hai phần theo chiều dọc');
assert.match(
  notiSrc,
  /className="flex flex-col gap-1 text-base"/,
  'Tổng kết xếp từng dòng, không dồn một hàng'
);
assert.match(
  notiSrc,
  /\{sumLine\('Tổng vào', money\(totals\.inSum\), AMT_POS\)\}/,
  'Tổng kết in tổng tiền vào'
);
assert.match(
  notiSrc,
  /\{sumLine\('Tổng ra', money\(totals\.outSum\), AMT_NEG\)\}/,
  'Tổng kết in tổng tiền ra'
);
assert.match(notiSrc, /\{sumLine\('Chênh lệch', signed\(totals\.net\)\)\}/, 'Tổng kết in chênh lệch');
assert.doesNotMatch(notiSrc, /notiRecentDays\(/, 'bảng tổng kết theo ngày đã bỏ khỏi section Tổng kết');
assert.match(
  notiSrc,
  /const weeks = notiWeekSeries\(rows\)\.filter\(hasPeriodData\)/,
  'bảng tuần chỉ giữ tuần có dữ liệu'
);
assert.match(
  notiSrc,
  /const months = notiMonths\(rows\)\.filter\(hasPeriodData\)/,
  'bảng tháng chỉ giữ tháng có dữ liệu'
);
assert.match(
  notiSrc,
  /hint="chỉ tính trên các dòng đang lọc · tuần bắt đầu thứ Hai · 52 tuần · 12 tháng · 5 dòng mỗi bảng"/,
  'card nói rõ khung tuần / tháng và luật 5 dòng, không còn nhắc bảng ngày'
);
assert.match(
  notiSrc,
  /const SUM_BOX = 'max-h-\[240px\] overflow-auto border border-skin-line rounded-skin';/,
  'mỗi bảng kì cuộn được trong khung cố định'
);
assert.match(
  notiSrc,
  /const \[open, setOpen\] = useState\(false\);\n\s*const shown = open \? rows : rows\.slice\(0, 5\);/,
  'mỗi bảng mặc định chỉ bày 5 kì đầu'
);
assert.match(
  notiSrc,
  /\{open \? '− thu gọn' : `\+\$\{rest\} \$\{title\.toLowerCase\(\)\} nữa ▾`\}/,
  'mỗi bảng có nút hiện thêm / thu gọn riêng'
);
assert.match(notiSrc, /aria-expanded=\{open \? 'true' : 'false'\}/, 'nút hiện thêm nói trạng thái mở cho AT');
assert.match(
  notiSrc,
  /<tfoot>[\s\S]*?colSpan=\{6\}[\s\S]*?className=\{SUM_MORE\}[\s\S]*?<\/tfoot>/,
  'nút hiện thêm nằm ở chân mỗi bảng, không phải một chip lạc bên ngoài'
);
assert.match(
  notiSrc,
  /const td = row\.current \? SUM_NOW : SUM_TD;/,
  'kì hiện tại dùng ô dính trên đầu khung cuộn'
);
assert.match(
  notiSrc,
  /const SUM_NOW = `\$\{SUM_TD\} sticky top-6 z-\[1\] bg-skin-accent-bg`;/,
  'kì hiện tại đứng đầu và đứng yên khi cuộn'
);
assert.match(notiSrc, /`\$\{w\.from\} – \$\{w\.to\}`/, 'dòng tuần in khoảng ngày bắt đầu – kết thúc');
assert.match(notiSrc, /title="Tháng"/, 'Tổng kết có bảng theo tháng');
assert.doesNotMatch(notiSrc, /title="Ngày"/, 'Tổng kết không còn bảng theo ngày');
assert.match(notiFlat, /text-right`\}> So kì trước <\/th>/, 'các bảng còn lại vẫn có cột so với kì trước');
assert.match(notiFlat, /text-right`\}> Chênh <\/th>/, 'bảng có cột Chênh (vào − ra) để đọc trước khi so');
assert.match(notiSrc, /\{said \? signed\(row\.net\) : '—'\}/, 'cột Chênh in số chênh có dấu');
assert.match(
  notiSrc,
  /<CmpCell cur=\{row\.net\} prev=\{row\.prev \? row\.prev\.net : null\} \/>/,
  'cột So kì trước lấy delta từ đúng cột Chênh'
);
assert.doesNotMatch(notiSrc, /withCmp/, 'không còn bảng nào bỏ cột so sánh');
assert.doesNotMatch(notiSrc, /md:grid-cols-2/, 'hai bảng xếp dọc, không đặt cùng một dòng');
assert.match(notiSrc, /title="Tuần"[\s\S]*?title="Tháng"/, 'thứ tự bảng: Tuần → Tháng');
assert.match(notiSrc, /function CmpCell\(\{ cur, prev \}\)/, 'cột so sánh in chênh lệch tiền');
assert.match(notiSrc, /\{signed\(cmp\.delta\)\}/, 'chênh lệch in kèm dấu +/-');
assert.match(
  notiSrc,
  /\{cmp\.pct === null \? '' : ` \(\$\{cmp\.pct > 0 \? '\+' : ''\}\$\{cmp\.pct\.toFixed\(0\)\}%\)`\}/,
  'phần trăm chênh lệch in trong ngoặc'
);
assert.doesNotMatch(
  notiSrc,
  /const week = notiWeeks\(list\)/,
  'bỏ phần so tuần-this/last cũ — đã có bảng 52 tuần'
);
assert.doesNotMatch(notiSrc, /Tổng theo ngày —/, 'bỏ bảng tổng-theo-ngày đứng riêng');
assert.match(
  notiFlat,
  /const \[date, time\] = String\(r\.received_at \?\? ''\) \.trim\(\) \.split\(\/\\s\+\/, 2\)/,
  'Thời điểm tách ngày và giờ để in hai dòng'
);
assert.match(notiSrc, /time \? \(\s*<>\s*<br \/>\s*\{time\}\s*<\/>\s*\) : null/, 'giờ xuống dòng dưới ngày');
assert.doesNotMatch(notiSrc, /label=\{c\.label\}/, 'ô không lặp lại nhãn — tiêu đề cột đã có');
assert.match(notiSrc, /flex flex-col gap-0\.5 text-\[12\.5px\]/, 'dòng tổng ngày bày hai dòng cho gọn');
assert.match(
  notiSrc,
  /const FREEZE_COLS = \['cf-freeze cf-freeze-1', 'cf-freeze cf-freeze-2 cf-freeze-end'\];/,
  'ghim hai cột đầu của bảng'
);
assert.match(notiSrc, /const NOTI_CELLS = NOTI_COLS\.map\(\(c\) => \[c\]\);/, 'mỗi cột thành một ô riêng');
assert.match(
  notiSrc,
  /cells=\{NOTI_CELLS\}/,
  'bảng khai ô tường minh để cột Loại có chip riêng (cell-transaction_type), không bị gộp mất'
);
assert(notiSrc.includes("{ code: 'id', label: 'ID' }"), 'cột ID có chip riêng (cell-id)');
assert(
  (notiSrc.match(/const NOTI_MORE = \[([\s\S]*?)\];/) || [])[1]?.includes("'id'"),
  'cột ID ẩn mặc định như các cột kỹ thuật'
);
assert(notiSrc.includes("chipFirst={['id']}"), 'chip ID đứng đầu hàng chip Hiện / ẩn ô');
assert(
  SRC.includes('refs.money_type') && !SRC.includes('refs.transaction_type'),
  'gợi ý "Tiêu gì?" đọc refs.money_type, không mượn transaction_type của GD'
);
assert.match(
  notiSrc,
  /<Icon name="arrows-rotate" \/> Nạp lại[\s\S]*?aria-pressed=\{balHidden \? 'false' : 'true'\}[\s\S]*?onClick=\{bulkDelete\}/,
  'chip Hiện số dư và Xoá đứng cùng dòng với Nạp lại'
);
assert.doesNotMatch(notiSrc, /extra=\{/, 'bảng không còn tự dựng hàng chip riêng cho hai nút hành động');
assert.match(
  notiSrc,
  /skin=\{`\$\{TABLE_ROWS\} \$\{TABLE_FREEZE\} table-auto min-w-full`\}/,
  'bảng mang luật ghim cột'
);
assert.match(notiSrc, /freeze=\{FREEZE_COLS\}/, 'bảng truyền danh sách cột ghim');
assert.match(notiSrc, /const byDay = notiByDay\(list\)/, 'tổng theo ngày tính trên `list` ĐÃ LỌC');
assert.match(
  notiSrc,
  /const list = selectedDate \? rows\.filter\(\(r\) => heatmapDayKey\(r\) === selectedDate\) : rows;/,
  'bảng chi tiết lọc đúng một ngày khi đã chọn ngày'
);
assert.match(
  notiSrc,
  /const isToday = Boolean\(d\.rows\?\.length\) && heatmapDayKey\(d\.rows\[0\]\) === today;/,
  'dòng nhóm ngày hôm nay được nhận diện để gắn icon'
);
assert.match(
  notiSrc,
  /title="Hôm nay"[\s\S]*?<Icon name="calendar-check" \/>/,
  'bảng chi tiết gắn icon hôm nay bằng màu riêng'
);
assert.match(
  notiFlat,
  /group=\{\{ of: notiDayKey, head: groupHead, extra: groupExtra, openRecent: 2, storageKey: 'noti-tcb:days',? \}\}/,
  'bảng chính mặc định chỉ mở 2 ngày gần nhất và nhớ trạng thái gập trong localStorage'
);
assert.match(
  notiSrc,
  /const prevDay = new Map\(byDay\.days\.map\(\(d, i\) => \[d\.key, byDay\.days\[i \+ 1\] \|\| null\]\)\)/,
  'mỗi ngày biết ngày kề trước nó để so kì trước'
);
assert.match(
  notiSrc,
  /const cmp = prev \? compareNet\(d\.net, prev\.net\) : null;/,
  'so kì trước tính trên chênh lệch của ngày và ngày kề trước'
);
assert.match(
  notiSrc,
  /title="So với ngày trước"[\s\S]*?\{signed\(cmp\.delta\)\}/,
  'phần so kì trước nằm ngay trong dòng tổng của bảng chi tiết'
);
assert.match(notiSrc, /const groupHead = \(key, open\) => \{/, 'mỗi ngày có dòng nhóm bấm được');
assert.match(notiSrc, /\{d\.day\}<\/span>/, 'dòng nhóm in ngày');
assert.match(notiSrc, /\{signed\(d\.inSum\)\}/, 'dòng nhóm in tiền vào có dấu +');
assert.match(notiSrc, /\{signed\(-d\.outSum\)\}/, 'dòng nhóm in tiền ra có dấu −');
assert.match(
  notiSrc,
  /title="Số giao dịch"[\s\S]*?<Icon name="receipt" \/>[\s\S]*?\{gd\}/,
  'số GD thay bằng icon + số, không còn chữ "GD"'
);
assert.match(
  notiSrc,
  /title="Tiền vào"[\s\S]*?<Icon name="arrow-down" \/>[\s\S]*?\{signed\(d\.inSum\)\}/,
  'tiền vào dùng icon mũi tên xuống + số có dấu +'
);
assert.match(
  notiSrc,
  /title="Tiền ra"[\s\S]*?<Icon name="arrow-up" \/>[\s\S]*?\{signed\(-d\.outSum\)\}/,
  'tiền ra dùng icon mũi tên lên + số có dấu −'
);
assert.match(
  notiSrc,
  /title="Chênh lệch"[\s\S]*?<Icon name="scale-balanced" \/>[\s\S]*?\{d\.net === 0 \? '0₫' : signed\(d\.net\)\}/,
  'chênh lệch dùng icon cân + số, bằng 0 in 0₫ thay vì +0₫'
);
assert.match(
  notiSrc,
  /title="So với ngày trước"[\s\S]*?<Icon name=\{cmp\.delta > 0 \? 'arrow-trend-up' : 'arrow-trend-down'\} \/>/,
  'xu hướng dùng icon thay cho chữ "so hôm trước"'
);
assert.doesNotMatch(notiSrc, /\{signed\(d\.inSum\)\} vào/, 'bỏ chữ "vào" khỏi dòng tổng');
assert.doesNotMatch(notiSrc, /\{signed\(-d\.outSum\)\} ra/, 'bỏ chữ "ra" khỏi dòng tổng');
assert.doesNotMatch(notiSrc, /\{gd\} GD/, 'bỏ chữ "GD" khỏi dòng tổng');
assert.doesNotMatch(notiSrc, /so hôm trước/, 'bỏ chữ "so hôm trước" khỏi dòng tổng');
assert.match(
  notiSrc,
  /<span className="sr-only">Số giao dịch:<\/span>/,
  'icon số GD vẫn có nhãn cho trình đọc màn hình'
);
assert.match(
  notiSrc,
  /<span className="sr-only">Tiền vào:<\/span>/,
  'icon tiền vào vẫn có nhãn cho trình đọc màn hình'
);
assert.match(
  notiSrc,
  /<span className="sr-only">Tiền ra:<\/span>/,
  'icon tiền ra vẫn có nhãn cho trình đọc màn hình'
);
assert.match(
  notiSrc,
  /<span className="sr-only">Chênh lệch:<\/span>/,
  'icon chênh lệch vẫn có nhãn cho trình đọc màn hình'
);
assert.match(
  notiSrc,
  /<span className="sr-only">So với ngày trước:<\/span>/,
  'icon xu hướng vẫn có nhãn cho trình đọc màn hình'
);
assert.match(
  notiSrc,
  /<span className="ml-auto flex items-baseline gap-2 tabular-nums">/,
  'ngày + số GD đứng bên trái, xu hướng và mũi tên thu/mở dồn sang phải'
);
assert.match(
  notiFlat,
  /w-4 shrink-0 text-skin-muted" aria-hidden="true"> \{open \? '▾' : '▸'\} <\/span>/,
  'mũi tên thu/mở vẫn nằm cuối dòng đầu'
);
assert.ok(
  notiSrc.indexOf('ml-auto flex items-baseline gap-2') < notiSrc.indexOf('w-4 shrink-0 text-skin-muted'),
  'mũi tên thu/mở đứng sau phần xu hướng ở cuối dòng'
);
assert.doesNotMatch(notiSrc, /\{money\(d\.inSum\)\} vào/, 'dòng tổng không còn in "0₫ vào" không dấu');
assert.doesNotMatch(
  notiSrc,
  /<span className="w-4 shrink-0 text-skin-muted" aria-hidden="true">\{open \? '▾' : '▸'\}<\/span>\n\s*<span className="font-semibold text-skin-ink">\{d\.day\}/,
  'mũi tên không còn đứng đầu dòng nhóm'
);
assert.match(
  notiFlat,
  /dayMap\.set\(UNDATED, \{ key: UNDATED, day: 'Không có ngày', rows: undatedRows/,
  'nhóm "không ngày" mang theo danh sách dòng để tách theo thẻ'
);
assert.match(notiSrc, /const groupExtra = \(key\) => \{/, 'dòng nhóm có phần riêng cho nút thống kê');
assert.match(notiSrc, /const cards = notiByCard\(d\.rows \|\| \[\]\);/, 'nút thống kê gom các thẻ của ngày');
assert.doesNotMatch(notiSrc, /\{money\(c\.inSum\)\} vào/, 'không còn dòng từng thẻ nằm trong tiêu đề nhóm');
assert.match(
  notiFlat,
  /onClick=\{\(event\) => \{ event\.stopPropagation\(\); openCardDay\(d, cards\); \}\}/,
  'bấm nút thống kê mở popup và chặn nổi bọt để không gập/mở nhóm'
);
assert.match(
  notiSrc,
  /<Icon name="chart-simple" \/>\s*<\/button>/,
  'nút thống kê chỉ còn icon, chữ nằm trong title/aria-label'
);
assert.doesNotMatch(notiSrc, /chart-simple" \/> Thống kê/, 'bỏ chữ "Thống kê" khỏi nút');
assert.match(notiSrc, /function openCardDay\(day, cards\) \{/, 'mở popup thống kê cho cả ngày');
assert.match(
  notiSrc,
  /hero: <span className="text-\[15px\] font-semibold">\{day\.day\}<\/span>/,
  'popup lấy ngày làm tiêu đề'
);
assert.match(notiSrc, /eyebrow: 'Thống kê trong ngày'/, 'popup nói rõ phạm vi trong ngày');
assert.match(notiSrc, /function CardDayPopup\(\{ cards \}\) \{/, 'popup có khối chọn nhanh thẻ');
assert.match(
  notiSrc,
  /className=\{pickCls\(\{ on: c\.key === card\.key \}\)\}/,
  'mỗi thẻ là một chip chọn được'
);
assert.match(notiSrc, /onClick=\{\(\) => setKey\(c\.key\)\}/, 'bấm chip đổi thẻ đang xem');
assert.match(notiSrc, /\{cards\.map\(\(c\) => \(/, 'liệt kê HẾT chip thẻ, không cắt bớt');
assert.match(notiSrc, /\{pair\('Tổng vào', money\(card\.inSum\), AMT_POS\)\}/, 'popup in tổng vào của thẻ');
assert.match(notiSrc, /\{pair\('Tổng ra', money\(card\.outSum\), AMT_NEG\)\}/, 'popup in tổng ra của thẻ');
assert.match(notiSrc, /\{pair\('Số GD', String\(gd\)\)\}/, 'popup in số GD của thẻ trong ngày');
assert.match(notiSrc, /Giao dịch trong ngày/, 'popup liệt kê từng giao dịch trong ngày');
assert.match(
  notiSrc,
  /<NotiSummary[\s\S]*?rows=\{list\}[\s\S]*?<NotiTable[\s\S]*?rows=\{list\}[\s\S]*?selectedDate=\{selectedDate\}/,
  'tổng kết và bảng dùng chung danh sách đã lọc và ngày đang chọn'
);
assert.match(
  notiSrc,
  /import \{ notiDetailSpec \} from '\.\/noti-editor\.jsx';/,
  'Noti.jsx dùng hộp chi tiết + sửa chung'
);
assert.match(
  notiSrc,
  /function detailSpec\(r, onSaved\) \{\n\s{2}return notiDetailSpec\(r, \{ onDone: onSaved \}\);/,
  'bấm dòng là mở hộp đã có sẵn form sửa — không qua nút Sửa'
);
assert.match(notiSrc, /<NotiTable[\s\S]*?onSaved=\{loadList\}/, 'sửa xong nạp lại bảng thông báo');
assert.match(
  notiSrc,
  /c\.code === 'signed_amount'\s*\n?\s*\? signedMoney\(r\.signed_amount\)/,
  'bảng in số tiền qua signedMoney — số dương có dấu +'
);

const P = (i) => ({
  key: `k${i}`,
  start: i,
  from: `0${i}/01/2026`,
  to: `0${i}/01/2026`,
  label: `0${i}/2026`,
  day: `0${i}/01/2026`,
  inSum: 100_000,
  outSum: 40_000,
  inCount: 1,
  outCount: 1,
  missing: 0,
  net: 60_000,
  current: i === 0,
  prev: null,
});
const periods = Array.from({ length: 8 }, (_, i) => P(i));
const summaryHtml = unescapeReact(
  renderToStaticMarkup(
    h(SummaryTables, {
      weeks: periods,
      months: periods,
    })
  )
);
assert.match(summaryHtml, /\+\d+ tuần nữa ▾/, 'bảng tuần nhiều hơn 5 kì có nút hiện thêm ở chân bảng');
assert.match(summaryHtml, /\+\d+ tháng nữa ▾/, 'bảng tháng nhiều hơn 5 kì có nút hiện thêm riêng');
assert.doesNotMatch(summaryHtml, /ngày nữa/, 'không còn bảng ngày trong Tổng kết');
assert.ok(summaryHtml.includes('04/01/2026'), 'kì thứ 5 vẫn nằm trong 5 dòng mặc định');
assert.ok(!summaryHtml.includes('05/01/2026'), 'kì thứ 6 bị giấu cho tới khi bấm hiện thêm');
assert.equal((summaryHtml.match(/<tfoot>/g) || []).length, 2, 'hai bảng có dư kì đều có chân bảng');
assert.equal(
  (summaryHtml.match(/\+\d+ (tuần|tháng) nữa ▾/g) || []).length,
  2,
  'mỗi bảng tự giữ nút hiện thêm của mình (mở bảng này không mở bảng kia)'
);

const SECRET_ROW = {
  ...ROW,
  noti: '',
  notificationBody: '',
  description: '',
  content: '',
  reference: '',
  unparsed: '',
  secret: true,
  secret_note: 'thông báo chứa mã bảo mật (OTP) — hệ thống không lưu, không hiển thị',
};
const secretSpec = notiDetailSpec(SECRET_ROW);
const secretBody = unescapeReact(renderToStaticMarkup(h('div', null, secretSpec.body)));
assert(
  secretBody.includes(SECRET_ROW.secret_note),
  'dòng bí mật: hộp bày đúng lời nhắn từ server (không lưu, không hiển thị)'
);
assert(
  !secretBody.includes('<textarea') && !secretBody.includes('<input'),
  'dòng bí mật: hộp KHÔNG có ô nhập nào (không có chỗ bày lại nội dung OTP)'
);
assert(
  !secretBody.includes('Nội dung noti ('),
  'dòng bí mật: hộp không bày ô "Nội dung noti" rỗng như một form sửa bình thường'
);
const secretLabels = secretSpec.actions.flat().map((a) => a.label);
assert(!secretLabels.includes('Lưu'), 'dòng bí mật: hộp không có nút Lưu');
assert(
  !secretLabels.includes('Gợi ý parse') && !secretLabels.includes('Tải lại ref'),
  'dòng bí mật: hộp không có Gợi ý parse / Tải lại ref'
);
assert(
  !secretLabels.includes('Đang tải đầy đủ…') && !secretLabels.includes('Nạp lại'),
  'dòng bí mật: hộp không có dòng nạp lại (không có gì để nạp lại cho người xem)'
);
assert(
  secretLabels.includes('Xoá') && secretLabels.includes('Mở trang riêng'),
  'dòng bí mật: hộp vẫn xoá được và mở được trang riêng'
);
assert.match(
  SRC,
  /if \(fresh\?\.secret\) return \{ ok: false, message: fresh\.secret_note \|\| SECRET_FALLBACK \}/,
  'hộp chặn Lưu nếu dòng là dòng bí mật (không chỉ ẩn nút)'
);

const SPEC_SRC = src('./noti-detail-page.jsx');
assert.match(
  SPEC_SRC,
  /\{row\.secret \? <SecretNote note=\{row\.secret_note\} \/> : null\}/,
  'thẻ thông báo: dòng bí mật bày lời nhắn ngay chỗ nội dung giao dịch'
);
assert.match(
  SPEC_SRC,
  /\{row\.secret \? \(\s*\n\s*<Section id="secret"/,
  'trang chi tiết: dòng bí mật thay mục Sửa bằng mục "Không hiển thị, không sửa"'
);
assert.match(SPEC_SRC, /title="Sửa" open/, 'trang chi tiết vẫn giữ mục Sửa cho dòng thường');

assert.match(
  notiSrc,
  /<SecretBadge note=\{r\.secret_note\} \/>/,
  'bảng danh sách: cột Nội dung của dòng bí mật bày huy hiệu thay cho nội dung'
);
assert.match(
  notiSrc,
  /if \(r\.secret && \(c\.code === 'description' \|\| c\.code === 'noti' \|\| c\.code === 'content'\)\)/,
  'bảng danh sách: cột noti/content của dòng bí mật để trống, không in nội dung'
);

console.log('noti-editor selftest OK');
