---
name: 34 · WeldControl 约定审查与收敛清单（只读审计产出）
type: audit
description: 按《WeldControl 开发约定》（Cshrap-zode-shoushu.md）六条对 plugins/dsh-koi 全量 52 文件（lib 49 + tools 3，12,996 行）逐文件实读审计：问题清单（WeldControl-条款号 P 编号）、五工作流批次重复模式群、空 catch 全量归属盘点、长函数清单、假绿排查（cordis 事故同类）与分批收敛建议。纯只读：零代码/测试/其他文档改动，零 git 提交，零写盘命令（除本文件）。v1.1.0：§7.1 增补收敛批实施状态回填块（部署会话产出，审计正文逐字不动）。
version: v1.1.0
update_time: 2026-11-29 (UTC+8)
---

# 34 · WeldControl 约定审查与收敛清单

> 本文是 WeldControl 约定审计批的唯一产出。审计对象 = `plugins/dsh-koi` 全部代码；约定权威 = 工作区根 `Cshrap-zode-shoushu.md`（《WeldControl 开发约定》，下称「约定」）；格式参照 docs/22（P/T 编号、分批格式复用）；冻结区权威 = docs/10 §2（FZ-1~7）。**本批零修改 plugins/ 下任何代码与测试、零 git commit、零写盘命令**（只读验证实跑两项：全量测试基线 + git status，见 §0.2/§8）。

## 0. 审计范围与方法

### 0.1 实读范围（本会话逐文件读完，非抽样）

| 对象 | 实测 | 说明 |
| --- | --- | --- |
| `plugins/dsh-koi/lib/` | **49 个文件全读**（顶层 32 个 .js/.mjs + `review/` 9 个 + `mind/` 5 个 + `channels/` 3 个），12,180 行 | 与任务书「44 文件」差异 = 实测计数（含 channels/builtin/webhook.js、review/period.js 等小文件）；任务书点名的 `lib/review/archive.js` **不存在**——档案迁移功能实际在 `lib/review/migrate.js`（CLI migrate-archive）+ `lib/review/store.js`（predictions_archive 表），已在 §1.2 核对无遗漏 |
| `plugins/dsh-koi/tools/` | 3 个全读（koi.mjs 1,012 行 / gen-ui-logic.mjs 121 行 / hygiene.mjs 88 行） | |
| `tests/` | 51 个测试文件，**只审「假绿形态」（约定⑥），不审风格** | 重点：market-scheduler（mkHarness 测试台）、mind-metering（getter-throw 事故回归桩）、market-status-shape、ui-equivalence |
| 必读文档 | `Cshrap-zode-shoushu.md` 全文、docs/22 全文、docs/10 §2（FZ 定义）、docs/decisions/主人拍板记录.md（P1~P15）、docs/25（11-21 03:58 cordis 事故登记）、docs/33 §2.4（H3 事故链）、docs/decisions P14/P15（五批次拍板原文） | |

**五工作流批次（11-16~11-21，git log 逐 commit 核对）**：①M4 复盘循环（ebe40fa→164916b：review/* 全家）②F4 技术债+桌宠桥接+webhook（9662922/6c519c4/6ecdd33/83f4b2f）③near-miss+TF-17/18 文案（ac95508→4184230）④3D 彩种+停购倒计时（fa367ee→2f5235c）⑤insight/注入面 v2/收尾批 T1-T3/M3（75a8bbe→f38db82）。批次交叉比对结论见 §3。

### 0.2 实跑验证（本会话执行，非引用既有结论）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 全量测试基线 | `node.exe --test "tests/*.test.mjs"`（runtime 全路径，工作区 glob 口径） | **464 pass / 0 fail**（27.5s）——记录为 §0 基线 |
| git 只读证明 | `git status --porcelain` | 11 条**全部为本批开始前已存在**（1 M + 10 untracked，与 plugins/dsh-koi 无关；见 §8） |
| 3D 收敛缺口实证 | node --input-type=module 直调 `similar/dataPack/aggregate/register/validateFactorSpec/costEstimate`（纯函数，零写盘） | **5 项全部复现**（详见 P-2-1）：`similar('3d')` 距离 `[NaN,NaN,NaN]`、`dataPack('3d')` 提示词含「距离 NaN」、`register(3d)` 抛「因子 3d 非法」、`validateFactorSpec(3d)` 拒收、`costEstimate(3d auto)` `weekly.predict=NaN` |
| CLI settle 分歧核对 | grep + 实读对照 scheduler.settleOne | koi.mjs settle 无 `give-up` 分支（grep 零命中）、无 judgeNearMiss、result 事件无 body 字段（详见 P-2-2） |
| 空 catch 清点 | `grep -rn "catch {}" lib tools` | 42 处 `catch {}` + 4 处 `.catch(() => {})`——逐个归属判定见 §4 |

### 0.3 冻结区判定口径（贯穿全文）

- **FZ-1**（draws.js judge/enumerateBets/stakesOf/comb）/ **FZ-2**（validatePicks/randomPicks）：**只记录不提案**（如 draws.js:124 的 catch 属 FZ-2 函数体，仅登记）。
- **FZ-5**（相位与转移语义；settle-core.js 全文件 + scheduler.js settleOne/tick 相位段）：**只记录不提案**——settleOne/tick 的长函数评估（§5）只记录现状不给出改法。
- **FZ-6**（面板 API 既有形状）：NaN 证据触及 status 载荷值域（costEstimate.weekly.predict=NaN→JSON null），按 FZ-6「字段不删不改类型，值域连续」口径，**修复属值域回归而非契约变更**——列为待裁决项而非冻结区破坏。
- **FZ-7**（角色围栏）：mind/* 的围栏实现（validatePicks/probabilityClaim 注入、BC001_LINE 常拼）审读为零侵蚀，不列项。

---

## 1. 裁决项（口径冲突与行为变更边界，待主人拍板）

### 裁决-1 ⚠ 注释编号口径冲突（约定④条）——AI 推荐保留锦鲤惯例

- **冲突内容**：约定④「用短注释记录代码难以表达的原因……**需求编号、里程碑和实施历史放在任务书或记录里**」。锦鲤全库现行惯例 = 注释带 `FR-XXX / BC-XXX / TF-XX / 拍板日期 / ADR 行号`（抽实样：scheduler.js:74-78 停购倒计时常量注「docs/31 §6 第三批，主人 2026-11-18 拍板 #7」；pet-bridge.js:16-24 触发谓词整段注 ADR-0007 白名单 v1.2 ② 与拍板 #4；cards.js:12-13 注 docs/28 §8.5 两段式迁移；docs/22 与全部批次 commit 信息同带编号）。
- **冲突实质**：锦利的「拍板原文可溯源」是既定设计——主人多轮要求「推荐方法和理由落盘」（P15 醒来重审入口①②③④）、交付检查（约定⑥）要求核对真实 diff 与验收项，编号注释正是评审追链路的指针；而 WeldControl 口径把编号移出注释是为防止注释变成变更日志。
- **AI 推荐**：**保留锦鲤惯例**。理由：①可追溯性是本仓库被反复确认的既定设计（主人拍板记录.md 全文按编号引用；docs/22 评审意见逐条核实也依赖编号）；②约定④同时允许注释记录「代码难以表达的原因」——锦鲤实践里「这段为什么这样写」的答案就是某条拍板/ADR，编号是该原因的最短指针，两类用途实际兼容；③全量清洗 12,821 行注释属高风险低收益的行为面改动（注释改动会让 mind-fence 等基于注释措辞的 grep 断言与 git 历史对照全部失真——先例：ea5dc13 专为注释措辞兼容 mind-fence 断言）。
- **若主人仍选 WeldControl 口径**：建议只对**新增代码**生效（新注释不带编号、编号进任务书），存量不动——否则一次性大改与「旧注释另行安排」的约定原文冲突。

### 裁决-2 CLI settle 与宿主 settleOne 的收敛方向（P-2-2，行为变更）

CLI `koi.mjs settle` 是 scheduler.settleOne 的复制变体且已漂移三处（放弃待补分支缺失 / near-miss 判定缺失 / result 事件缺 body——TF-17 修复未收敛到 CLI）。收敛须把对账编排抽成共享例程（settle-core 纯函数核已就绪，缺的是编排层），**属行为变更**（CLI 补账产物会多出 ledger 放弃条目、战果事件多出正文）——须全量测试 + 主人确认 CLI 面是否允许对齐。

### 裁决-3 3D 学习面收敛范围（P-2-1，功能解锁边界）

P-2-1 列出的 3D 缺口分两类：**NaN 修复**（insight 尺度表 / EMPTY_PACK_CHARS）属缺陷回归可先行；**功能解锁**（backtest.register / factorize DSL / ingest 白名单放开 3d）是 docs/31 未规划的行为增量（3D 批次只接线了数据源/判奖/播报，未开学习半环）。是否本轮放开由主人拍板；若不放开，建议把 PROPOSAL_GAMES 式的「3d 暂不支持」显式化（错误文案如实说明），消除「静默拒收」。

### 裁决-4 io.readJson 损坏区分（P-5-1，防御性行为变更）

把「文件损坏」从「文件缺失」中区分出来（加告警日志 + 关键文件写回前 .corrupt 备份）会改变坏 JSON 场景下的日志与落盘行为——建议按 ADR-0006 先例补一页决策记录后实施。

---

## 2. 问题清单（P 编号 = WeldControl-约定条款号；按严重度分组）

> 格式：P-条款-序号 / 文件:行号 / 一句话问题 / 严重度 / 收敛建议 / 是否行为变更。
> 严重度：high = 错误丢失或重复判断致行为分歧风险；medium = 可读性或重复；low = 风格。冻结区内问题只记录不提案（标注「FZ」）。

### 2.0 high（重复判断已产出行为分歧 / 错误值流入用户面）

- **P-2-1**（②+⑤）3D 彩种特化配置未收敛，NaN 垃圾值与硬拒收并存（五批次交叉遗漏，§3 群 A）：
  - `lib/usage.js:173` `EMPTY_PACK_CHARS = { ssq:2200, dlt:2600, p3:800 }` **无 3d** → `costEstimate` 对 mode=auto 的 3d（本地库 <10 期时）产出 `weekly.predict = NaN`（JSON 序列化为 null），status 载荷成本估算损坏（实证）；tests/market-status-shape.test.mjs:71 只断言 `typeof costEstimate === 'object'`，NaN→null 逃过形状门（⑥ 假绿形态，见 §6-c）。
  - `lib/insight.js:34-35,185-187` `ZONE_SIZE/SECOND_ZONE/SUM_SCALE/AC_SCALE/CONSEC_SCALE` 无 3d → `fingerprintDistance('3d')` 全 NaN；`dataPack('3d', …, {issue})` 在库 ≥30 期后把「距离 NaN」行注入出号提示词（实证：`第 2026321 期 @ …（距离 NaN）→ 后续开奖：007`）——**3d 正式预测的研究材料里混入 NaN 垃圾段**，静默（未抛错未标注）。
  - `lib/backtest.js:95` register 白名单 `['ssq','dlt','p3']` → 3d 因子一律抛「因子 3d 非法」（实证）。
  - `lib/factorize.js:101` validateFactorSpec 白名单 → 3d DSL 一律拒收（实证）；`lib/ingest.js:154` validateCardsPayload games 白名单同 → 3d 技巧卡上传必拒（「games 必须是 ssq/dlt/p3 的非空子集」）。
  - `lib/review/health.js:90,113,148,177` 四处 `['ssq','dlt','p3']` 循环 → 3d 无兜底连击/注入连败/新鲜度/档位对照检查（静默缺口）。
  - 严重度 high（NaN 入提示词 = 未知值当已知值用，违反约定⑤；白名单散布 = 同一判断多处实现，违反约定②）。
  - 收敛建议：彩种元数据单点化——GAMES 结构内联 per-game 补充字段（cell 布局/尺度/空库估计），或新建 lib/games-meta.js；各消费面引用单点；白名单统一 `GAME_ORDER` 引用或显式 SUPPORTED 列表常量 + 拒收文案如实点名 3d。是否行为变更：NaN 修复=缺陷回归（建议先行）；白名单放开=功能解锁（裁决-3）。

- **P-2-2**（①+②）CLI settle 是 settleOne 的复制变体，已漂移三处（§3 群 B）：
  - `tools/koi.mjs:196-256`（对照 `lib/scheduler.js:593-710`）：①`settleOutcome` 返回 `'give-up'` 时 CLI 落入「还没公布，稍后再试」分支（koi.mjs:219-222），**永不记「放弃待补」ledger 条目、不置 settleState**——与宿主对账（scheduler.js:616-627）行为分歧，手工补账会让放弃条目无限期游离（carry 每天重扫）；②无 `judgeNearMiss` 调用（宿主 scheduler.js:652）——CLI 补账的 3d/p3 条目永不携带 nearMiss 入档；③`--push` 事件（koi.mjs:249-253）**无 body 字段**——TF-17「战果正文直传完整文案」（commit 6dfcd82 修复宿主侧）未收敛到 CLI，手工补账推送回落 renderEvent 简版，缺开奖/合计三要素；④期号跳跃翻历史的回看期数 `fetchHistory(entry.game, 50)` 内联（koi.mjs:206），宿主用具名常量 `VOID_HISTORY_COUNT`（scheduler.js:73）。
  - 严重度 high（同一业务判断两处实现且行为已分歧，正是约定①②点名的形态；koi.mjs:202 注释自认「与调度器同款」——手工同步纪律已被证明守不住）。
  - 收敛建议：抽共享对账编排例程（候选形态：lib/settle-flow.js `settleEntry({ entry, fetchers, store, emit, now, … })`，宿主与 CLI 同源消费；settle-core 纯函数核零改动 = FZ-5 不触碰）。是否行为变更：**是**（CLI 面补齐三处）→ 全量测试 + 裁决-2。

### 2.1 medium（重复 / 可读性 / 吞错误）

- **P-5-1**（⑤）读取失败静默伪装成「缺失」：`lib/io.js:12-14` readJson 把 **坏 JSON 与文件不存在同映射 fallback**（头注释已声明为设计）；后果链——state.json/ledger.json/predictions.json 损坏时（scheduler.js:124/128/127）静默按空账起步，**账本诚实面（BC-006）在磁盘损坏场景下静默清零风险**；`lib/config.js:77` readConfig 同型（坏配置 → 默认值）；`lib/scheduler.js:994-996` writeConfigPatch 同型且**下一次写回覆盖坏文件**，用户可恢复的配置被销毁。违反约定⑤「已知结果、读取失败及未知值区分开」。收敛建议：readJson 区分 ENOENT 与 parse error（后者 log 告警一行）；writeConfigPatch 写回前把坏原件改存 `.corrupt` 备份。是否行为变更：边缘（新增日志/备份，语义不变）→ 裁决-4。
- **P-5-2**（⑤）promise 级吞错误两处：`lib/scheduler.js:798` `maybeAdvisory(...).catch(() => {})`——maybeAdvisory 的 try 只包住 preregister 之后段，前置 `budgetState()`（scheduler.js:322-337）抛错时**零日志静默**；`lib/index.js:297` `backfill.runAll(...).catch(() => {})`——面板触发的全量回拉异步拒绝零日志（backfill 内部有 log，编排层异常丢失）。收敛建议：改为 `.catch((e) => log(...))` 一行。是否行为变更：否（纯日志）。
- **P-5-3**（⑤）失败态伪装成合法空值（cordis 事故同型——把「读取失败」映射成看起来合法的空态）：`lib/scheduler.js:215` `usageWeeksOf: () => { try { return reviewWeekly.usageWeeks() } catch { return [] } }`（无 log——健康节把读取失败显示为「无用量归档」）；`lib/index.js:382-387` /api/mind 六连 IIFE `catch { return null/[] }`（review.db 锁死/损坏时 orchestration/agendaVersions 显示为「还没有记录」而非错误）。收敛建议：catch 内补一行 log（保留空值降级语义——面板不因统计面异常崩）；/api/mind 载荷可选补 `degraded: true` 字段（FZ-6 加法通道）。是否行为变更：否（日志）/加法字段需 FZ-6 加法口径确认。
- **P-2-3**（②）兜底出号块 ×4 重复：`lib/scheduler.js:390-393 / 411-414 / 436-439 / 471-476`——`randomTierPicks + fallbackMessage + appendPrediction(via:'fallback')` 四份微差复制（stamps/note 不同）。收敛建议：抽 `emitFallbackPrediction({ cfg, gameKey, issue, quick, tier, effortTier, note, stamps })` 局部函数，四处调用。是否行为变更：否（逐参数等价搬迁 + 全量测试）。
- **P-2-4**（②）默认周预算常量 `1_500_000` 硬编码 ×7（grep 实证）：`lib/config.js:31`（唯一权威）+ `lib/scheduler.js:326,723` + `lib/ingest.js:262` + `lib/usage.js:216` + `lib/mind/orchestrator.js:296` + `tools/koi.mjs:530`。改默认值要改 7 处，漏改即预算口径分歧。收敛建议：config.js 导出 `DEFAULT_WEEKLY_CAP`（或消费面统一 `buildConfigDefaults().budget.weeklyCap`），七处引用单点。是否行为变更：否。
- **P-2-5**（②）budgetState 组装 ×2 + cap 提取散布：`lib/scheduler.js:322-337` budgetState（宿主）与 `tools/koi.mjs:528-531`（CLI narrator 注入内联）是同一段 `demotionFor` 包装的两份实现（v0.2-A-D5 曾登记「本轮保持差异」——差异仍在，且 M3-T4 后宿主版已长出 `sub` 分项键，CLI 版没有，**漂移已扩大**：CLI report 的 narrator 预算面永远看不到 deliberation 分项）。收敛建议：`budgetStateOf(cfg, totals)` 下沉 usage.js 或 settle-core 层（无宿主依赖），两处引用。是否行为变更：CLI 面补 sub 键属对齐（裁决-2 同批）。
- **P-2-6**（②）no-model 判定双实现：`lib/ingest.js:279` `noModel = (msg) => msg.includes('未配置模型') || msg.includes('[no-model]')` 与 `lib/settle-core.js:149-158` classifyHostError（DEFAULT_NO_MODEL_PATTERNS 七模式）——同一业务判断两处，ingest 版只匹配子集（英文模式不命中）。收敛建议：ingest 改用 classifyHostError（.kind==='no-model'）。是否行为变更：否（宿主路径产出的 hint 串两版都命中，行为等价；pattern 覆盖面反而变全）。
- **P-2-7**（②）时间小工具单点未覆盖组合根（T-07 收尾遗留）：`lib/timeutil.js` 已单点，但 `tools/koi.mjs` 6+ 处内联 `new Date().toLocaleDateString('sv-SE')` / `toLocaleTimeString('sv-SE',{hour12:false}).slice(0,5)`（:162,188,210-211,305,314,746）、`lib/index.js:161,361`、`lib/prompt.js:89`、`lib/review/monthly.js:299-300,314`、`lib/review/weekly.js:35-36`（本地 dstr/hhmmOf 双生）、`lib/review/health.js:33-38` mondayOf 与 `weekly.js:43` 两份 ISO 周一推导——共 18 处 inline sv-SE（grep 实测）。收敛建议：koi.mjs/index/monthly/weekly/health 改 import timeutil；ISO 周一推导单点进 timeutil（`mondayOf`）。是否行为变更：否（sv-SE 逐字保持）。
- **P-2-8**（②）开奖行/号码行格式化 6 处散布：权威 `draws.picksLine`（picks 行）之外——`lib/scheduler.js:517-521` resultLine（开奖行，digits 用空格连接）、`lib/stats.js:32-36` drawSummaryLine（开奖行）、`tools/koi.mjs:898-903` pickLine（开奖行，含「红/前」前缀）、`lib/prompt.js:155-159` picksLineOf（picks 行变体「红球…+蓝球…」）、`lib/mind/injector.js:34-42` picksText（picks 行多注变体）。同一「一期号码可读行」判断 6 份微差实现（措辞互异是有意的文案差异，但 pad2/分区逻辑重复）。收敛建议：draws.js 增 `resultLine(gameKey, result)` 权威导出（FZ-1 相邻新导出零改本体，judgeNearMiss 先例同款），三处开奖行消费收敛；picks 行变体若文案有义则保留文案、共享 pad2/拼装内核。是否行为变更：否（文案逐字保持 + 快照测试守门）。
- **P-2-9**（②）回测口径行 3 处同文手工同步：`lib/backtest.js:48-54` caliberLines / `lib/ui-logic.js` VERDICT_CALIBER 常量 / `tools/koi.mjs:817-818` printBacktest 内联口径行（另有 koi.mjs:680 cards 口径行）——头注释自认「同源同义」但无机械门。收敛建议：低优先——UI 侧受 gen-ui-logic 生成链约束（ui-logic 不能 import backtest），建议以 tests 断言三处关键句一致性（负断言门）替代代码层合并。是否行为变更：否。
- **P-2-10**（②）schedule/月报「下月开奖节奏」重复：`lib/review/weekly.js:113` 与 `lib/review/monthly.js:285` 同一段 `Object.entries(GAMES).map(dayNames…)` 场次表拼装 + 各自本地 dayNames 常量。收敛建议：draws.js 增 `scheduleText()` 小导出或共享到 review/period.js。是否行为变更：否。
- **P-2-11**（③+①）`tools/koi.mjs:44` 经 `../lib/scheduler.js` re-export 面 import settle-core 四函数——CLI 侧被迫拉起 scheduler 全依赖树（17 模块），与「CLI 打包轻依赖」方向相悖（settle-core 已是零依赖单点，直接 import 即可）。收敛建议：改 `import … from '../lib/settle-core.js'`。是否行为变更：否。
- **P-2-12**（②）`lib/review/monthly.js:290` 本地 `readJsonUsage` 复制 io.readJson（review/weekly.js:22 已示范直接 import io.readJson）。收敛建议：改 import。是否行为变更：否。
- **P-2-13**（②）`lib/client.js:129` 与 `:586` markRead + winUnread 在 KoiPet/KoiSection 两组件重复实现（同文件内）。收敛建议：提为工厂内共享 helper（两处 setState 不同——helper 返回 rid、调用方 set）。是否行为变更：否（UI 面，等价门 + 部署后实机开面板兜底）。
- **P-2-14**（③）`lib/advisory.js:22` `const waitFileMs = waitMs` 无意义别名层（单次调用层层包装的最小形态）。收敛建议：直接用 waitMs。是否行为变更：否。

### 2.2 low（风格 / 已登记遗留 / 记录性）

- **P-3-1**（②）`lib/cards.js:144` randSuffix 第三副本（fspoll.js:15 已单点）——v0.2-B2 Gate 2 已登记「与 sleep/randSuffix 同源治理留后续小批」。收敛建议：改 import fspoll.randSuffix（cards.js 新增 fspoll import，零环）。是否行为变更：否。
- **P-3-2**（②）`lib/index.js:150,166-168,230,273` 四处仍用裸 `readJson(CONFIG_FILE, {})` 读配置（T-11/ADR-0006 单源化只收敛了 /api/config 两路由）：`:273` `{...buildConfigDefaults(), ...raw}` 正是 docs/22 P5 点名的旧合并写法残存（v1 遗留配置下 historyCount 等标量无碍，但模式上是「第四种读法」）。收敛建议：统一 readConfig（pet/donation 侧读可保持 readJson——它们不在 config schema 校验面，收敛时逐点判断）。是否行为变更：边缘（v1 遗留场景读面变化，同 ADR-0006 口径）。
- **P-3-3**（③）`tools/koi.mjs:890` `import { validateTierPicks }` 与 `require_tier_validate` 定义在文件尾部、消费在 :181——中置 import + 尾部定义（依赖提升才工作），可读性差。收敛建议：import 移至头部、helper 移至消费点邻位。是否行为变更：否。
- **P-3-4**（③）`lib/client.js:125` KoiPet 渲染期执行 `try { guideSeen = localStorage… } catch {}`（render 阶段副作用 + useState(false) 后直接覆盖）；UI 层低危，登记风格。是否行为变更：否。
- **P-3-5**（②）`lib/index.js:290` `try { b = JSON.parse(…) } catch { b = {} }`——请求体坏 JSON 与「缺 confirm」混为同一 400 文案（错误信息轻微丢失）；route() 兜底 500 对其余路由的坏 JSON 有报错，本路由是特例。是否行为变更：边缘。
- **记录性（不列收敛项）**：`lib/config.js:176` CAST_TIERS_V ↔ `lib/mind/agenda.js:21` CAST_TIERS、`lib/review/health.js:27` TIER_SEQ ↔ CAST_TIERS、`lib/config.js:263-270` fnv1a ↔ `agenda.js:183-190` fnv1a、`lib/draws.js` ↔ `lib/tiers.js` 的 uniqInts/inRange/pickUnique——**全部为注释明示的层级约束有意复制**（config/health 不反向 import mind 层；draws/tiers 去重已被 docs/22 §6 vpe point2 裁决移出）。纪律是「同文性由测试断言防漂移」（mind-fence/mind-injector 断言在位）——维持现状，仅提醒：新增同类复制时必须配断言。
- **FZ 记录（只记不改）**：`lib/draws.js:124` catch「落到下面」属 FZ-2 validatePicks 函数体；`lib/settle-core.js` 全文件、`scheduler.js` settleOne/tick 相位段审读无违规（FZ-5 零 diff 主张与实读一致）。

### 2.3 审计零命中确认（正面结论，供评审对照）

- pet-bridge 三静默 / webhook 缺配置跳过 / mind 计量与注入全兜底——**逐个核对均有 ADR/拍板行号引用**（ADR-0007 §1-3 / docs/28 §9-R13 / FR-031），属设计拍板静默，豁免成立（§4 详表）。
- FZ-7 围栏零侵蚀：mind 层零 draws/render import（DAG 断言测试在位）；judgeNearMiss（draws.js:280-298）与 settleOne 对 judge 的消费均为零改本体。
- validate-draws/backfill/fetch-draws/extract/preprocess/factors/migrate/hygiene/gen-ui-logic/panel 九个模块审读零 P 项（干净面）。

---

## 3. 重复模式群（②条专项：五工作流批次产物交叉比对）

> 方法：按批次把 11-16~11-21 的 51 个 commit 归组，对每批新增模块做符号级交叉 grep（彩种白名单 / 常量 / 格式化 / 判定函数 / 微工具五类）。

### 群 A：彩种白名单与彩种特化配置（3D 批次 × 前置批次交叉遗漏 → P-2-1）

| 位置 | 形态 | 3D 批次是否收敛 |
| --- | --- | --- |
| usage.js:173 EMPTY_PACK_CHARS | per-game 表 | ✗（NaN 实证） |
| insight.js:34-35,185-187 ZONE_SIZE/SECOND_ZONE/四 SCALE | per-game 表 | ✗（NaN 实证） |
| ingest.js:154 games 白名单 | 硬编码数组 | ✗（3d 卡拒收） |
| backtest.js:95 register 白名单 | 硬编码数组 | ✗（3d 因子拒） |
| factorize.js:101 DSL 白名单 | 硬编码数组 | ✗（3d 拒收；proposal.js:31 注释明示同域且「如实不喂」——唯一有文档的一处） |
| health.js:90,113,148,177 | 硬编码数组 | ✗（3d 无健康面） |
| factors.js:101 内置六件 ×3 | 有意（3d 无内置因子） | 与 register 拒 3d 叠加后 3d 连卡片因子也不可能 |
| agenda.js:25 DEFAULT_TIER_BY_GAME / draws.js GAMES / config.js validateConfig / prompt.js / tiers.js | ✅ 已含 3d | 正面清单 |

**结论**：3D 批次（fa367ee→4f094c1）收敛面覆盖「彩种注册/判奖/播报/倒计时」，未覆盖「学习半环 + insight 数据面 + 健康面 + 成本估算」——这五处的硬编码白名单是五批次各自为政的直接产物（约定②违反的实锤样本）。收敛 = P-2-1 单点化。

### 群 B：对账流水线双实现（宿主批次 × CLI 历史面）→ P-2-2

scheduler.settleOne（4f094c1 批次内继续演进：+near-miss、+TF-17 body、+baseline 回填）vs koi.mjs settle（第二波定型后未跟批演进）——三处漂移已在 P-2-2 逐条列证。**koi.mjs:202「与调度器同款」注释 = 手工同步纪律失败的自我供词**（docs/22 P4-e 同型先例：CLI 装配漂移）。

### 群 C：批次各自引入的相似小工具（micro-utility 群）

| 工具形态 | 出现处 | 判定 |
| --- | --- | --- |
| 默认周预算 fallback `1_500_000` | 7 处（P-2-4） | 收敛 |
| budgetState/demotionFor 包装 | scheduler / koi.mjs（P-2-5） | 收敛（v0.2-A-D5 登记过的差异已扩大） |
| sv-SE 时刻内联 | 18 处（P-2-7，T-07 只覆盖了 lib 数据面四文件） | 收敛 |
| randSuffix | fspoll 权威 + cards.js:144 残留（P-3-1，已登记） | 收敛 |
| ISO 周一推导 | weekly.js:43 / health.js:33 两份 | 收敛 |
| 口径行文案 | backtest/ui-logic/koi.mjs 三处（P-2-9） | 断言门 |
| pad2 号码行 | 6 处（P-2-8） | 权威导出收敛 |
| readJson 本地复制 | monthly.js:290（P-2-12） | 收敛 |
| fnv1a / CAST_TIERS / uniqInts | 2 处 ×3（均 documented + 测试断言在位） | 记录性维持 |

### 群 D：判定函数重复（no-model / markRead）→ P-2-6 / P-2-13。

### 群 E：正面结论（各批次复用纪律做对的样本，供评审对照）

- T-06/T-07 下沉（fspoll/timeutil）被后续批次如实消费（factorize/advisory/ingest/orchestrator/narrate/proposal 全走 waitJsonFile 单点，参数显式）；
- validateTierPicks/randomTierPicks/judgeTier 单点被 scheduler/orchestrator/advisory/CLI 五面共用（FZ-2 零重实现承诺兑现）；
- narrate 三闸被 proposal.js 如实复刻为「三闸同款①②③④」（cap/开关/错峰/mind 门逐条对齐并注释引用）。

---

## 4. 空 catch 全量盘点（⑤条专项：42 处 catch {} + 4 处 .catch(()=>{}) 逐个归属）

> 判定口径：**设计拍板静默**（注释/ADR/拍板行号可引）= 豁免；**无设计的吞错误** = 违规列 P 项；best-effort 清理类单列（低危惯例，附建议）。

### 4.1 设计拍板静默（豁免，26 处）

| 处 | 依据 |
| --- | --- |
| pet-bridge.js:89,155（+ scheduler.js:584 双兜） | ADR-0007 §1-3「一律静默跳过并记一行日志」——旁路钩子永不抛/永不重试；155 处连 log 都再兜一层属旁路终防线，注释在位 |
| scheduler.js:210（ingest 未就绪按 0） | 行内注释声明降级语义（health 触发器③映射口径） |
| fspoll.js:30（还没写好） | 轮询等待语义本体（文件正在被原子写） |
| backfill.js:117,206（锁释放/心跳尽力） + ingest.js:247,293,307,313,382 同族 | 心跳失败=锁已被外部改写，静默让位正确（joblock.js:59-60 防御语义对齐）；缺日志归入 P-5-5 备注 |
| backfill.js consumeStopFlag（无旗标=正常态） | 旗标缺失是常态非错误 |
| cards.js:178-184 FTS 降级闸 / :218,334 ROLLBACK 尽力 | 头注释 §8.4「诚实降级，绝不静默」——降级面带 detail 文案（FTS_UNAVAILABLE_DETAIL） |
| joblock.js:69 尽力释放 | 释放失败锁靠 staleMs 兜底 |
| index.js:49（只读环境模板不落盘） | 注释「调度器里有默认值兜底」 |
| index.js:127,401,406,410-411,414 | route() 兜底 500 已把错误送达用户；console 包装层是防御宿主环境无 console |
| client.js:107,268,321,366,391,426,619（轮询下一轮再试）/ :936（状态不可得按启用）/ :178,184,185（mountPet 降级链） | MB-28/D-003 分级降级设计；mountPet catch 有返回值承载 error（不算吞）；D-003 注释在位 |
| mind/metering.js:116,128-132（H1 帧监听/H3 探测兜底） | FR-045 + 6669e6d 事故修复本体（catch 内有 log）——**设计拍板 + 事故回归测试双保险** |
| mind/injector.js:90-94,106 / orchestrator.js:158,222,245,341 / trimmer 注释级 | FR-031「注入失败永不阻塞出号」——catch 内有 log + note 如实 |
| narrate.js:88,111,116 / proposal.js:101,113,128,136 / weekly.js:237 / monthly.js:360 / advisory.js:79,102（rmSync 清卷） | 交卷文件清理 best-effort（主路径语义不依赖）；weekly/monthly 写盘失败有 log |
| draws.js:124 | **FZ-2 函数体内**——只登记不改（冻结纪律） |
| scheduler.js:451,481（结果文件清理） | rmSync force:true best-effort 惯例 |

### 4.2 违规吞错误（P 项，9 处）

| 处 | 归属 P 项 | 问题 |
| --- | --- | --- |
| io.js:12-14 readJson（本体逻辑） | P-5-1 | 坏 JSON=读取失败 伪装成 缺失 |
| config.js:77 readConfig | P-5-1 | 同上 |
| scheduler.js:996 writeConfigPatch | P-5-1 | 同上 + 写回覆盖坏文件 |
| scheduler.js:798 .catch(()=>{}) | P-5-2 | maybeAdvisory 前置段异常零日志 |
| index.js:297 .catch(()=>{}) | P-5-2 | 面板触发回拉的编排层异常零日志 |
| scheduler.js:215 usageWeeksOf | P-5-3 | 读取失败伪装成「无用量归档」 |
| index.js:382-387 /api/mind 六连 | P-5-3 | 读取失败伪装成「还没有记录」（cordis 事故同型：失败态→合法空值） |
| scheduler.js:155 onRepushDelivered saveState | P-5-6（low） | 红标清除写盘失败静默（下一轮补发会再触发，自愈面存在） |
| scheduler.js:942 lastError saveState / :1155 packChars | P-5-6（low） | 错误处理路径里的写盘再失败静默；dataPack 异常 → 成本估算静默退化 |

### 4.3 best-effort 清理惯例（不列 P 项，附一句注记）

`rmSync force:true` 族（advisory/factorize/ingest/orchestrator/scheduler/narrate/proposal）与 lock 释放族：对象是「本进程自己刚创建/刚持锁的资源」，约定⑤「清理属于创建资源或取得权限的那轮操作」语义内成立。可选改进：统一为 `catch { /* 清理尽力 */ }` 注释补齐（client.js:463、backfill.js:370 等无注释处与同类有注释处对齐——P-3 级风格，不单列）。

---

## 5. 长函数清单（③条：>80 行主函数逐一过 + 职责评估）

| 函数 | 位置 | 行数 | 职责评估与处置建议 |
| --- | --- | --- | --- |
| `tick` | scheduler.js:742-946 | 204 | **FZ-5 相位机所在——只记录不提案**。结构自评：五段带注释分节（出号/倒计时/对账/心跳/预算预警/复盘/pump/学习），业务顺序可读、失败尽早返回（guard 分支在前）；主要负担是职责数量（八段）而非深度嵌套。若未来动它，先按分节拆 helper（不动相位语义） |
| `runLoop`（backfill 主循环） | backfill.js:129-325 | 196 | 分节清晰（批首三查/组参/退避/校验入库/推进/收口），`for(;;)` + 三层嵌套（while offpeak → for attempt → try）最深 4 层——可读但有认知负担。收敛建议（非冻结区，纯重构）：批首三查抽 `batchGate()`、单批抓取抽 `fetchBatchWithBackoff()`。是否行为变更：否 |
| `processJob`（ingest 流水线） | ingest.js:218-384 | 166 | 编号步骤注释在位（0-6 段），业务顺序可读；分段状态机（cleaning/splitting/dedup/done）与守卫链交错的复杂度是业务本身的。建议与 P-2-6（no-model 复用）同批顺手收敛即可，不建议大拆 |
| `main`（CLI 分发器） | tools/koi.mjs:158-805 | 647 | 23 个 `if (cmd === …)` 平铺块——CLI 分发器的惯用形态，每块自包含 return；真正的问题是单文件 1,012 行且 settle/insight 块内嵌业务逻辑（P-2-2 的温床）。收敛建议：随 P-2-2 把 settle 块抽共享例程后，main 回归纯分发（每命令 <60 行） |
| `runPredict`（编排器） | mind/orchestrator.js:155-290 | 135 | 四级优先序判定→注入段→降档重跑循环→定稿校验，分节注释在位、优先级序与 §3.3 文档一一对应。定稿校验已拆 finalizeChair/judgeChair。维持现状，登记即可 |
| `settleOne` | scheduler.js:593-710 | 117 | **FZ-5——只记录不提案**；P-2-2 收敛后本函数成为共享例程的宿主侧消费点 |
| `runPredictFlow` | scheduler.js:371-483 | 112 | 编排分流 + single 路径 + 兜底 ×4（P-2-3）——抽兜底 helper 后预计 -30 行，主体结构（编号步骤）可读。是否行为变更：否 |
| `aggregate`（insight） | insight.js:381-476 | 95 | Markdown 装配线性段，无深嵌套；Markdown 行构造占 70%。可拆 `renderTransitionsTable()`，收益一般——登记不排批 |
| `validateConfig` | config.js:109-243 | 133 | 逐段字段校验的线性表（err() 累积式，无嵌套）——形态即校验规则清单本身，符合「一个判断一处」。维持现状 |
| `buildReport`（monthly） | monthly.js:208-288 | 80 | 边界值；token 视图段可抽 helper（readJsonUsage 就位后顺手）。登记 |
| `KoiSection` / `ConfigPanel` | client.js:574-702 / 454-572 | 128 / 118 | React 渲染组件——JSX 树形态，业务顺序自上而下可读；逻辑面已在 ui-logic 纯函数（生成链）。维持现状（client.js 是唯一 node 测不透的面，动了风险大于收益） |

---

## 6. 假绿排查（⑥条：桩形态与真宿主语义差距——cordis 事故同类）

> 事故基线：2026-11-21 03:58 M3 首部署——metering.js H3 探测 `ctx?.tokenMeter` 在 cordis 真宿主「未声明 inject 的服务属性取值即抛」，可选链防不住 getter 抛错；null/plain ctx 桩测不出该语义 → startKoiScheduler 构造期中止 → 生物钟全停 1.5min（docs/25 §S6、docs/33 §2.4 H3 行、commit 6669e6d）。排查目标 = 同类「桩形态 < 真宿主语义」盲区。

### 6-a 已收口（事故回归防线在位）

- `tests/mind-metering.test.mjs:156-165,211-213`：getter-throw 桩（Object.defineProperty get 抛「cannot get property … without inject」）复现 cordis 语义，容错 + 装配面不中止双断言——**同类盲区封堵的标准做法**。
- `tests/ui-equivalence.test.mjs`：ui-logic 内联副本全成员存在性 + 常量 deepEqual + 函数同夹具对照（docs/22 P1 的 `latest` 缺陷类盲区已由 T-02/T-12 生成链关闭）。

### 6-b 桩形态与真宿主差距的存量盲区（登记，非当前假绿）

- **B1**：`tests/market-scheduler.test.mjs:54-99` mkHarness 的 ctx **只有 sessionController**（无 `on`、无 `tokenMeter`）——宿主侧 metering 全走「三通道全败→path-b」分支被集成测试覆盖；「ctx.on 在位 + stream 帧」组合只有 mind-metering 单测覆盖，**集成面从未在 H1 在位形态下跑过**（若 scheduler 注入面与 metering 消费面之间的 sessionId 拼装漂移，单测测不出）。建议：mkHarness 增设 `{ hostEvents: true }` 开关形态（ctx.on 假实现 + koi-daily- 前缀帧），至少一条集成用例断言 recordStep 走 path-a。是否行为变更：否（纯测试）。
- **B2**：mkHarness 的 `sessionController.prompt` 是**无 AbortSignal、无会话隔离**的假会话——真宿主的 mode:'queue' 排队语义、prompt 并发约束未进测试面（现状 inFlight 锁在 scheduler 层兜住，风险登记不排批）。

### 6-c 本批实证的假绿两例（绿测下错误值/垃圾过闸）

- **实例 1（P-2-1 连带）**：3D 集成测试夹具 `default3dFetch` 的 `Math.min(count, 30)`（market-scheduler.test.mjs:29）使 3d history **恰好 30 条**——`insightBlock` 的 `INSIGHT_MIN_HISTORY=30` 门恰好放行（`30 < 30` 为 false）→ 相似检索激活 → 「距离 NaN」行进提示词；而测试断言（:517-523）只验正向在场字符串（「直选一注：三位数…」等），**不含「不得出现 NaN」负断言** → 464 绿下垃圾素材照发。这是 cordis 事故的语义变体：**桩/夹具把边界压在恰好激活的临界点，断言只验在场不验垃圾**。
- **实例 2（P-2-1 连带）**：`tests/market-status-shape.test.mjs:71` 对 costEstimate 只断言 `typeof === 'object'`——NaN 经 JSON.stringify 变 null 后形状门照常通过。形状快照门对「值域损坏」不设防（FZ-6 快照测试若只对字段名不做值型断言，同类皆可漏）。
- **修补建议（C5 批）**：①3d 夹具加负断言 `assert.ok(!p.includes('NaN'), '探索性素材段不得含 NaN（P-2-1 回归门）')` + 第二组夹具（history=29 与 100 各一，覆盖门两侧）；②market-status-shape 对 `costEstimate.weekly.predict/output/total` 补 `Number.isFinite` 断言。

### 6-d 排除项（核对后不属假绿）

- koi.mjs selftest goldenChecks / backtest gold：CLI 内嵌金样本与 tests/judge-golden 同源（golden-fixtures.js 单点）——非假绿，是双消费面设计（W2B-14 前提）。
- mind-fence 物理隔离 grep 断言：正向断言 mind 层零违禁符号，属结构门非行为桩。

---

## 7. 收敛批次建议（纯重构先 / 行为变更后 + 测试绿纪律）

> 每批 = 独立 commit（信息带批次号）+ 全量 464+ 全绿才进下一批 + 可单独回滚。C2/C3 属行为变更，进 Gate 前按裁决项走主人拍板。

| 批次 | 性质 | 内容（P 项映射） | 顺序理由 |
| --- | --- | --- | --- |
| **C1 测试防线**（先行，可与 C2 并行） | 纯测试 | §6-c 两例修补：3d NaN 负断言 + 边界双夹具；market-status-shape 补 costEstimate 数值断言；（可选）mkHarness hostEvents 形态一条（§6-B1） | 先立回归门，后续批次的 NaN 修复/收敛都有门可守 |
| **C2 3D 收敛缺口（缺陷面）** | 行为变更（缺陷回归） | P-2-1 的 NaN 面：EMPTY_PACK_CHARS/insight 尺度表补 3d（或「3d 未支持则整段省略+如实 note」的最小方案）——消除提示词 NaN 与 status null | 裁决-3 拍板后执行；功能面（register/factorize/ingest/health 放开 3d）单独子批，主人拍板是否本轮 |
| **C3 CLI settle 对齐** | 行为变更 | P-2-2：抽共享对账例程（settle-core 零改动），CLI 补 give-up/near-miss/body 三处 | 裁决-2 拍板后执行；CLI 面产物会变（放弃条目/事件正文），建议部署侧灰度一轮手工补账 |
| **C4 静默防线**（小步） | 行为变更（日志面） | P-5-1（readJson 损坏区分 + writeConfigPatch .corrupt 备份）、P-5-2、P-5-3、P-5-6 | 全部为「补日志/备份不改编排语义」；P-5-1 建议按裁决-4 补一页决策记录 |
| **C5 纯重构清扫** | 零行为 | P-2-3（兜底块×4）、P-2-4（周预算常量）、P-2-6（no-model 复用）、P-2-7（timeutil 覆盖组合根）、P-2-8（resultLine 权威导出）、P-2-11/12/14、P-3-1/2/3、P-2-13 | 单点搬迁类，依赖最浅；P-3-2（index 四处裸读配置）放最后并逐路由对照 FZ-6 形状快照 |
| **C5X 暂缓**（登记不动） | — | P-2-9（口径行断言门）、P-2-10、aggregate 拆分、monthly tokenView helper | 收益一般；待 C2-C5 落地后视余量 |

**不做清单（对照约定与既有裁决）**：
- FZ-1/FZ-2/FZ-5 冻结面内一律不提案（draws.js judge 族、settle-core 本体、settleOne/tick 相位段——本清单对它们只有记录）；
- draws/tiers uniqInts 去重、config/agenda fnv1a 去重、CAST_TIERS 三处同域常量合并——维持 docs/22 §6 vpe point2 裁决与层级约束（同文性由既有断言守）；
- 全量注释编号清洗——裁决-1 推荐「保留锦鲤惯例」，即便改口径也只对新增代码生效。

### 7.1 收敛批实施状态回填（2026-11-29 凌晨部署验收，部署会话实跑回填；本块非审计批产物）

| 批次 | 状态 | commit | 内容与测试增量 |
| --- | --- | --- | --- |
| C1 测试防线 | ✅ 已实施 | 4618c72（T2 携带） | 全彩种 × 全清单行为面 5 例负断言（usage 有限/insight 零 NaN/dataPack 降级/health 可达/豁免不外溢）；含于 T2 的 +9 内 |
| C2 3D 收敛缺口（缺陷面） | ✅ 已实施 | 34a1984（T1） | EMPTY_PACK_CHARS 补 '3d':800、insight 五表补 3d（ZONE_SIZE=3/SECOND_ZONE=null/SUM_SCALE=27/AC_SCALE=3/CONSEC_SCALE=2）、health 四循环改 GAME_ORDER 单点；**学习面零解锁**（backtest/factorize/ingest 三白名单只加豁免注释）。测试 +7（464→471） |
| C4 静默防线 | ✅ 已实施 | 13ff18a（T3） | §4.2 九处违规空 catch 补 [koi] 日志（P-5-1/2/3/6），降级与返回值口径逐位不变；readJson 损坏区分+.corrupt 备份仍留裁决项。测试 +4（480→484） |
| C3 CLI settle 对齐 | ⬜ 未实施 | — | 裁决-2 拍板后执行（**留 11-30**）；CLI 面产物会变（放弃条目/事件正文） |
| C5 纯重构清扫 | ⬜ 未实施 | — | P-2-3/4/6/7/8/11/12/14、P-3-1/2/3、P-2-13 单点搬迁批，待裁决批后按余量排 |

- **测试计数**：464（审计基线）→ 471（T1 +7）→ 480（T2 +9：注册表单一源断言 + C1 五例负断言）→ **484（当前）**。部署会话部署前全量实跑复验：`node --test "tests/*.test.mjs"`（Electron runtime v24.21.0 全路径，plugins/dsh-koi 目录）= **484 pass / 0 fail**（27.3s），只增不减。新增测试文件三：wc-c2-games-3d / wc-registry-single-source（注册表键集断言 + 豁免清单双向逼供：新枚举点无豁免登记即红、豁免悬空即红）/ wc-c4-silent-logs。
- **部署时刻**：2026-11-29 00:35:55 CST `systemctl restart dsh`（服务 ExecMainStartTimestamp 实读）。部署形态=**全量非增量**：先备份现役 `/opt/dsh-plugins/_backup/dsh-koi-{lib,tools}-20261129-0034`（lib 49 + tools 3 文件），再整目录 scp 52 文件覆盖；`sed -i 's/\r$//'` 全部 .js/.mjs（CR 残留 grep = 0）；抽五文件（index/scheduler/config/usage/koi.mjs）node --check 全过。
- **验收结论（真宿主实跑，非引用）**：① is-active=active，journal 双挂载两行在位：「锦鲤生物钟已启动（每 30s tick · 会话 koi-lottery · 出号 per-game predictAt · 对账 22:00 起 · 心跳 22:30）」+「锦鲤已挂载：设置 → 彩票 · 配置 /home/dsh/.dsh/koi.config.json…」（00:36:16，距 Started 21s 预挂载期，与 11-21 部署同型）；零启动失败。② web token 回读一致，经会话换取后 API 200。③ **T1 生效信号 = GET /dsh-koi/api/status 的 `costEstimate.weekly.predict = 6144`（typeof number、Number.isFinite=true，非 null 非 NaN）**，且 `perCall['3d'] = {input:90, output:150, total:240}` 全有限——§0.2 复现的 `costEstimate(3d auto) weekly.predict=NaN`（JSON null）在真宿主已消除，C1 负断言与 §6-c 实例 2 的值域损坏闭线。④ 启动后 40 分钟窗无出号/对账/倒计时作业（部署落在空窗，避开 17:00–22:30 敏感窗）。
- **裁决项留 11-30 标注**：裁决-1（注释编号口径，AI 推荐保留锦鲤惯例）/裁决-2（C3 收敛方向）/裁决-3（3D 学习面解锁边界——T1/T2 只登记豁免未解锁）/裁决-4（readJson 损坏区分，T3 只补日志未改行为）四项均待主人 2026-11-30 拍板；拍板前对应行为面零改动。

---

## 8. 零改动声明（审计只读的证明）

- **本批产物仅本文档一个文件**（docs/34-WeldControl审查与收敛清单.md）；未修改 plugins/ 下任何代码与测试；未触碰其他任何文档；未执行 git add/commit/push；未运行任何会改状态的命令（唯一实跑为：全量测试（node --test，只读执行）、git status（只读）、纯函数直调验证片段（零写盘零网络））。
- **git status 留证（本批结束时点）**：改动面 11 条**全部为本批开始前已存在**——`M docs/decisions/主人拍板记录.md` + 10 条 untracked（.zcode 任务书×3、Cshrap-zode-shoushu.md、_backup/、docs/25/28/30、plugins/dsh-bili-humanism/、开题答辩ppt/、桌宠调研/）；`plugins/dsh-koi/` 下**零改动记录**。本文件落盘后 git status 将新增 `?? docs/34-…` 一条，即本批全部痕迹。
- 测试基线 464 pass / 0 fail 为「只读验证」而非本批新增；本批零测试改动。

---

**审计人落款**：WeldControl 约定审计 subagent，2026-11-28。证据全部来自本会话逐文件实读（§0.1）与实跑（§0.2，命令与结果逐条在案）；3D 缺口五项经 node 直调复现实证（§0.2 第 3 行）；未验证项如实声明：未跑实机浏览器链路 / 未连服务器验证 cordis 真宿主 / 未执行任何部署侧验证（本批纪律为纯只读）。配套参照：docs/22（上轮审计与已收口项）、docs/decisions/主人拍板记录.md（裁决原文）。
