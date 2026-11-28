/**
 * WeldControl 收敛批 C4 · 静默日志测试（docs/34 §4 空 catch 归属清单 9 处违规，T3）——
 * 违规点：一行 log 带上下文（[koi] 前缀，风格随既有），降级/返回值口径逐位不变
 * （损坏 JSON 处理口径=裁决项 11-30 不变；.corrupt 备份不在本批）。
 * 豁免点（26 处设计拍板静默）与惯例点（11 处 best-effort）逐处核对零改动——清单是事实源。
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readJson, writeJsonAtomic } from '../lib/io.js'
import { readConfig, buildConfigDefaults } from '../lib/config.js'
import { startKoiScheduler } from '../lib/scheduler.js'

const tmpdir = (tag) => fs.mkdtempSync(path.join(os.tmpdir(), `koi-wc-c4-${tag}-`))

/** 捕获 console.warn（io/config 层无注入 logger，用宿主 console——index.js 同款防御包装） */
function withCapturedWarn(fn) {
  const captured = []
  const orig = console.warn
  console.warn = (...args) => { captured.push(args.map(String).join(' ')) }
  try { return fn(captured) } finally { console.warn = orig }
}

test('C4-T3 readJson：坏 JSON 补告警但返回值口径不变；ENOENT（首跑常态）与合法 JSON 零日志', () => {
  withCapturedWarn((captured) => {
    const dir = tmpdir('io')
    // ① 文件缺失：返回 fallback（设计内静默），零日志
    assert.equal(readJson(path.join(dir, 'no-such.json'), { d: 1 }).d, 1)
    assert.equal(captured.length, 0, 'ENOENT 零日志（首跑常态不刷屏）')
    // ② 合法 JSON：原样解析，零日志
    writeJsonAtomic(path.join(dir, 'ok.json'), { a: 42 })
    assert.equal(readJson(path.join(dir, 'ok.json'), null).a, 42)
    assert.equal(captured.length, 0)
    // ③ 坏 JSON：返回 fallback（口径逐位不变——裁决项 11-30）+ 一行告警带路径与原因
    fs.writeFileSync(path.join(dir, 'bad.json'), '{ "broken": tru', 'utf8')
    const fb = { fallback: true }
    assert.deepEqual(readJson(path.join(dir, 'bad.json'), fb), fb, '坏 JSON 仍返回 fallback（口径不变）')
    assert.equal(captured.length, 1, '坏 JSON 恰一条告警')
    assert.match(captured[0], /\[koi\]/)
    assert.match(captured[0], /bad\.json/, '日志带文件路径上下文')
    assert.match(captured[0], /按缺失降级/, '日志如实说明降级口径（伪装成缺失 → 可观测）')
  })
})

test('C4-T3 readConfig：坏配置告警 + 降级口径不变；没配（ENOENT）与合法配置零日志', () => {
  withCapturedWarn((captured) => {
    const dir = tmpdir('cfg')
    // ① 没配：全默认，零日志
    const d1 = readConfig(path.join(dir, 'absent.json'))
    assert.equal(d1.verbosity, 'concise')
    assert.equal(captured.length, 0)
    // ② 合法用户配置：字段生效，零日志
    const p2 = path.join(dir, 'user.json')
    fs.writeFileSync(p2, JSON.stringify({ schemaVersion: 2, verbosity: 'detailed' }), 'utf8')
    assert.equal(readConfig(p2).verbosity, 'detailed')
    assert.equal(captured.length, 0)
    // ③ 坏配置：按默认起（口径不变）+ 一行告警
    const p3 = path.join(dir, 'corrupt.json')
    fs.writeFileSync(p3, '{ "modes": ', 'utf8')
    const d3 = readConfig(p3)
    assert.equal(d3.verbosity, 'concise', '坏配置仍按默认起（降级口径不变）')
    assert.equal(captured.length, 1)
    assert.match(captured[0], /\[koi\]/)
    assert.match(captured[0], /corrupt\.json/, '日志带配置路径上下文')
    assert.match(captured[0], /按默认起/)
  })
})

test('C4-T3 scheduler writeConfigPatch：坏配置合并口径不变 + 编排层日志在位（setMode mock 触发）；ENOENT 零日志', async () => {
  const dir = tmpdir('sched')
  const configPath = path.join(dir, 'koi.config.json')
  const logs = []
  const mkSched = (sink) => startKoiScheduler(
    { sessionController: { create: async () => {}, prompt: async () => {} } },
    {
      dshHome: dir, configPath, dataDir: path.join(dir, 'koi'), workDir: path.join(dir, 'koi-work'),
      log: (m) => sink.push(m), now: () => new Date('2026-10-25T17:35:00'),
      fetch: { fetchHistory: async () => [], fetchLatestDraw: async () => null },
    },
  )
  // ① 配置文件缺失（没配置常态）：setMode 成功、零异常日志（ENOENT 静默=设计内）
  let sched = mkSched(logs)
  try {
    const r = await sched.setMode({ game: 'ssq', mode: 'manual' })
    assert.equal(r.ok, true, '缺配置 → 模板起，setMode 成功')
    assert.equal(logs.filter((m) => m.includes('配置文件读取失败')).length, 0, 'ENOENT 零异常日志')
  } finally { sched.stop() }
  // ② 坏配置：按模板合并口径不变（写回成功）+ 编排层一行日志（不再无声）
  fs.writeFileSync(configPath, '{ "modes": { ', 'utf8')
  const logs2 = []
  sched = mkSched(logs2)
  try {
    const r2 = await sched.setMode({ game: 'ssq', mode: 'manual' })
    assert.equal(r2.ok, true, '坏配置按模板合并 → 写回成功（口径逐位不变——.corrupt 备份=裁决项 11-30）')
    assert.ok(logs2.some((m) => m.includes('[koi] 配置文件读取失败（按模板合并')), 'writeConfigPatch 读取异常一行日志在位（mock 触发）')
    const after = JSON.parse(fs.readFileSync(configPath, 'utf8'))   // 既有行为如实：坏文件被合法写回覆盖
    assert.equal(after.verbosity, 'concise')
  } finally { sched.stop() }
})

test('C4-T3 scheduler 违规点日志在位（9 处逐一源码在位断言）+ 豁免/惯例点零改动（清单是事实源）', () => {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
  const srcOf = (rel) => fs.readFileSync(path.join(root, rel), 'utf8')
  // ── 9 处违规点（docs/34 §4.2）各自的一行日志锚点 ──
  const sites = [
    ['lib/io.js', 'JSON 文件读取失败（按缺失降级', 'P-5-1 readJson'],
    ['lib/config.js', '配置文件读取失败（按默认起', 'P-5-1 readConfig'],
    ['lib/scheduler.js', '配置文件读取失败（按模板合并', 'P-5-1 writeConfigPatch'],
    ['lib/scheduler.js', 'advisory 编排异常', 'P-5-2 maybeAdvisory .catch'],
    ['lib/index.js', '面板触发全量回拉编排异常', 'P-5-2 backfill.runAll .catch'],
    ['lib/scheduler.js', '用量归档读取失败', 'P-5-3 usageWeeksOf'],
    ['lib/index.js', '读取失败（按空值降级', 'P-5-3 /api/mind 六连（mindDegraded）'],
    ['lib/scheduler.js', '心跳红标清除失败', 'P-5-6 onRepushDelivered saveState'],
    ['lib/scheduler.js', 'lastError 落盘再失败', 'P-5-6 lastError saveState'],
    ['lib/scheduler.js', 'dataPack 实测失败', 'P-5-6 packChars 成本估算退化'],
  ]
  for (const [file, marker, label] of sites) {
    assert.ok(srcOf(file).includes(marker), `${label}（${file}）日志在位：「${marker}」`)
  }
  // promise 级吞错误两处（P-5-2）不再存在裸 .catch(() => {})
  assert.ok(!srcOf('lib/index.js').includes('.catch(() => {})'), 'index.js 裸 .catch(() => {}) 已清（P-5-2）')
  // ── 豁免点零改动（docs/34 §4.1 设计拍板静默——逐处锚行原文在位）──
  const exemptAnchors = [
    ['lib/scheduler.js', 'catch { /* ingest 未就绪按 0 */ }', 'scheduler.js:211 ingest 未就绪（触发器③映射口径）'],
    ['lib/draws.js', 'catch { /* 落到下面 */ }', 'draws.js:124 FZ-2 validatePicks 函数体（冻结纪律只登记不改）'],
    ['lib/fspoll.js', 'catch { /* 还没写好 */ }', 'fspoll.js:30 轮询等待语义本体'],
    ['lib/index.js', 'catch { /* 只读环境就算了，调度器里有默认值兜底 */ }', 'index.js:49 只读环境模板'],
    ['lib/joblock.js', 'catch { /* 尽力释放 */ }', 'joblock.js:69 释放失败锁靠 staleMs 兜底'],
  ]
  for (const [file, anchor, label] of exemptAnchors) {
    assert.ok(srcOf(file).includes(anchor), `${label} 豁免点零改动（原文在位）`)
  }
  // 惯例点（docs/34 §4.3 best-effort rmSync force:true 族）零改动
  assert.ok(srcOf('lib/scheduler.js').includes('try { fs.rmSync(outPath, { force: true }) } catch {}'), 'rmSync 尽力清理惯例点零改动')
})
