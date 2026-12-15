import { addMonths, format, setDate } from 'date-fns';
import { formatVNDate } from './string-util.mjs';

export function today() {

  return format(new Date(), 'dd/MM/yyyy');
}

export function nowStamp(d = new Date()) {

  return format(d, 'dd/MM/yyyy HH:mm:ss');
}

export function getStatementPeriod(transactionDate, statementDay, dueDay) {

  const [day, month, year] = String(transactionDate).split('/').map(Number);
  const tx = new Date(year, month - 1, day);

  const statementDate = addMonths(setDate(tx, statementDay), day > statementDay ? 1 : 0);

  const dueDate = addMonths(setDate(statementDate, dueDay), dueDay <= statementDay ? 1 : 0);

  return {
    statement_date: format(statementDate, 'dd/MM/yyyy'),
    statement_due_date: format(dueDate, 'dd/MM/yyyy'),
  };
}

export { formatVNDate } from './string-util.mjs';

export function selftest() {
  if (formatVNDate(new Date(2026, 9, 7)) !== '07/10/2026') throw new Error('formatVNDate');
  if (today() !== format(new Date(), 'dd/MM/yyyy')) throw new Error('today');
  if (nowStamp(new Date(2026, 11, 2, 14, 5, 9)) !== '02/12/2026 14:05:09') throw new Error(`nowStamp (got ${nowStamp(new Date(2026, 11, 2, 14, 5, 9))})`);
  const p = getStatementPeriod('01/09/2026', 21, 4);
  if (p.statement_date !== '21/09/2026' || p.statement_due_date !== '04/10/2026') throw new Error('getStatementPeriod');
  console.log('date-util selftest OK');
}
