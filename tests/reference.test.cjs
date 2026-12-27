// F-16 shared reference fixture. tests/reference.json holds a synthetic five-week demo ledger plus
// the figures the dashboard derives from it. The file is byte-identical in the public shell
// repository and here, so one fixture pins both implementations:
//   * self-check — recomputes the fixture's arithmetic from its own rows with the small reducer
//     below, so a hand-edited fixture fails in both repositories (the public one has no engine/);
//   * engine parity — when engine/ is present (this repository) it must reproduce every figure
//     from the fixture's ledger. The browser half of the same comparison runs in the public
//     tests/test.cjs, which evaluates sample()/stats() in the page.
const assert = require('assert')
const fs = require('fs')
const path = require('path')
const {pathToFileURL} = require('url')

const ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'reference.json'), 'utf8'))
const CATS = ['Review', 'Groceries', 'Travel', 'Home', 'Dining', 'Other']
const NAMES = ['Week to date', 'Month to date', 'Rolling 30 days', 'Year to date', 'Lifetime']
const addDays = (d, n) => new Date(Date.parse(d) + 86400000 * n).toISOString().slice(0, 10)
const monthStart = t => t.slice(0, 8) + '01'
const rowsOf = ledger => ledger.flatMap(s => s.rows)
const stat = (ledger, from, to) => rowsOf(ledger).reduce((acc, r) => {
  if (r.d < from || r.d > to || r.cat === 'Transfer') return acc
  if (r.amount > 0) acc.income += r.amount
  else {
    acc.spend -= r.amount
    acc.groups[r.cat] = (acc.groups[r.cat] || 0) - r.amount
  }
  return acc
}, {income: 0, spend: 0, groups: {}})
const measured = (ledger, from, to) => {
  const s = stat(ledger, from, to)
  return {income: s.income, spend: s.spend, net: s.income - s.spend, groups: s.groups}
}

// --- Self-check: the fixture is internally consistent and synthetic -----------------------------
assert.equal(ref.format, 1)
assert.equal(ref.synthetic, true, 'The fixture must be synthetic')
assert.equal(ref.ledger.length, 10, 'Five synthetic weeks across two accounts')
const seen = new Set()
ref.ledger.forEach((s, n) => {
  assert.equal(s.key, (s.i ? 'Hill/Saver/' : 'River/Daily/') + s.from, 'Statement key · ' + s.from)
  assert.equal(s.to, addDays(s.from, 6), 'Seven-day statement · ' + s.key)
  assert.equal(s.i, n % 2, 'River then Hill each week · ' + s.key)
  if (n >= 2) assert.equal(s.from, addDays(ref.ledger[n - 2].to, 1), 'Contiguous weeks · ' + s.key)
  assert(s.rows.length >= 1, 'Every statement carries rows · ' + s.key)
  assert.equal(s.close, s.open + s.rows.reduce((v, r) => v + r.amount, 0),
    'Closing equals opening plus movements · ' + s.key)
  for (const r of s.rows) {
    assert(r.cat === 'Transfer' || r.cat === 'Income' || CATS.includes(r.cat), 'Known category · ' + r.id)
    assert(r.cat !== 'Transfer' || r.m === 'MOVE', 'Only MOVE is a transfer · ' + r.id)
    assert(Number.isSafeInteger(r.amount) && r.amount !== 0, 'Integer pennies only · ' + r.id)
    assert(r.d >= s.from && r.d <= s.to, 'Row inside its statement week · ' + r.id)
    assert(!seen.has(r.id), 'Row ids unique across the ledger · ' + r.id)
    seen.add(r.id)
  }
})

const end = ref.ledger.at(-1).to
const closing = [0, 1].map(i => ref.ledger.filter(s => s.i === i).at(-1).close)
assert.equal(ref.totals.end, end)
assert.equal(ref.totals.statements, ref.ledger.length)
assert.equal(ref.totals.rows, rowsOf(ref.ledger).length)
assert.deepStrictEqual(ref.totals.opening, [ref.ledger[0].open, ref.ledger[1].open])
assert.deepStrictEqual(ref.totals.closing, closing)
assert.equal(ref.totals.cashPennies, closing[0] + closing[1], 'Total cash is the two closing balances')
assert.equal(ref.totals.owedPennies, ref.debts[end], 'Amount owed is the latest weekly snapshot')
assert.equal(ref.totals.netWorthPennies, ref.totals.cashPennies - ref.totals.owedPennies)
assert.deepStrictEqual(Object.keys(ref.debts),
  ['2026-05-24', ...new Set(ref.ledger.map(s => s.to))], 'One debt snapshot per week plus the opening')

// --- Reporting periods, weekly comparison and drivers, recomputed from the fixture rows --------
assert.deepStrictEqual(ref.periods.map(p => p.name), NAMES)
assert.deepStrictEqual(ref.periods.map(p => p.index), [0, 1, 2, 3, 4])
assert.deepStrictEqual(ref.periods.map(p => p.start),
  [addDays(end, -6), monthStart(end), addDays(end, -29), end.slice(0, 4) + '-01-01', ref.ledger[0].from])
ref.periods.forEach(p => {
  assert.equal(p.end, end)
  assert.deepStrictEqual(measured(ref.ledger, p.start, p.end),
    {income: p.income, spend: p.spend, net: p.net, groups: p.groups}, 'Period figures · ' + p.name)
})

const weekStart = addDays(end, -6), prevFrom = addDays(end, -13), prevTo = addDays(end, -7)
const week = measured(ref.ledger, weekStart, end), prev = measured(ref.ledger, prevFrom, prevTo)
assert.deepStrictEqual(ref.week, {from: weekStart, to: end, ...week})
assert.deepStrictEqual(ref.previousWeek, {from: prevFrom, to: prevTo, ...prev})
assert.equal(ref.deltaPennies, week.net - prev.net, 'Weekly wealth change is this week less last week')
assert.deepStrictEqual(ref.drivers, [['Income', week.income - prev.income],
  ...CATS.map(c => [c, (prev.groups[c] || 0) - (week.groups[c] || 0)])]
  .filter(x => x[1]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), 'Spending drivers, largest move first')
assert.equal(ref.mtdSpendPennies, stat(ref.ledger, monthStart(end), end).spend)
assert(Number.isSafeInteger(ref.budgetPennies) && ref.budgetPennies > 0, 'Monthly limit in integer pennies')
console.log('PASS · reference fixture self-check')

// --- Engine parity: engine/ must reproduce the fixture -------------------------------------------
;(async () => {
  const engineFile = path.join(__dirname, '..', 'engine', 'index.mjs')
  if (!fs.existsSync(engineFile)) {
    console.log('PASS · reference engine parity skipped (engine/ lives in the private repository; tests/test.cjs compares the browser against this fixture)')
    return
  }
  const E = await import(pathToFileURL(engineFile).href)
  const plain = v => JSON.parse(JSON.stringify(v))
  const state = E.demoState()
  assert.deepStrictEqual(plain(state.ledger.map(s => ({key: s.key, i: s.i, from: s.from, to: s.to,
    open: s.open, close: s.close, rows: s.rows}))), ref.ledger, 'Demo ledger equals the fixture ledger')
  assert.deepStrictEqual(plain(state.debts), ref.debts, 'Debt snapshots equal the fixture')
  assert.equal(state.budget, ref.budgetPennies)
  const eEnd = E.ledgerEnd(state.ledger)
  assert.equal(eEnd, ref.totals.end)
  assert.equal(E.totalBalance(state.ledger), ref.totals.cashPennies)
  assert.equal(state.debts[eEnd], ref.totals.owedPennies)
  assert.equal(E.totalBalance(state.ledger) - state.debts[eEnd], ref.totals.netWorthPennies)
  E.PERIODS.forEach((name, index) => {
    const s = E.summary(state.ledger, index), p = ref.periods[index]
    assert.equal(name, p.name)
    assert.equal(s.start, p.start, 'Period start · ' + name)
    assert.deepStrictEqual(plain({income: s.s.income, spend: s.s.spend, net: s.s.net, groups: s.s.groups}),
      {income: p.income, spend: p.spend, net: p.net, groups: p.groups}, 'Period figures · ' + name)
  })
  const w = E.summary(state.ledger, 0)
  assert.deepStrictEqual(plain({from: w.week, to: w.t, income: w.w.income, spend: w.w.spend,
    net: w.w.net, groups: w.w.groups}), ref.week, 'Current week')
  assert.deepStrictEqual(plain({from: E.previousWeek(w.t)[0], to: E.previousWeek(w.t)[1],
    income: w.prev.income, spend: w.prev.spend, net: w.prev.net, groups: w.prev.groups}), ref.previousWeek)
  assert.equal(w.delta, ref.deltaPennies)
  assert.deepStrictEqual(plain(w.drivers), ref.drivers)
  assert.equal(w.mt.spend, ref.mtdSpendPennies)
  assert.deepStrictEqual(plain(E.spendByCategory(state.ledger, w.first, w.t)), ref.periods[4].groups,
    'Lifetime spend by category')
  console.log('PASS · reference engine parity (engine/ reproduces tests/reference.json)')
})().catch(error => { console.error('FAIL ·', error); process.exitCode = 1 })
