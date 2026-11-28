/**
 * dsh-koi 配置层（市场版 schema v2，FR-1020/S-113/BC-103）—— 首写模板、三入口共用校验、
 * 模式读取兼容、门控四项、configStamp、配置掩码。
 *
 * 零 QQ（BC-103）：模板与默认值不含任何 QQ 推送凭证字段（v1 的 push 段已随破坏性变更移除）；
 * 作者实例经 tools/koi.mjs migrate-v2 迁移（S-125），本模块只认 v2。
 * docs/16 §5.3 为配置 schema 唯一权威；第二波增量字段（backfill 扩展/ingest/backtest）以
 * docs/19 §7 为增量权威（纯加字段，schemaVersion 维持 2）。
 */
import fs from 'node:fs'
import { GAMES, GAME_ORDER } from './draws.js'
import { TIERS, defaultTierFor } from './tiers.js'
import { isLoopbackUrl } from './pet-bridge.js'   // FZ-4 回环判定单点（pet-bridge 不反向 import 本模块，无循环）

export const SCHEMA_VERSION = 2

const MODES_DEFAULT = () => Object.fromEntries(GAME_ORDER.map((k) => [
  k,
  { mode: 'manual', tier: defaultTierFor(k), predictAt: '17:30', gates: { channelOk: true, tierOk: true, timeOk: true, honestyAck: false }, wizardDone: false },
]))

/** 首写模板（index.js 落盘用；与 docs/16 §5.3 逐字段一致；出厂默认档 = 各彩种最小档，MB-29） */
export function buildConfigTemplate() {
  return {
    _说明: '锦鲤市场版配置（schemaVersion 2）。channels=通知渠道（panel 为内置桌宠渠道，出厂启用；webhook 为内置通用 webhook 渠道，出厂停用——在 koi/channels/webhook.config.json 侧车填写目标地址与可选鉴权头后，把本条目的 enabled 改为 true 即生效；其他渠道在面板或 CLI 添加，凭证一律存 koi/channels/ 侧车文件不进主配置）；modes=每彩种 off/manual/auto 三态（出厂 manual）；budget.weeklyCap=每周 token 预算；effort.tier=思考力度四档；verbosity=输出详略两档；petBridge=桌宠桥接（默认关，开启后 won=true 战果与 near-miss 战果（仅 p3/3d 数字型，ADR-0007 白名单 v1.2）投喂 dsh-pet 气泡）；改完下一轮 tick 生效（约 30 秒）。',
    schemaVersion: SCHEMA_VERSION,
    channels: [{ type: 'panel', enabled: true }, { type: 'webhook', enabled: false }],   // webhook 出厂停用零行为（F6：渠道行开箱可见可配；url/凭证只在侧车，不随市场包分发示例 url）
    modes: MODES_DEFAULT(),
    time: { catchUpEnd: '19:50', settleAt: '22:00', settleGiveUp: '23:30', retryMinutes: 5, heartbeatAt: '22:30' },
    budget: {
      weeklyCap: 1_500_000, warn1: 0.7, warn2: 0.9,
      categories: { predict: null, learning: null, advisory: null, deliberation: null },   // M3-T4（docs/33 §2.5 config 行②/§5.2）：deliberation=博弈编排分项（默认 null=不启用分项闸门——FR-047 首月实测后回填，诚实起步不拍脑袋）
      roleWeights: { dataOfficer: 1.0, strategist: [1.0, 1.0], provoker: 0.8, chair: 1.5 },   // M3-T4（docs/33 §5.3 草案，拍板 P15）：主持人合成定稿输出最大 1.5 / 数据官输入大输出小 1.0 / 质询者短质询轮 0.8 / 策略师按克隆数等权展开；只作记账分项与成本投影权重，不产生预算闸门差异（分项闸门默认 null 关闭）——主人可推翻，推翻成本=改一处配置默认
      overrides: { injectionCap: 4000, perCallCap: null },
    },
    cast: { tiers: {} },   // M3-T2（docs/33 §2.5 config 行①）：彩种编排档位覆盖（空=默认映射 ssq/dlt='standard'、p3/3d='lite'——拍板 P15 3d 轻量对称；值域 full/standard/lite/single，校验见 validateConfig）
    roles: { strategists: 1, prompts: {} },            // prompts 为 M3 接缝（FR-1007），受 FZ-7 围栏约束
    effort: { tier: 'follow-host' },
    verbosity: 'concise',
    advisory: { enabled: true },
    pet: { enabled: true, corner: 'br', zIndex: 2147483000 },
    petBridge: { enabled: false, baseUrl: 'http://127.0.0.1:3080/dsh-pet-7340', petId: 'main', surface: 'web' },   // ADR-0007 §8 回退①：桥接开关默认 off（装件前 koi 零行为变化）；D 路线回环 HTTP，集成深度=仅战果播报（TF-6）；surface=渲染面（0.4.9 实测必填）
    donation: { enabled: true, text: '老实赚钱，很枯燥吧.jpg', link: '', image: '' },   // TF-15#4：作者捐献行（占位可配置；主人 2026-10-31 拍板文案）
    events: { retentionDays: 90, listWindow: 200 },
    backfill: { targetIssues: null, batchSize: 100, batchGapMs: 2000, retryMax: 3, offpeakOnly: true },   // 第二波 §7（W2A-06/07）
    ingest: { maxFileMB: 20, maxCleanChars: 200000, dedup: 'merged', offpeakOnly: true },                  // 第二波 §7（W2A-22：maxCleanChars=清洗后诚实上限）
    backtest: { warmup: 30, minRounds: 100, alpha: 0.05, offpeakOnly: true },                              // 第二波 §7
    review: { archiveAuthoritative: false, vetoWindowHours: 24, monthlyPromotionCap: 2, narrative: true }, // M4（docs/28 §2.3：加字段，schemaVersion 维持 2；archiveAuthoritative 生产切换待主人授权）
    mirror: { enabled: false, acknowledged: false },   // FR-1018 默认关闭，启用须显式知情确认
    historyCount: 100,   // B 项（主人 2026-11-19 拍板）：出号分析窗口 30→100 期——prompt 增量约 1.5-2K token/次（三彩种日合计约 1 万，占周预算 0.7%），统计叙事样本 ×3.3；流水展示段保持 historyTail: 10（展示层不动）。全量回拉完成后生效
    historyTail: 10,
    persona: '',
    holidays: [],
    mind: { enabled: false },
  }
}

/** 运行时默认值（与模板同源；首写模板含 _说明，运行时不含） */
export function buildConfigDefaults() {
  const { _说明, ...rest } = buildConfigTemplate()
  return rest
}

const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/
export const isHHMM = (s) => HHMM_RE.test(String(s ?? ''))
const MODES = ['off', 'manual', 'auto']
const EFFORTS = ['follow-host', 'economy', 'standard', 'turbo']
const VERBOSITIES = ['concise', 'chatty']
const CORNERS = ['br', 'bl', 'tr', 'tl']

/**
 * 读配置 + v1 读兼容换算（§2.2.2-1）：用户文件有 games 无 modes（未迁移的 v1.1 配置）时
 * 按 games.<k>.enabled 换算（true→auto、false→off、缺省该彩种→manual），migrate-v2 后不再触发。
 */
export function readConfig(configPath, defaults = buildConfigDefaults()) {
  let user = {}
  // C4 收敛批（docs/34 P-5-1）：坏配置不再无声——除 ENOENT（没配用默认）外补一行告警；降级口径逐位不变（裁决项 11-30）
  try { user = JSON.parse(fs.readFileSync(configPath, 'utf8')) } catch (e) {
    if (e?.code !== 'ENOENT') { try { console.warn(`[koi] 配置文件读取失败（按默认起，降级口径不变——裁决项 11-30）：${configPath} · ${String(e?.message ?? e).slice(0, 120)}`) } catch {} }
  }
  if (user == null || typeof user !== 'object' || Array.isArray(user)) user = {}   // 坏配置兜底：null/数组/标量 → 用默认
  const cfg = { ...structuredClone(defaults), ...structuredClone(user) }
  if (!user.modes && user.games) {
    cfg.modes = {}
    for (const k of GAME_ORDER) {
      const g = user.games[k]
      cfg.modes[k] = {
        mode: g == null ? 'manual' : (g.enabled === false ? 'off' : 'auto'),
        tier: defaultTierFor(k),
        predictAt: user.time?.predictAt && isHHMM(user.time.predictAt) ? user.time.predictAt : '17:30',
        gates: {}, wizardDone: false,
      }
    }
  }
  return cfg
}

/** 每彩种模式（三态；无效值兜底 manual——市场默认） */
export function modeOf(cfg, gameKey) {
  const m = cfg?.modes?.[gameKey]?.mode
  return MODES.includes(m) ? m : 'manual'
}

export function tierOf(cfg, gameKey) {
  return cfg?.modes?.[gameKey]?.tier ?? defaultTierFor(gameKey)
}

/**
 * 三入口（面板/CLI/配置文件）共用的全量校验（FR-1020/S-113）。
 * 返回 { ok, errors:[逐项说明] }。非法值即时拒绝 + 逐项说明。
 */
export function validateConfig(cfg) {
  const errors = []
  const err = (msg) => errors.push(msg)
  if (cfg == null || typeof cfg !== 'object') return { ok: false, errors: ['配置不是对象'] }
  if (cfg.schemaVersion != null && Number(cfg.schemaVersion) > SCHEMA_VERSION) err(`schemaVersion ${cfg.schemaVersion} 高于已知版本 ${SCHEMA_VERSION}`)

  // channels
  if (!Array.isArray(cfg.channels)) err('channels 必须是数组')
  else cfg.channels.forEach((c, i) => {
    if (!c || typeof c !== 'object' || typeof c.type !== 'string' || !c.type.trim()) err(`channels[${i}] 缺 type（适配器标识）`)
    else if (c.enabled !== undefined && typeof c.enabled !== 'boolean') err(`channels[${i}].enabled 必须是布尔`)
  })

  // modes：三态/档位/时间（predictAt 早于该彩种开奖时刻，MB-12）
  if (!cfg.modes || typeof cfg.modes !== 'object') err('modes 缺失')
  else for (const k of GAME_ORDER) {
    const m = cfg.modes[k] ?? {}
    if (!MODES.includes(m.mode)) err(`modes.${k}.mode 必须是 ${MODES.join('/')}`)
    const tier = TIERS[m.tier]
    if (!tier) err(`modes.${k}.tier 不在档表（${m.tier}）`)
    else if (tier.game !== k) err(`modes.${k}.tier（${m.tier}）不属于 ${GAMES[k].name}`)
    if (!isHHMM(m.predictAt)) err(`modes.${k}.predictAt 必须是 HH:MM`)
    else if (m.predictAt >= GAMES[k].drawAt) err(`modes.${k}.predictAt（${m.predictAt}）必须早于开奖时刻 ${GAMES[k].drawAt}`)
  }

  // time
  const time = cfg.time ?? {}
  for (const f of ['catchUpEnd', 'settleAt', 'settleGiveUp', 'heartbeatAt']) {
    if (time[f] !== undefined && !isHHMM(time[f])) err(`time.${f} 必须是 HH:MM`)
  }
  if (time.retryMinutes !== undefined && !(Number(time.retryMinutes) > 0)) err('time.retryMinutes 必须大于 0')

  // budget
  const b = cfg.budget ?? {}
  if (!(Number(b.weeklyCap) > 0)) err('budget.weeklyCap 必须大于 0（预算为 0 = 什么都跑不了）')
  for (const f of ['warn1', 'warn2']) {
    if (b[f] !== undefined && !(Number(b[f]) > 0 && Number(b[f]) < 1)) err(`budget.${f} 必须在 (0,1)`)
  }
  if (b.warn1 != null && b.warn2 != null && !(Number(b.warn1) < Number(b.warn2))) err('budget.warn1 必须小于 warn2')
  // budget.categories（M3-T4：deliberation 分项键——null 或正数；既有 predict/learning/advisory 三键语义零改动）
  const cats = b.categories
  if (cats !== undefined) {
    if (cats == null || typeof cats !== 'object' || Array.isArray(cats)) err('budget.categories 必须是对象')
    else for (const k of ['predict', 'learning', 'advisory', 'deliberation']) {
      if (cats[k] !== undefined && cats[k] !== null && !(Number(cats[k]) > 0)) err(`budget.categories.${k} 必须为 null（不启用分项闸门）或大于 0`)
    }
  }
  // budget.roleWeights（M3-T4 docs/33 §2.5 config 行③/§5.3 草案）：非负数；strategist 数组按克隆数
  // 展开——对齐校验方向=「数组须覆盖 roles.strategists 克隆数」（不足才拒；更长允许=预配满配克隆，
  // 消费面按索引取用）——草案 [1.0,1.0] 对应 N=2 与出厂 N=1 并存合法（出厂只用前 1 份权重）
  const rw = b.roleWeights
  if (rw !== undefined) {
    if (rw == null || typeof rw !== 'object' || Array.isArray(rw)) err('budget.roleWeights 必须是对象')
    else {
      for (const k of ['dataOfficer', 'provoker', 'chair']) {
        if (rw[k] !== undefined && !(Number(rw[k]) >= 0)) err(`budget.roleWeights.${k} 必须是非负数`)
      }
      if (rw.strategist !== undefined) {
        if (!Array.isArray(rw.strategist)) err('budget.roleWeights.strategist 必须是数组（每策略师权重，按克隆数展开）')
        else if (rw.strategist.some((w) => !(Number(w) >= 0))) err('budget.roleWeights.strategist 各项必须是非负数')
        else if (Number(cfg.roles?.strategists ?? 1) > rw.strategist.length) err(`budget.roleWeights.strategist 数组长度（${rw.strategist.length}）须覆盖 roles.strategists 克隆数（${cfg.roles?.strategists ?? 1}）——每策略师一份权重`)
      }
    }
  }

  // cast.tiers（M3-T2 docs/33 §2.5 config 行④：彩种编排档位覆盖，值域 CAST_TIERS——本地常量
  // 与 lib/mind/agenda.js CAST_TIERS 同域（config 层不反向 import mind 层），非法值即拒）
  const CAST_TIERS_V = ['full', 'standard', 'lite', 'single']
  const ct = cfg.cast?.tiers
  if (ct !== undefined) {
    if (ct == null || typeof ct !== 'object' || Array.isArray(ct)) err('cast.tiers 必须是对象（彩种 → 档位覆盖）')
    else for (const [k, v] of Object.entries(ct)) {
      if (!GAME_ORDER.includes(k)) err(`cast.tiers.${k} 不是已知彩种（${GAME_ORDER.join('/')}）`)
      else if (!CAST_TIERS_V.includes(v)) err(`cast.tiers.${k} 必须是 ${CAST_TIERS_V.join('/')} 之一`)
    }
  }

  // roles（MC-17：strategists 1–4；prompts 仅对象占位，非法类型拒绝——FZ-7 接缝）
  const r = cfg.roles ?? {}
  if (!Number.isInteger(Number(r.strategists)) || Number(r.strategists) < 1 || Number(r.strategists) > 4) err('roles.strategists 必须是 1–4 的整数')
  if (r.prompts !== undefined && (typeof r.prompts !== 'object' || Array.isArray(r.prompts))) err('roles.prompts 必须是对象（任务提示词编辑器随 M3 编排器开放）')

  // effort / verbosity / advisory / pet / events / backfill / mirror
  if (!EFFORTS.includes(cfg.effort?.tier)) err(`effort.tier 必须是 ${EFFORTS.join('/')}`)
  if (!VERBOSITIES.includes(cfg.verbosity)) err(`verbosity 必须是 ${VERBOSITIES.join('/')}`)
  if (cfg.advisory?.enabled !== undefined && typeof cfg.advisory.enabled !== 'boolean') err('advisory.enabled 必须是布尔')
  const pet = cfg.pet ?? {}
  if (pet.enabled !== undefined && typeof pet.enabled !== 'boolean') err('pet.enabled 必须是布尔')
  if (pet.corner !== undefined && !CORNERS.includes(pet.corner)) err(`pet.corner 必须是 ${CORNERS.join('/')}`)
  if (pet.zIndex !== undefined && !Number.isInteger(Number(pet.zIndex))) err('pet.zIndex 必须是整数')
  // 桌宠桥接段（ADR-0007：开关默认 off；baseUrl 仅本机回环——FZ-4「端口绝不出回环」配置期拒绝，docs/10:186）
  const pb = cfg.petBridge ?? {}
  if (pb.enabled !== undefined && typeof pb.enabled !== 'boolean') err('petBridge.enabled 必须是布尔')
  if (pb.baseUrl !== undefined && (typeof pb.baseUrl !== 'string' || !isLoopbackUrl(pb.baseUrl))) err('petBridge.baseUrl 必须是本机回环地址（127.0.0.1/localhost/[::1] 的 http(s)）——FZ-4 端口围栏，桥接不出回环')
  if (pb.petId !== undefined && (typeof pb.petId !== 'string' || !pb.petId.trim())) err('petBridge.petId 必须是非空字符串')
  if (pb.surface !== undefined && !['web', 'desktop', 'both', 'any'].includes(pb.surface)) err('petBridge.surface 必须是 web/desktop/both/any 之一（dsh-pet 0.4.9 实测必填枚举）')
  const don = cfg.donation ?? {}
  if (don.enabled !== undefined && typeof don.enabled !== 'boolean') err('donation.enabled 必须是布尔')
  for (const k of ['text', 'link', 'image']) {
    if (don[k] !== undefined && (typeof don[k] !== 'string' || don[k].length > (k === 'text' ? 60 : 200))) err(`donation.${k} 必须是 ≤${k === 'text' ? 60 : 200} 字符的字符串`)
  }
  const ev = cfg.events ?? {}
  if (ev.retentionDays !== undefined && !(Number(ev.retentionDays) > 0)) err('events.retentionDays 必须大于 0')
  if (ev.listWindow !== undefined && !(Number(ev.listWindow) > 0)) err('events.listWindow 必须大于 0')
  const bf = cfg.backfill ?? {}
  if (bf.targetIssues != null && !(Number(bf.targetIssues) > 0)) err('backfill.targetIssues 必须为 null 或大于 0')
  if (bf.batchSize !== undefined && !(Number(bf.batchSize) > 0)) err('backfill.batchSize 必须大于 0')
  if (bf.batchGapMs !== undefined && !(Number(bf.batchGapMs) > 0)) err('backfill.batchGapMs 必须大于 0')
  if (bf.retryMax !== undefined && !(Number.isInteger(Number(bf.retryMax)) && Number(bf.retryMax) >= 0)) err('backfill.retryMax 必须是 ≥0 的整数')
  if (bf.offpeakOnly !== undefined && typeof bf.offpeakOnly !== 'boolean') err('backfill.offpeakOnly 必须是布尔')
  // 第二波增量（docs/19 §7：schema v2 只加不改不删）
  const ing = cfg.ingest ?? {}
  if (ing.maxFileMB !== undefined && !(Number(ing.maxFileMB) > 0)) err('ingest.maxFileMB 必须大于 0')
  if (ing.maxCleanChars !== undefined && !(Number(ing.maxCleanChars) > 0)) err('ingest.maxCleanChars 必须大于 0')
  if (ing.dedup !== undefined && !['merged', 'rule-only'].includes(ing.dedup)) err('ingest.dedup 必须是 merged/rule-only')
  if (ing.offpeakOnly !== undefined && typeof ing.offpeakOnly !== 'boolean') err('ingest.offpeakOnly 必须是布尔')
  const bt = cfg.backtest ?? {}
  if (bt.warmup !== undefined && !(Number.isInteger(Number(bt.warmup)) && Number(bt.warmup) >= 0)) err('backtest.warmup 必须是 ≥0 的整数')
  if (bt.minRounds !== undefined && !(Number(bt.minRounds) > 0)) err('backtest.minRounds 必须大于 0')
  if (bt.alpha !== undefined && !(Number(bt.alpha) > 0 && Number(bt.alpha) < 1)) err('backtest.alpha 必须在 (0,1)')
  if (bt.offpeakOnly !== undefined && typeof bt.offpeakOnly !== 'boolean') err('backtest.offpeakOnly 必须是布尔')
  // M4 增量（docs/28 §2.3：review 段——加字段通道，schemaVersion 维持 2）
  const rv = cfg.review ?? {}
  if (rv.archiveAuthoritative !== undefined && typeof rv.archiveAuthoritative !== 'boolean') err('review.archiveAuthoritative 必须是布尔（true 的生产切换待主人授权，docs/28 §4.2）')
  if (rv.vetoWindowHours !== undefined && !(Number.isInteger(Number(rv.vetoWindowHours)) && Number(rv.vetoWindowHours) > 0)) err('review.vetoWindowHours 必须是 >0 的整数')
  if (rv.monthlyPromotionCap !== undefined && !(Number.isInteger(Number(rv.monthlyPromotionCap)) && Number(rv.monthlyPromotionCap) >= 1)) err('review.monthlyPromotionCap 必须是 ≥1 的整数')
  if (rv.narrative !== undefined && typeof rv.narrative !== 'boolean') err('review.narrative 必须是布尔')
  const mir = cfg.mirror ?? {}
  if (mir.enabled === true && mir.acknowledged !== true) err('mirror.enabled 开启必须先显式知情确认（acknowledged: true，S-122）')
  if (cfg.historyCount !== undefined && !(Number(cfg.historyCount) > 0)) err('historyCount 必须大于 0')
  if (cfg.historyTail !== undefined && !(Number(cfg.historyTail) > 0)) err('historyTail 必须大于 0')
  if (cfg.classify?.noModelPatterns !== undefined && !Array.isArray(cfg.classify.noModelPatterns)) err('classify.noModelPatterns 必须是字符串数组')

  return { ok: errors.length === 0, errors }
}

/**
 * 自动模式四项门控（S-116/拍板16；MC-11：channelOk/tierOk/timeOk 为实时校验，gates 字段仅向导缓存展示；
 * honestyAck 为唯一持久门控事实）。env.channelsOk = 启用且可用的渠道数 ≥1（含桌宠）。
 * 返回 { ok, missing:[{key, label, hint}] }。
 */
export function checkGates(gameKey, cfg, env = {}) {
  const missing = []
  const m = cfg?.modes?.[gameKey] ?? {}
  if (!(Number(env.channelsOk ?? 0) >= 1)) missing.push({ key: 'channel', label: '通知渠道', hint: '至少启用一个可用渠道（桌宠面板渠道即算）' })
  const tier = TIERS[m.tier]
  if (!tier || tier.game !== gameKey) missing.push({ key: 'tier', label: '投注档位', hint: '先在该彩种的档位表里选一档' })
  if (!isHHMM(m.predictAt)) missing.push({ key: 'time', label: '出号时间', hint: '设置出号时间（HH:MM）' })
  else if (m.predictAt >= GAMES[gameKey].drawAt) missing.push({ key: 'time', label: '出号时间', hint: `出号时间必须早于开奖时刻（${GAMES[gameKey].drawAt}）` })
  if (m.gates?.honestyAck !== true) missing.push({ key: 'honestyAck', label: '诚实条款', hint: '阅读并勾选诚实条款（开奖是独立随机事件，本内容不改变中奖概率）' })
  return { ok: missing.length === 0, missing }
}

// ── configStamp（§5.2 ⚠C：角色阵容与配置版本摘要；FR-1006/FR-021/DC-103 继承；格式 MD-06）──
function fnv1a(str) {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

export function buildConfigStamp(cfg) {
  const relevant = {
    effort: cfg?.effort?.tier, verbosity: cfg?.verbosity,
    weeklyCap: cfg?.budget?.weeklyCap, strategists: cfg?.roles?.strategists,
    promptsKeys: Object.keys(cfg?.roles?.prompts ?? {}).sort(),
    tiers: Object.fromEntries(GAME_ORDER.map((k) => [k, cfg?.modes?.[k]?.tier])),
  }
  return `v2:s${Number(cfg?.roles?.strategists ?? 1)}:${fnv1a(JSON.stringify(relevant))}`
}

const SENSITIVE_KEY_RE = /token|secret|password|apikey|api_key|napcat|target|credential/i

/** 配置下发掩码（NFR-106：面板/CLI 永不接收明文凭证；递归掩码敏感键） */
export function maskConfig(value, depth = 0) {
  if (Array.isArray(value)) return value.map((v) => maskConfig(v, depth + 1))
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) {
      out[k] = SENSITIVE_KEY_RE.test(k) && typeof v === 'string' && v ? `${v.slice(0, 2)}****${v.slice(-2)}` : maskConfig(v, depth + 1)
    }
    return out
  }
  return value
}
