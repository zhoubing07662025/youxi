# agent.md — 黄金矿工项目协作说明

这份文档写给后续接手项目的开发者或 AI Agent。开始改代码前先读这里，改完后按「完成标准」逐项检查。

## 项目目标

这是一个打开浏览器就能玩的双主题《黄金矿工》小游戏。主页展示明亮的 3D 动画电影质感场景和「开始挖矿」按钮；用户开始游戏后，页面切换到暗色霓虹赛博朋克界面。

核心体验：

- 主页：柔软天空、体积光影、圆润矿工、立体矿场、金块和宝石、玻璃质感卡片、立体糖果按钮。
- 游戏页：紫黑底色、青/粉/黄霓虹、切角 HUD、扫描线、远景都市、行星、网格矿层、机械矿工和发光矿物。
- 个人主页：展示真实昵称、头像、等级、游戏统计与成就徽章，并根据入口自动使用明亮档案卡或霓虹终端主题。
- 操作：首页按钮、空格、方向键下、鼠标点击、触屏按钮都能完成对应操作。
- 节奏：空钩快速回收；抓住重物时明显变慢。
- 成长：共 6 关，时间逐关缩短，目标逐关提高，矿物更丰富。

## 技术与约束

- 只用原生 `HTML + CSS + JavaScript`，不引入构建工具和第三方依赖。
- 主页主视觉是 `index.html` 内的原创分层 SVG，使用渐变、阴影、模糊和 3D 透视；不依赖外部位图。
- 游戏画面全部由 Canvas 2D 路径、渐变、描边、阴影和文字绘制，不依赖外部图片、字体或网络请求。
- 宝藏图鉴独立放在 `treasure.js` 与 `treasure.css`，通过自定义事件和 `game.js` 解耦，便于后续合并其他功能分支。
- Canvas 元素尺寸为 `960 × 540`，游戏逻辑坐标固定为 `480 × 270`。`RENDER_SCALE = canvas.width / W`，每帧通过 `setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0)` 放大。
- 主页和游戏页共用同一套 DOM，通过 `document.body.dataset.mode` 的 `home` / `game` 值切换整套 CSS 主题。
- 个人主页独立在 `profile.js` / `profile.css` 中；游戏与个人主页通过 `goldrush:*` 自定义事件通信，不直接暴露 `game.js` 的私有状态。
- 音效由 Web Audio API 现场合成，不能因为浏览器不支持音频而中断游戏。
- 修改后要保证直接打开 `index.html` 或通过本地静态服务器访问都能运行。
- 不要提交密钥、凭证、个人路径或机器相关信息。

## 文件职责

| 文件 | 职责 |
| --- | --- |
| `index.html` | 3D 主页、内联 SVG 插画、游戏页面、HUD、Canvas、弹层和控制按钮 |
| `styles.css` | 明亮 3D 动画主页、赛博朋克游戏主题、响应式布局、按钮状态和动画 |
| `game.js` | 首页切换、游戏状态、关卡生成、物理、碰撞、计分、音效、Canvas 绘制和输入处理 |
| `treasure.js` | 9 种宝藏数据、SVG 图标、发现进度、图鉴渲染、快捷键和 `localStorage` 持久化 |
| `treasure.css` | 图鉴弹层、卡片、锁定态、主题适配、发现提示和移动端样式 |
| `profile.css` | 个人主页在 3D 主页与赛博游戏下的双主题样式、响应式布局和确认弹层 |
| `profile.js` | 个人资料编辑、头像切换、真实统计同步、等级、徽章、localStorage 持久化和清空确认 |
| `README.md` | 面向玩家与开发者的运行说明 |
| `agent.md` | 项目协作说明、实现约定和验收清单 |

## 页面与首页流程

- `#homeScreen` 是初始可见的首页；`#gameScreen` 初始带有 `hidden`；`<body data-mode="home">`。
- `#homeStartButton` 调用 `startNewGame()`：隐藏首页、显示游戏页，并把 `body.dataset.mode` 切到 `game`。
- `#homeLearnButton` 平滑滚动到 `#homeHowTo` 并短暂高亮。
- 首页点击顶部「玩法」也会定位并高亮三步说明。
- 游戏页顶部 `#homeButton` 调用 `goHome()`：清空本轮状态、恢复第 1 关初始数据、切回 `home` 主题并返回首页。
- 首页按 `空格` 或 `Enter` 且焦点不在按钮上时，会触发 `#homeStartButton`。
- 顶部 `#profileButton` 可以从首页或游戏页打开 `#profileScreen`。进入时隐藏当前视图，但保留 `body.dataset.mode`，所以从首页进入是明亮版、从游戏进入是霓虹版。
- 从正在进行的游戏打开个人主页会先触发暂停；返回后保留暂停状态。`profile.js` 在捕获阶段拦截快捷键，避免个人主页中的按键误操作后台游戏。

## 个人主页与统计

- 本地存储键是 `gold-rush-profile-v1`，内容包含 `nickname`、`avatar` 与 `stats`。
- `stats` 包含：`gamesPlayed`、`levelsCleared`、`wins`、`failures`、`bestLevel`、`bestRunScore`、`lifetimeCoins`、`diamonds`、`tnt`、`collectedItems`。
- `profile.js` 监听三个游戏事件：
  - `goldrush:game-start`：开始新的一局时增加已玩局数；
  - `goldrush:item-collected`：实际抓到物品后增加累计金币、收集数、钻石/炸药计数，并更新单局最高奖金；
  - `goldrush:level-finished`：结算时更新通过关卡、最高到达、失败次数和完整通关次数。
- `emitGameEvent()` 存在于 `game.js`，在无 `CustomEvent` 的测试环境中会安全跳过。
- 等级由累计挖矿金币计算，每 600 金币提升一级；称号会结合通关次数和累计金币变化。
- 六枚徽章均由真实统计实时推导，不单独保存“已解锁”布尔值，清空统计后徽章会正确恢复锁定。
- 清空资料会重置昵称、头像和全部统计，必须通过 `#profileResetDialog` 二次确认。

## 宝藏图鉴

- 图鉴入口有两个：顶部导航的 `#treasureButton` 和首页的 `#homeTreasureButton`；按 `T` 也可打开或关闭。
- 图鉴包含固定 9 种物品，顺序与 `treasure.js` 的 `TREASURES` 一致。
- `collectCaught()` 在成功结算后派发 `goldminer:collect`，`treasure.js` 监听并记录 `detail.type`。
- 已发现 ID 以数组保存到 `localStorage` 的 `gold-miner-treasure-catalog-v1`；重复收集不会重复计数。
- 未发现卡片只显示类型剪影、锁和未知档案，不显示名称、描述和数值。
- 图鉴打开时派发 `goldminer:treasure-open`；若游戏正在进行，`game.js` 会暂停并记录 `resumeAfterTreasure`。关闭时派发 `goldminer:treasure-close` 并恢复计时。
- 图鉴弹层跟随 `body[data-mode]`：从 3D 首页打开时是明亮玻璃卡片，从赛博游戏页打开时是霓虹终端卡片。

## 游戏架构

`game.js` 使用一个立即执行函数封装私有状态，只通过 DOM 元素和事件与页面交互。

### 主要状态

- `mode`：`home`、`playing`、`paused`、`help`、`levelClear`、`gameOver`、`win`。只有 `playing` 会更新计时和钩爪。
- `level`：当前关卡，1–6。
- `levelScore`：当前关卡已获得的金币。
- `totalScore`：本轮累计奖金。
- `scoreAtLevelStart`：进入本关时的累计奖金；重试本关时恢复到这个值。
- `objects`：当前关卡尚未被挖走的物体。
- `rope`：`{ state, len, angle, phase, caught }`，是钩爪的唯一状态来源。
- `particles`、`floaters`、`screenShake`：只负责反馈效果，不参与计分判定。

### 钩爪状态机

```text
swing ──放钩──▶ extend ──碰到物体──▶ retract（带货物）──▶ swing
                     └─到达边界──▶ retract（空钩）────▶ swing
```

- `swing`：`angle = sin(phase) × MAX_ANGLE`，摆动中心是 `ANCHOR_X / ANCHOR_Y`。
- `extend`：沿当前 `angle` 直线伸长，速度固定为 `EXTEND_SPEED`，只在伸长阶段检测碰撞。
- `retract`：空钩速度固定；带货物时速度为 `max(36, 128 / weight)`。
- 回收距离降到 `SWING_RADIUS` 时调用 `collectCaught()` 结算，再切回 `swing`。
- 定时结束会立即结算关卡，没来得及收回的货物不计分。这是有意保留的经典规则。

### 关卡与物体

关卡配置集中在 `LEVELS`，每个关卡包含 `target`、`time` 和各类物体数量。

| 类型 | 分数 | 重量 | 说明 |
| --- | ---: | ---: | --- |
| `goldS` | 55 | 0.90 | 小金块 |
| `goldM` | 95 | 1.35 | 中金块 |
| `goldL` | 155 | 2.05 | 大金块，回收明显慢 |
| `diamond` | 320 | 0.78 | 最值钱、很轻 |
| `rockS` | 15 | 1.55 | 小石头 |
| `rockL` | 25 | 2.35 | 大石头，主要作为障碍和负反馈 |
| `bone` | 10 | 0.68 | 轻但几乎不值钱 |
| `bag` | 40–220 | 1.00 | 神秘袋，价值在生成关卡时确定 |
| `tnt` | 160 | 1.12 | 高分并触发粒子爆发与震屏 |

`generateObjects(levelIndex)` 使用固定种子的 `mulberry32`，所以同一关每次重试的矿物布局一致。生成位置满足两条约束：

1. 在钩爪最大摆角的可达扇形范围内；
2. 与已有物体尽量保留 `radius + radius + 5` 的间距。

新增物体类型时，要同时修改：`OBJECT_TYPES`、`LEVELS`、`drawObject()` 的类型分支、对应的 `drawCyberXxx()` 绘制函数、`collectCaught()` 粒子颜色，以及文档。

## 绘制约定

游戏画面每帧绘制顺序固定为：

1. 紫黑渐变的赛博天空、数字星点、环状行星、远景都市和霓虹地平线；
2. 深色地下矿层、透视网格、电路裂纹、数据碎屑和能量地表线；
3. 未被抓走的发光矿物；
4. 青色激光绳、霓虹钩爪和被抓货物；
5. 带护目镜、橙红工装、安全帽和赛博卷线器的矿工；
6. 发光粒子、得分飘字、扫描线和左右霓虹边线。

常用绘图函数：

- `strokeCurrentPath()`：统一填色并添加青色或指定颜色的霓虹描边。
- `traceRoundedRect()`：圆角矩形路径。
- `drawInkCircle()`：名字保留，实际用于霓虹圆形组件。
- `drawPixelLine()`：名字保留，实际绘制带轻微弯曲和发光效果的激光绳或钩爪线段。
- `drawCyberGold()`、`drawCyberDiamond()`、`drawCyberRock()`、`drawCyberBone()`、`drawCyberBag()`、`drawCyberTnt()`：各类赛博矿物。
- `drawCyberOverlay()`：全屏扫描线和左右霓虹边线。

绘制时注意：

- 游戏 Canvas 的主题是赛博朋克，不要继续使用手绘纸本、像素方块或白底插画。
- 主色统一为 `CYAN = #00efff`、`MAGENTA = #ff2bd6`、`VIOLET = #9068ff`、`NEON_YELLOW = #ffd84a`、`NEON_RED = #ff486b`。
- Canvas 逻辑坐标始终是 `480 × 270`，不要按实际 `960 × 540` 写坐标。
- `ctx.shadowBlur` 用完后要恢复为 0，避免后续绘制意外继承发光。
- 主页 3D 风格由 HTML/CSS/SVG 负责；Canvas 只负责游戏画面和弹层背景。

## UI 与交互约定

- 主页是高亮日光、玻璃卡片和 3D 景深；游戏页是紫黑霓虹、切角面板和扫描线，两套样式通过 `body[data-mode]` 明确隔离。
- 游戏内弹层复用 `#overlay`，文案由 `renderOverlay(kind)` 控制。
- `hidden` 属性必须真正隐藏元素，`styles.css` 顶层有 `[hidden] { display: none !important; }`，不要删。
- 空格和 `ArrowDown` 放钩；`P`、`Esc` 暂停或继续；`M` 开关音效。
- Canvas `pointerdown` 和 `#launchButton` 都调用 `launchHook()`，不要复制玩法逻辑。
- 页面隐藏时自动暂停，避免切到后台还消耗倒计时。
- 手机宽度下首页改单栏，HUD 变成两行，游戏控制按钮在窄屏时上下排列。
- 图鉴弹层使用 `100dvh` 限制高度，卡片网格内部滚动，页脚按钮固定；打开时给 `body` 添加 `treasure-open` 禁止背景滚动。

## 修改流程

1. 先确认改动属于 3D 主页、赛博游戏 UI 还是 Canvas 绘制层。
2. 调数值时优先改常量或 `LEVELS`，不要把数字散落到多个函数里。
3. 新增交互时让按钮和键盘调用同一个动作函数。
4. 改完执行 `node --check game.js`、`node --check treasure.js` 和 `node --check profile.js`。
5. 用本地静态服务器打开游戏，至少检查首页、进行中、暂停、过关和失败状态。
6. 同时看桌面宽屏和约 `390px` 宽的手机视图。
7. 最后检查是否同步更新 `README.md` 和本文件。

本地运行：

```bash
python3 -m http.server 8000
```

然后打开 `http://localhost:8000`。项目没有构建步骤。

## 完成标准

- [ ] `node --check game.js` 和 `node --check profile.js` 均通过，控制台无报错。
- [ ] 首次打开只显示 3D 动画风格主页，游戏区域保持隐藏。
- [ ] 主页矿工具有体积光影，卡片有清晰景深，标题和「开始挖矿」按钮在桌面与手机上完整可见。
- [ ] 点击「开始挖矿」后，页面背景、导航、HUD、按钮和 Canvas 全部切换为赛博朋克风格。
- [ ] 游戏画布包含霓虹行星、远景都市、网格矿层、机械矿工、发光矿石和激光钩爪。
- [ ] 游戏页有返回首页按钮，返回后再次开始会恢复完整初始状态。
- [ ] 顶部「档案」按钮在首页和游戏页都能打开个人主页；从游戏进入会先暂停，返回后仍保持暂停。
- [ ] 个人主页的昵称、四个头像、等级进度、六项真实统计和六枚徽章完整可见。
- [ ] 实际开始游戏和抓取物品后，已玩局数、累计金币、收集数、最高奖金等数据会实时更新。
- [ ] 刷新页面后，个人资料与统计仍从 localStorage 恢复。
- [ ] 清空资料必须二次确认，确认后昵称、头像、统计和徽章全部恢复初始状态。
- [ ] 个人主页在首页入口下是明亮 3D 风格，在游戏入口下是霓虹终端风格，手机宽度下没有横向溢出。
- [ ] 空格、方向键下、鼠标点击、触屏放钩按钮都能触发一次放钩。
- [ ] 钩爪回收前重复输入不会二次放钩。
- [ ] 抓到不同重量物体时，回收速度有明显差别。
- [ ] 暂停、帮助和页面隐藏会冻结倒计时；继续后恢复。
- [ ] 重试本关会恢复进入本关前的累计奖金。
- [ ] 首页、游戏中和弹层在 `390px` 宽度下没有横向溢出，按钮可点击。
- [ ] 无外部网络依赖，断网时仍可完整游玩。
- [ ] 图鉴在首页和游戏页都能打开，显示 9 张卡片和“已发现 X / 9”进度。
- [ ] 未发现卡片不显示名称和描述；实际收集后对应卡片解锁并出现新发现提示。
- [ ] 刷新页面后已发现记录仍从 `localStorage` 恢复，重复收集不会增加计数。
- [ ] 游戏中打开图鉴会暂停倒计时，关闭后恢复；`T` 和 `Esc` 快捷键正常。

## 容易踩的坑

- `#homeScreen` 和 `#gameScreen` 通过 `hidden` 切换；替换主页插画时要保留 `.home-art-wrap` 和 `.home-hero` 的闭合标签。
- `body.dataset.mode` 必须与页面显隐一起切换，否则会出现 3D 主页配霓虹导航或霓虹游戏配亮色背景的混搭。
- `canvas.width` 是实际渲染宽度 `960`，`W` 是逻辑宽度 `480`；碰撞和绘制坐标都使用 `W / H`。
- Canvas 每帧在 `render()` 里重新设置缩放矩阵，不要在初始化之后假设变换矩阵会一直保留。
- `goHome()` 必须重置 `totalScore`、`runStats` 和关卡数据，否则再次开始会继承上一轮成绩。
- `retryLevel()` 必须先恢复 `totalScore` 和 `runStats`，再调用 `setupLevel()`。
- 游戏统计必须通过 `goldrush:*` 事件传递，不要从 `profile.js` 直接读取或修改 `game.js` 的闭包变量。
- 打开个人主页前必须仅在游戏真正进行时点击暂停按钮，避免在已暂停状态下误触“继续”。
- 个人主页的 `keydown` 监听使用捕获阶段和 `stopImmediatePropagation()`；移除它会导致 `P`、`Space`、`Escape` 误操作后台游戏。
- `profile.js` 使用 `try/catch` 包裹 localStorage 读写；不要移除，隐私模式下仍需允许本次页面会话正常使用。
- 带货物回收时不要立刻把物体标记为 `collected`，要等钩尖回到锚点附近再结算。
- 不要在渲染函数里修改游戏状态；`render()` 只负责画图，状态变化留在 `update()` 和动作函数中。
- 图鉴是独立模块，不要直接在 `treasure.js` 中修改游戏计时或关卡状态；暂停/恢复统一通过 `goldminer:treasure-open` 与 `goldminer:treasure-close` 事件完成。
- `treasure-grid` 必须保持 `align-content: start`、`grid-auto-rows: max-content` 和 `min-height: 0`，否则固定弹层高度会压缩并裁掉卡片底部信息。
