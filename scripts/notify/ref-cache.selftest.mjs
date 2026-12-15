import { mergeRefs, mergeMoneyTypes, clearRefCache } from './ref-cache.mjs';

let failures = 0;
function ok(cond, msg) {
  if (cond) { console.log(`ok   ${msg}`); return; }
  failures += 1;
  console.log(`FAIL ${msg}`);
}

const table = {
  table_name: 'GD_TEST',
  col_map: { id: 0, transaction_type: 1, subject: 2 },
  display_names: { transaction_type: 'Loại GD', subject: 'Đối tượng tiêu' },
  required_map: {},
  type_map: { transaction_type: 'free-text', subject: 'free-text' },
  data_rows: [
    ['', 'Ẩm thực', 'Tú'],
    ['', 'Shopee', 'Mai'],
    ['', 'Ẩm thực', ''],
  ],
};

const moneyOf = (fields) => fields.find((f) => f.code === 'money_type');

clearRefCache();
const fields = mergeRefs(['GD_TEST'], () => table, ['Cafe', 'Ẩm thực']);
const byCode = Object.fromEntries(fields.map((f) => [f.code, f]));

ok(!byCode.transaction_type, 'refs noti không còn khoá transaction_type');
ok(byCode.money_type && byCode.money_type.values.slice(0, 2).join('|') === 'Ẩm thực|Shopee'
  && byCode.money_type.values.includes('Cafe')
  && new Set(byCode.money_type.values).size === byCode.money_type.values.length,
'danh mục chi tiêu = GD + money_type đã gán trong noti');
ok(byCode.money_type && byCode.money_type.label === 'Loại GD', 'nhãn giữ tên cột nguồn bên GD');
ok(byCode.subject && JSON.stringify(byCode.subject.values) === JSON.stringify(['Tú', 'Mai']),
  'các ref khác giữ nguyên mã và giá trị');

const again = mergeRefs(['GD_TEST'], () => table, ['Du lịch']);
ok(moneyOf(again) && moneyOf(again).values.includes('Du lịch'),
  'cache GD đã có vẫn nhận money_type mới gán trong noti');

const folded = mergeMoneyTypes(['Ẩm thực'], ['cafe', 'Cafe', 'Shopee']);
ok(JSON.stringify(folded) === JSON.stringify(['Ẩm thực', 'cafe', 'Shopee']),
  `gộp hoa/thường khi thêm money_type (got ${JSON.stringify(folded)})`);

const noType = {
  ...table,
  col_map: { id: 0, subject: 2 },
  data_rows: [['', 'Tú']],
};

clearRefCache();
const fallback = mergeRefs(['GD_TEST2'], () => noType, ['Cafe']);
ok(moneyOf(fallback) && JSON.stringify(moneyOf(fallback).values) === JSON.stringify(['Cafe']) && moneyOf(fallback).label === 'Loại GD',
  'sổ GD không có cột Loại vẫn gợi ý money_type từ noti');

console.log(failures ? `\n${failures} FAIL` : '\nall ok');
process.exit(failures ? 1 : 0);
