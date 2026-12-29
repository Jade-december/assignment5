# 交接说明 · 游园惊梦

> 给下一位接手的人或 AI：读完这一份就能知道项目现在在哪、东西在哪、怎么改、怎么查。

## 1. 当前状态

- 线上地址：https://jade-december.github.io/assignment5/ （仓库 `Jade-december/assignment5`，`main` 分支根目录，GitHub Pages，`.nojekyll`）。
- 页面已完成并实测：加载页月相与三室预建 → 推门入园 → 回廊漫游 → 挂轴廊 / 灯阵 / 月池三室 → 随身书册《园中游记》→ 作品弹层与九件作品 → 简历 PDF 与快捷页 → 环境音 → 周目与游园印。
- 最近一轮重点：修复「进房卡半开、房间画面变糊、回廊失焦、缓存房间被裁」，改为加载页预建 + 房间等待 / 重建 + 看门狗 + 退房归还焦点。
- 已知代价：首次打开需在加载页等 20—30 秒（三室着色器首次编译），之后进房秒开。

## 2. 文件地图

| 路径 | 作用 | 什么时候动它 |
| --- | --- | --- |
| `index.html` | 唯一入口：加载页、HUD、场景导航、作品弹层外壳、三室 srcdoc 模板与样式 | 改界面结构或房间模板 |
| `js/main.js` | 状态机：加载 / 入园 / 回廊控制 / 场景切换 / 房间 iframe 缓存、等待与重建 / 工作弹层 / 快捷键 | 改流程与控制逻辑 |
| `js/world.js` | 园林与回廊的世界构建、镜头与行走 | 改场景与镜头 |
| `js/lanterns.js` | 宫灯（灯笼摆动、位置、点亮） | 改灯阵外观 |
| `js/scrollhall.js` | 挂轴廊房间：加载长卷、移动与阅读 | 改挂轴廊 |
| `js/theatre.js` | 灯阵房间（脚本名 theatre）：加载宫灯阵 | 改灯阵房间 |
| `js/pond7.js` | 月池房间：水面、月亮、小船、信笺 | 改月池 |
| `js/moon-loader.js` | 加载页月相动画（8 相） | 改加载页 |
| `js/journal.js` | 《园中游记》书册：封面 / 页面 / 翻页 / 周目 / 印记 | 改书册交互与文案 |
| `js/catalog.js` | 作品数据（`entries`）与分组（`projects`）、封面画布 | 增删改作品、文案、链接 |
| `js/audio.js` | WebAudio 合成风 / 水 / 铃环境音 | 改声音 |
| `css/style.css` | 园林界面、HUD、弹层、书册外框 | 改样式 |
| `css/journal.css` | 书册内页样式 | 改书册样式 |
| `css/portfolio.css` | 作品卡片 / 简历视图样式（书册与快捷页共用） | 改作品卡样式 |
| `assets/textures/` `assets/meshes/` | 贴图与网格数据（美术资产，只读） | 不要改 |
| `vendor/three.min.js` | Three.js r152（全局 `THREE`） | 不要随意升级 |
| `works/` | 站内作品页（`stations.html`、`stage.html`、`film.html`、`pet.html`）与图片、视频 | 更新作品素材 |
| `samples/` | 书册纸纹样例 | 一般不动 |
| `简历与作品.html` | 不进园林，直接展示简历与九件作品的快捷页（由 `catalog.js` 渲染） | 改快捷页 |
| `陈玉瑶-个人简历.pdf` | 单页简历 | 更新简历 |
| `Jadeite.html` | 旧版博客单文件备份（站内入口已改为线上博客 `assignment2/songs/`） | 可保留或日后删除 |
| `serve.py` `nginx.conf` `_headers` | 本地预览与托管缓存配置 | 一般不动 |
| `Brief.md` `PRD.md` `Plan.md` `Design.md` `Skills.md` `Agent.md` `Handoff.md` `README.md` | 项目文档 | 行为变化时同步更新 |

## 3. 关键机制（改之前必须知道）

1. **首屏预建**：加载页出现时 `startPrewarm()` 调用三室的 `prepare()`，在 `#pondRoom` 里为每室创建隐藏 iframe（srcdoc 取自 `index.html` 中 `data-page` / `data-scroll` / `data-theatre` 属性），等三室都就绪后才离开加载页。回廊帧率阶梯只降不升。
2. **房间缓存与重建**：`openPond(point)` 先等目标房间就绪（轮询 90 ms），未就绪则等待；若房间失败，会先移除其它房间的 iframe 释放 WebGL 上下文，再重建一次；仍失败则回廊提示「加载失败，请重新进入」。每间房有 30 秒看门狗，超时自动移除，下次进入重建。
3. **跨场景穿行**：`cross` 内有 15 秒兜底；到点未就绪就退出房间回廊，不会卡死。
4. **焦点归还**：离开房间时必须把键盘焦点移出隐藏的 iframe，否则回廊 `W` / 方向键失灵（`inert` 与 `document.activeElement` 处理在 `leavePond` 中）。
5. **iframe 定位**：缓存 iframe 必须 `position:absolute; inset:0` 重叠，不能按文档流堆叠，否则第 2、3 个房间会被裁掉看不见。
6. **书册状态**：保存在 `localStorage`，键 `garden:journal:v2`，字段 `owned / mode / page / seals / traces / read / filmLeaf`。清站点数据会丢失。
7. **书册快捷键**：`B` 展阅 / 收存，`H` 回廊，`←` `→` 翻页，`Esc` 退出大图 / 收起；`Shift + 1/2/0` 切周目；房间 / 回廊 `E` 开门、灯、舟、月。

## 4. 常见修改

### 改作品（最常用）

只改 `js/catalog.js`：

```js
['key','标题','角色 / 类型','一句说明','链接或 works/xxx.html 或 video 或留空']
```

- 封面图放 `works/<key>.jpg`；视频作品把 `works/<key>.mp4` 与首帧 `works/<key>1.jpg` 放好，条目第 5 项写 `video`。
- 分组在 `projects` 数组（人间 / 浮生 / 造物 / 入戏 / 化蝶 / 壶中天地），决定书册页序。
- 改完递增 `index.html` 中 `js/catalog.js?v=N`（快捷页 `简历与作品.html` 的版本号也一并递增）。

### 改文案 / 简历

- 简历信息与作品文字：`js/catalog.js`、`js/journal.js`。
- 三室里的文字：在 `index.html` 内联模板（srcdoc，注意 HTML 实体）或对应 `js/*.js`。
- 简历 PDF：替换 `陈玉瑶-个人简历.pdf`，书册里的简历图来自 `assets/textures/resume-pdf.png`（如 PDF 改了需同步替换该图）。

### 改样式或脚本后

递增 `index.html` 里对应的 `?v=` 数字，避免浏览器与 GitHub Pages 缓存旧文件。

### 加一间房（进阶）

1. 在 `index.html` 的 `#pondRoom` 上加一个 `data-xxx` srcdoc 模板（结构照现有三室，必须有 `#view` 画布与 `window.pondReady()` 调用）。
2. `js/main.js` 里 `rooms` 表增加一项 `{ prepare(), open(), ... }`，接进 `buildFrame` / `openPond` / `leavePond` 的 key 表。
3. 新房间脚本仿 `js/scrollhall.js`：`window.pondReady()` 就绪通知、`frameElement.pause()` 暂停、`leavePond` 返回。

## 5. 本地预览与发布

```
# 本地
cd assignment5
python serve.py . 8788
# 打开 http://127.0.0.1:8788/index.html （Chrome / Edge，开启硬件加速）

# 发布
git add -A
git commit -m "说明改了什么"
git push
# 约 1—2 分钟线上生效：https://jade-december.github.io/assignment5/
```

- 线上复核请带版本或强刷（Ctrl+F5）；GitHub Pages 默认缓存 10 分钟。
- 若 git 走 HTTPS 报证书吊销检查失败，推送前加 `GIT_SSL_NO_VERIFY=1`。

## 6. 已知限制与排查表

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| 首次打开加载页久（20—30 秒） | 三室着色器首次编译，正常 | 等待或空格 / 回车跳过；机器越慢越久 |
| 进房后停在半开门 / 只有门 | 房间未就绪或脚本失败 | 查看控制台；等待与重建逻辑会再试一次，仍失败回廊提示重进 |
| 回廊按键失灵 | 焦点仍在隐藏 iframe | 确认 `leavePond` 已把焦点移出 iframe |
| 画面变糊 | 渲染比例被降低 | 确认挂轴廊 / 灯阵 `adaptRes(){}` 固定清晰度，月池下限 0.8 |
| 灯阵 / 月池画面被裁或空白 | iframe 未重叠定位，或合成器未出帧 | 确认 iframe `position:absolute; inset:0`；用带窗口的真实浏览器复核 |
| 手机端无法前进 | 触控事件未绑定 | 检查 `pointer` 事件与上滑前进判定 |
| 书册进度丢失 | 清了站点数据或换了域名 | 正常现象，记录在 `localStorage` |

## 7. 验收自测（交付前跑一遍）

1. 无痕窗口打开线上链接 → 等加载页结束 → 推门入园。
2. 回廊：`W` 前进、拖拽环视、`R` 回正；三扇门各进一次，确认画面清晰、可按 `W` 移动、`Esc` 回廊后按键仍有效。
3. 书册：入口左侧拾书，`B` 展阅，翻到「个人资料」下载 PDF，进入「完整简历 · 九件作品」逐个点开链接。
4. 灯阵：点开一盏灯，`←` `→` 翻盏，`Esc` 收起；月池：点船走到信笺，核对邮箱与博客链接。
5. 手机视口（390×844）：无横向滚动，能入园、进房、看作品。
6. 控制台只有 favicon 404 一类可接受报错。
