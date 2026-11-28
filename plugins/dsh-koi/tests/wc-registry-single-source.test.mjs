/**
 * WeldControl 收敛批 T2 · 彩种注册表单一源断言（类级消灭）+ C1 负断言防线（docs/34 §7 批次表）。
 *
 * 注册表断言：遍历 docs/34 §3 群 A 映射清单登记的全部按彩种键集枚举点，断言其键集 === 彩种
 * 注册表键集（draws.js GAMES 为源）——将来加第五彩种只改注册表，漏同步被 CI 逼供（约定②）。
 * **显式豁免机制**：豁免清单常量（文件+理由）；学习面三处白名单登记豁免「待裁决项③ 11-30」；
 * 无豁免且缺键（或豁免处源码消失）即测试红。
 * C1 负断言：所有彩种 × 所有清单的行为断言——usage 估算全有限 / insight 全彩种 dataPack 无
 * NaN / health 全覆盖 / 数据不足降级路径全彩种可达。
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { GAMES, GAME_ORDER } from '../lib/draws.js'
import { EMPTY_PACK_CHARS } from '../lib/usage.js'
import { ZONE_SIZE, SECOND_ZONE, SUM_SCALE, AC_SCALE, CONSEC_SCALE, fingerprint, similar } from '../lib/insight.js'
import { DEFAULT_TIER_BY_GAME } from '../lib/mind/agenda.js'
import { ISSUE_RE } from '../lib/validate-draws.js'
import { CAST_TIERS, castTierOf } from '../lib/mind/agenda.js'
import { defaultTierFor, v1EquivTier, tierById } from '../lib/tiers.js'
import { costEstimate } from '../lib/usage.js'
import { dataPack } from '../lib/stats.js'
import { scanHealth } from '../lib/review/health.js'
import { buildConfigDefaults } from '../lib/config.js'

const REG_KEYS = Object.keys(GAMES).sort()   // 注册表键集（单一源）

/** 显式豁免清单（文件 + 理由）——docs/34 P-2-1/群 A 判定：登记不是解锁，解锁须裁决项③ 11-30 */
const EXEMPT = [
  { file: 'lib/backtest.js', point: 'register 因子白名单', reason: '学习面硬拒收维持——3d 白名单豁免待裁决项③ 11-30（docs/34 P-2-1）' },
  { file: 'lib/factorize.js', point: 'validateFactorSpec DSL 白名单', reason: '学习面拒收维持——3d 白名单豁免待裁决项③ 11-30（docs/34 P-2-1）' },
  { file: 'lib/ingest.js', point: 'validateCardsPayload 卡片白名单', reason: '学习面拒收维持——3d 白名单豁免待裁决项③ 11-30（docs/34 P-2-1）' },
  { file: 'lib/factors.js', point: 'buildBuiltinFactors 内置六件 ×3', reason: 'docs/34 群 A 判定「有意」（3d 无内置因子，与 register 拒 3d 叠加）' },
  { file: 'lib/review/proposal.js', point: 'PROPOSAL_GAMES', reason: 'factorize DSL 同域（docs/34 群 A：唯一有文档的一处，同受裁决项③ 约束）' },
]

// ── 夹具：全彩种历史生成器（≥30 期激活 insightBlock；期号格式按 ISSUE_RE 口径）──────────
const dateOf = (i) => new Date(Date.parse('2026-10-24') - i * 86_400_000).toLocaleDateString('sv-SE')
const HISTORY_OF = {
  ssq: (n) => Array.from({ length: n }, (_, i) => ({
    issue: String(2026121 - i), date: dateOf(i),
    red: [2, 7, 13, 19, 26, 33].map((b) => ((b + i - 1) % 33) + 1),
    blue: ((i * 3) % 16) + 1,
  })),
  dlt: (n) => Array.from({ length: n }, (_, i) => ({
    issue: String(26120 - i), date: dateOf(i),
    front: [3, 8, 14, 21, 29].map((b) => ((b + i - 1) % 35) + 1),
    back: [((i + 1) % 12) + 1, ((i + 5) % 12) + 1],
  })),
  p3: (n) => Array.from({ length: n }, (_, i) => ({ issue: String(26301 - i), date: dateOf(i), digits: [(i + 3) % 10, (i * 7 + 1) % 10, (i + 7) % 10] })),
  '3d': (n) => Array.from({ length: n }, (_, i) => ({ issue: String(2026321 - i), date: dateOf(i), digits: [(i + 3) % 10, (i * 7 + 1) % 10, (i + 7) % 10] })),
}

// ── 注册表断言 ─────────────────────────────────────────────────────────────────

test('T2 注册表自洽：GAME_ORDER 与 GAMES 双面键集一致（注册表内部零漂移）', () => {
  assert.deepEqual([...GAME_ORDER].sort(), REG_KEYS, 'GAME_ORDER 键集 === GAMES 键集')
  assert.deepEqual(GAME_ORDER, ['ssq', 'dlt', 'p3', '3d'], '四彩种顺序不重排（docs/31 §5 第二批：3d 追加不重排）')
  for (const k of GAME_ORDER) {
    assert.equal(GAMES[k].key, k, `GAMES.${k}.key 自指`)
    assert.ok(GAMES[k].name && GAMES[k].drawDays.length && GAMES[k].drawAt && GAMES[k].unitStake > 0, `GAMES.${k} 元数据形状完整`)
  }
})

test('T2 注册表断言·成本与局势面：EMPTY_PACK_CHARS + insight 五表键集 === 注册表键集（docs/34 群 A 全登记）', () => {
  const tables = {
    'usage.EMPTY_PACK_CHARS': EMPTY_PACK_CHARS,
    'insight.ZONE_SIZE': ZONE_SIZE,
    'insight.SECOND_ZONE': SECOND_ZONE,
    'insight.SUM_SCALE': SUM_SCALE,
    'insight.AC_SCALE': AC_SCALE,
    'insight.CONSEC_SCALE': CONSEC_SCALE,
  }
  for (const [name, t] of Object.entries(tables)) {
    assert.deepEqual(Object.keys(t).sort(), REG_KEYS, `${name} 键集必须 === 注册表键集（加第五彩种漏改此处即测试红）`)
  }
  assert.equal(EMPTY_PACK_CHARS['3d'], 800, '3d 空库估计与 p3 同款（同构数字型）')
  assert.equal(SUM_SCALE['3d'], 27, '3d 和值标尺与 p3 同款手算值')
})

test('T2 注册表断言·编排与校验面：DEFAULT_TIER_BY_GAME/ISSUE_RE 键集 === 注册表键集；档位映射值域合法', () => {
  assert.deepEqual(Object.keys(DEFAULT_TIER_BY_GAME).sort(), REG_KEYS, 'agenda.DEFAULT_TIER_BY_GAME 键集')
  assert.deepEqual(Object.keys(ISSUE_RE).sort(), REG_KEYS, 'validate-draws.ISSUE_RE 键集')
  for (const k of GAME_ORDER) {
    assert.ok(CAST_TIERS.includes(DEFAULT_TIER_BY_GAME[k]), `${k} 默认档 ∈ CAST_TIERS`)
    assert.ok(ISSUE_RE[k] instanceof RegExp, `${k} 期号正则在位`)
  }
})

test('T2 豁免机制生效：豁免清单（文件+理由）在册；源码硬编码数组所在文件集 === 豁免清单文件集（双向逼供）', () => {
  // ① 清单形状：每条豁免必须有文件、点位与理由；学习面三处在册
  assert.ok(EXEMPT.length >= 5, '豁免清单非空')
  for (const e of EXEMPT) assert.ok(e.file && e.point && e.reason, `豁免条目形状完整：${e.file}`)
  for (const f of ['lib/backtest.js', 'lib/factorize.js', 'lib/ingest.js']) {
    assert.ok(EXEMPT.some((e) => e.file === f && /裁决项③/.test(e.reason)), `学习面 ${f} 登记豁免（待裁决项③ 11-30）`)
  }
  // ② 双向逼供：源码扫描出的硬编码 ['ssq','dlt','p3'] 文件集必须逐条有豁免；豁免条目必须真有源码落点
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
  const hitFiles = new Set()
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.name.endsWith('.js') || e.name.endsWith('.mjs')) {
        const lines = fs.readFileSync(p, 'utf8').split('\n')
        if (lines.some((l) => /\['ssq',\s*'dlt',\s*'p3'\]/.test(l))) hitFiles.add(path.relative(root, p).replace(/\\/g, '/'))
      }
    }
  }
  walk(path.join(root, 'lib'))
  walk(path.join(root, 'tools'))
  const exemptFiles = new Set(EXEMPT.map((e) => e.file))
  assert.deepEqual([...hitFiles].sort(), [...exemptFiles].sort(), '硬编码三彩种数组文件集 === 豁免清单文件集（新处无豁免=红；豁免悬空=红）')
})

// ── C1 负断言（全彩种 × 全清单行为面）──────────────────────────────────────────

test('T2 C1 usage：逐彩种 mode=auto 空库估算全有限（perCall 推导与 EMPTY_PACK_CHARS 逐位一致）', () => {
  for (const g of GAME_ORDER) {
    const defaults = buildConfigDefaults()
    const modes = Object.fromEntries(GAME_ORDER.map((k) => [k, { ...defaults.modes[k], mode: k === g ? 'auto' : 'off' }]))
    const est = costEstimate({ ...defaults, modes })
    assert.ok(Number.isFinite(est.weekly.predict) && Number.isFinite(est.weekly.total), `${g}: weekly 全有限`)
    const pc = est.perCall[g]
    assert.ok(pc && [pc.input, pc.output, pc.total].every(Number.isFinite), `${g}: perCall 全有限`)
    assert.equal(pc.input, Math.ceil(EMPTY_PACK_CHARS[g] / 4), `${g}: 空库估计单点推导一致`)
  }
})

test('T2 C1 insight：全彩种 dataPack 无 NaN + similar 距离全有限（≥30 期激活态全彩种覆盖）', () => {
  for (const g of GAME_ORDER) {
    const hist = HISTORY_OF[g](40)
    const latest = hist[0].issue
    const sim = similar(g, hist, latest, 12)
    assert.ok(sim.hits.length > 0, `${g}: similar 有命中`)
    for (const h of sim.hits) assert.ok(Number.isFinite(h.distance) && h.distance >= 0 && h.distance <= 1, `${g}: 距离有限 ∈[0,1]（${h.distance}）`)
    const fp = fingerprint(g, hist, latest)
    assert.ok(fp && Number.isFinite(fp.priorCount), `${g}: 指纹可构建`)
    for (const v of Object.values(fp.omissions)) assert.ok(Number.isFinite(v), `${g}: 遗漏值全有限`)
    const pack = dataPack(g, [...hist].reverse(), { tailCount: 10, issue: latest })
    assert.ok(!pack.includes('NaN'), `${g}: dataPack 提示词无 NaN`)
    assert.ok(pack.includes('相似局势'), `${g}: insightBlock 激活（≥30 期）`)
  }
})

test('T2 C1 health：全彩种覆盖——新鲜度 item 与 fallback-streak 告警逐彩种可达', () => {
  for (const g of GAME_ORDER) {
    const stale = { kind: 'daily', at: '2026-11-02T10:00:00.000Z', game: g, issue: HISTORY_OF[g](1)[0].issue, date: '2026-11-02', via: 'ai', settled: true, settleState: 'settled', prize: 0 }
    const r = scanHealth({ readPreds: () => ({ entries: [stale] }), today: '2026-11-22' })
    const item = r.items.find((i) => i.name === `新鲜度·${g}`)
    assert.ok(item, `${g}: 新鲜度 item 在位`)
    assert.equal(item.ok, false, `${g}: 陈旧判定可达`)
    assert.ok(r.alerts.some((a) => a.type === 'stale-draw' && a.game === g), `${g}: stale-draw 告警可达`)
    const fb = [1, 2, 3].map((i) => ({ kind: 'daily', at: `2026-11-1${i}T10:00:00.000Z`, game: g, issue: HISTORY_OF[g](3)[3 - i].issue, date: `2026-11-1${i}`, via: 'fallback', settled: true, settleState: 'settled', prize: 0 }))
    const r2 = scanHealth({ readPreds: () => ({ entries: fb }), today: '2026-11-22' })
    const a = r2.alerts.find((x) => x.type === 'fallback-streak')
    assert.ok(a && a.game === g, `${g}: 兜底连击告警可达`)
  }
})

test('T2 C1 降级路径全彩种可达：空库指纹 null/相似检索空命中/dataPack 数据不足整段省略/空库 fallback 文案', () => {
  for (const g of GAME_ORDER) {
    assert.equal(fingerprint(g, [], '20990101'), null, `${g}: 空库指纹 = null（不虚构）`)
    const sim = similar(g, [], '20990101', 12)
    assert.equal(sim.target, null, `${g}: 空库相似检索 target=null`)
    assert.deepEqual(sim.hits, [], `${g}: 空库相似检索 hits=[]`)
    const packShort = dataPack(g, HISTORY_OF[g](29).reverse(), { tailCount: 10, issue: HISTORY_OF[g](1)[0].issue })
    assert.ok(!packShort.includes('相似局势'), `${g}: <30 期 insight 段整段省略（不硬凑）`)
    const packEmpty = dataPack(g, [], { tailCount: 10, issue: '20990101' })
    assert.ok(!packEmpty.includes('NaN') && packEmpty.includes('历史数据抓取失败'), `${g}: 空库 fallback 文案路径可达`)
  }
})

test('T2 豁免不外溢：豁免清单外的彩种键控面（tiers 档位映射）全彩种有档——类级消灭的正面样本', () => {
  for (const g of GAME_ORDER) {
    const t = defaultTierFor(g)
    assert.ok(tierById(t) && tierById(t).game === g, `${g}: 默认档 ${t} 在位且归属正确`)
    const v1 = v1EquivTier(g)
    assert.ok(tierById(v1) && tierById(v1).game === g, `${g}: v1 等价档在位`)
    assert.ok(['single', ...CAST_TIERS].includes(castTierOf({ mind: { enabled: false } }, g)), `${g}: castTierOf mind 关 → single`)
  }
})
