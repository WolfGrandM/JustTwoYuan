/**
 * WeldControl 收敛批 C2 · 3d 清单补齐测试（docs/34 P-2-1，T1）——
 * 「3d 不再 NaN」缺陷回归门：usage 成本尺度 / insight 局势尺度 / health 彩种循环 三面全覆盖；
 * 学习面白名单零解锁（backtest/factorize 对 3d 维持硬拒收——豁免登记待裁决项③ 11-30）；
 * grep 复核快照断言：三彩种硬编码数组仅存于登记豁免处，第六处漏网被 CI 逼供（约定②）。
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { costEstimate } from '../lib/usage.js'
import { buildConfigDefaults } from '../lib/config.js'
import { fingerprint, similar, cellsOf } from '../lib/insight.js'
import { dataPack } from '../lib/stats.js'
import { scanHealth } from '../lib/review/health.js'
import { GAMES } from '../lib/draws.js'
import { validateFactorSpec } from '../lib/factorize.js'
import { createBacktestWithBuiltins } from '../lib/backtest.js'
import { startKoiScheduler } from '../lib/scheduler.js'

const tmpdir = (tag) => fs.mkdtempSync(path.join(os.tmpdir(), `koi-wc-c2-${tag}-`))
const daily = (o) => ({ kind: 'daily', at: `${o.date}T10:00:00.000Z`, via: 'ai', ...o })
// 3d 夹具（docs/31 §5：福彩 7 位期号，数字型 digits 三位）——40 期，跨越 INSIGHT_MIN_HISTORY=30 门两侧
const D3_HISTORY = Array.from({ length: 40 }, (_, i) => ({
  issue: String(2026321 - i),
  date: new Date(Date.parse('2026-10-24') - i * 86_400_000).toLocaleDateString('sv-SE'),
  digits: [(i + 3) % 10, (i * 7 + 1) % 10, (i + 7) % 10],
}))

test('C2-T1 usage：3d=auto 空库走 EMPTY_PACK_CHARS 估算非 NaN（perCall/weekly 全有限，空库估计与 p3 同款 800）', () => {
  const defaults = buildConfigDefaults()
  const cfg = { ...defaults, modes: { ...defaults.modes, '3d': { ...defaults.modes['3d'], mode: 'auto' } } }
  const est = costEstimate(cfg)
  assert.ok(Number.isFinite(est.weekly.predict), `weekly.predict 有限：${est.weekly.predict}`)
  assert.ok(Number.isFinite(est.weekly.advisory), `weekly.advisory 有限：${est.weekly.advisory}`)
  const d3 = est.perCall['3d']
  assert.ok(d3, '3d 有 perCall 行')
  assert.deepEqual([d3.input, d3.output, d3.total].map(Number.isFinite), [true, true, true], '3d perCall 全有限')
  assert.equal(d3.input, 200, '3d 空库估计 = p3 同款 800 chars（同构数字型，docs/31 §5）')
  assert.equal(est.weekly.predict, GAMES['3d'].drawDays.length * d3.total, '仅 3d=auto 时 weekly.predict = 7 开奖日 × perCall.total')
})

test('C2-T1 status 载荷：3d=auto 时 costEstimate.weekly.predict 数字正常（JSON 序列化非 null——P-2-1 实证面回归门）', () => {
  const dir = tmpdir('status')
  const configPath = path.join(dir, 'koi.config.json')
  fs.mkdirSync(path.join(dir, 'koi'), { recursive: true })
  const defaults = buildConfigDefaults()
  defaults.modes['3d'] = { ...defaults.modes['3d'], mode: 'auto' }
  fs.writeFileSync(configPath, JSON.stringify({ schemaVersion: 2, ...defaults }))
  const sched = startKoiScheduler(
    { sessionController: { create: async () => {}, prompt: async () => {} } },
    {
      dshHome: dir, configPath, dataDir: path.join(dir, 'koi'), workDir: path.join(dir, 'koi-work'),
      log: () => {}, now: () => new Date('2026-10-25T17:35:00'),
      fetch: { fetchHistory: async () => [], fetchLatestDraw: async () => null },
    },
  )
  try {
    const st = JSON.parse(JSON.stringify(sched.status()))   // NaN→null 走真实序列化路径
    assert.equal(typeof st.costEstimate.weekly.predict, 'number', 'weekly.predict 是数字（此前 3d=auto 空库时序列化为 null）')
    assert.ok(Number.isFinite(st.costEstimate.weekly.predict), 'weekly.predict 有限')
    assert.ok(Number.isFinite(st.costEstimate.weekly.total), 'weekly.total 有限')
    assert.ok(Number.isFinite(st.costEstimate.m3Projection.weeklyPredict), 'm3Projection.weeklyPredict 有限')
    assert.ok(Number.isFinite(st.costEstimate.perCall['3d'].total), 'perCall["3d"].total 有限')
  } finally { sched.stop() }
})

test('C2-T1 insight：3d 局势尺度在位——cell 30 枚/similar 距离全有限 ∈[0,1]；dataPack 提示词无 NaN 字样', () => {
  assert.equal(cellsOf('3d').length, 30, '3d 按位 30 cell（与 p3 同构）')
  const fp = fingerprint('3d', D3_HISTORY, '2026321')
  assert.equal(Object.keys(fp.omissions).length, 30)
  const sim = similar('3d', D3_HISTORY, '2026321', 12)
  assert.ok(sim.hits.length > 0, '3d 相似检索有命中')
  for (const h of sim.hits) {
    assert.ok(Number.isFinite(h.distance) && h.distance >= 0 && h.distance <= 1, `距离有限 ∈[0,1]：${h.distance}`)
    assert.ok(!String(h.distance).includes('NaN'))
  }
  // dataPack 注入面（库 ≥30 期 → insightBlock 激活）：出号提示词不得混入 NaN 垃圾段（docs/34 §6-c 实例 1 回归门）
  const pack = dataPack('3d', [...D3_HISTORY].reverse(), { tailCount: 10, issue: '2026321' })
  assert.ok(!pack.includes('NaN'), '探索性素材段不得含 NaN')
  assert.ok(pack.includes('相似局势'), '相似局势段在位（激活状态下修复生效）')
  // 数据不足降级路径（<30 期）：整段省略可达，不硬凑（同一行为的降级面）
  const packShort = dataPack('3d', D3_HISTORY.slice(0, 29).reverse(), { tailCount: 10, issue: '2026321' })
  assert.ok(!packShort.includes('相似局势'), '数据不足整段省略')
  assert.ok(!packShort.includes('NaN'))
})

test('C2-T1 health：3d 纳入彩种循环——兜底连击/注入连败触发（告警 game=3d）', () => {
  const fb = [1, 2, 3].map((i) => daily({ game: '3d', issue: `20263${10 + i}`, date: `2026-11-1${i}`, via: 'fallback', settled: true, settleState: 'settled', prize: 0 }))
  const r = scanHealth({ readPreds: () => ({ entries: fb }), today: '2026-11-22' })
  const a = r.alerts.find((x) => x.type === 'fallback-streak')
  assert.ok(a, '3d 连续 3 期兜底必须告警（此前 3d 无兜底检查——静默缺口）')
  assert.equal(a.game, '3d')
  const inj = [1, 2].map((i) => daily({ game: '3d', issue: `20263${20 + i}`, date: `2026-11-2${i}`, via: 'ai', settled: true, settleState: 'settled', prize: 0, injectionNote: '注入降档：模型拒写' }))
  const r2 = scanHealth({ readPreds: () => ({ entries: inj }), today: '2026-11-22' })
  const a2 = r2.alerts.find((x) => x.type === 'injection-streak')
  assert.ok(a2, '3d 注入连续 2 期失败必须告警')
  assert.equal(a2.game, '3d')
})

test('C2-T1 health：3d 新鲜度与档位对照覆盖（新鲜度 item 在位 / tier-below-plan 告警 game=3d）', () => {
  const stale = daily({ game: '3d', issue: '2026290', date: '2026-11-02', settled: true, settleState: 'settled', prize: 0 })
  const r = scanHealth({ readPreds: () => ({ entries: [stale] }), today: '2026-11-22' })
  const item = r.items.find((i) => i.name === '新鲜度·3d')
  assert.ok(item, '新鲜度·3d 条目在位（此前 3d 无新鲜度检查）')
  assert.equal(item.ok, false, '20 天未结清 → 陈旧')
  assert.ok(r.alerts.some((a) => a.type === 'stale-draw' && a.game === '3d'))
  const below = [1, 2, 3].map((i) => daily({ game: '3d', issue: `20263${10 + i}`, date: `2026-11-1${i}`, via: 'ai', settled: true, settleState: 'settled', prize: 0, castTier: 'single', planTier: 'lite' }))
  const r2 = scanHealth({ readPreds: () => ({ entries: below }), today: '2026-11-22' })
  const a2 = r2.alerts.find((x) => x.type === 'tier-below-plan')
  assert.ok(a2, '3d 连续 3 期实际档低于计划档必须告警')
  assert.equal(a2.game, '3d')
})

test('C2-T1 学习面零解锁：factorize DSL 与 backtest register 对 3d 维持硬拒收（豁免登记待裁决项③ 11-30，登记不是解锁）', () => {
  const r = validateFactorSpec({ game: '3d', conditions: [{ metric: 'sum', op: 'gte', value: 10 }] })
  assert.equal(r.ok, false, '3d DSL 拒收维持')
  assert.ok(r.errors.some((e) => e.includes('game 非法')), '拒收文案点名 game 非法')
  const dir = tmpdir('backtest')
  const bt = createBacktestWithBuiltins({ dataDir: dir, drawStore: { status: () => ({ count: 0 }), getRecent: () => [] }, now: () => new Date('2026-10-25T12:00:00') })
  assert.throws(() => bt.register({ id: 'f-3d', game: '3d', predict: () => null }), /因子 3d 非法/, '3d 因子 register 拒收维持')
})

test('C2-T1 grep 复核快照：三彩种硬编码数组仅存于登记豁免处；usage/insight/health 零残留（第六处漏网逼供门）', () => {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
  const hits = []
  const scan = (p) => {
    const lines = fs.readFileSync(p, 'utf8').split('\n')
    lines.forEach((line, i) => { if (/\['ssq',\s*'dlt',\s*'p3'\]/.test(line)) hits.push(`${path.relative(root, p).replace(/\\/g, '/')}:${i + 1}`) })
  }
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.name.endsWith('.js') || e.name.endsWith('.mjs')) scan(p)
    }
  }
  walk(path.join(root, 'lib'))
  walk(path.join(root, 'tools'))
  // 登记豁免清单（学习面三处=裁决项③待拍板维持拒收；factors.js 内置六件=有意无 3d；proposal.js 与 factorize 同域已有同域注释）
  const EXEMPT = [
    'lib/backtest.js:95',       // register 白名单——豁免待裁决项③ 11-30
    'lib/factorize.js:101',     // validateFactorSpec 白名单——豁免待裁决项③ 11-30
    'lib/ingest.js:154',        // validateCardsPayload 白名单——豁免待裁决项③ 11-30
    'lib/factors.js:101',       // buildBuiltinFactors 内置六件（docs/34 群 A：有意，3d 无内置因子）
    'lib/review/proposal.js:31',// PROPOSAL_GAMES（factorize 同域，docs/34 群 A：唯一有文档的一处）
  ]
  assert.deepEqual(hits.sort(), [...EXEMPT].sort(), `硬编码三彩种数组出现新位置（当前：${hits.join(' ')}）= 第六处漏网，须先登记豁免再过门`)
})
