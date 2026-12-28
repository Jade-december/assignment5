# 游园惊梦 · 个人简历与作品集

陈玉瑶的个人网站（期末个人网站作业）：推门入园，沿回廊入挂轴廊、宫灯阵、月池三室，浏览简历与九件作品。

线上地址：https://jade-december.github.io/assignment5/

## 本地预览

```
python serve.py . 8788
```

然后打开 http://127.0.0.1:8788/index.html （推荐 Chrome / Edge）。也可以直接双击 `index.html` 打开。

## 目录

- `index.html`：游园主入口（三室以 srcdoc iframe 载入，首屏加载页预建）。
- `js/main.js`：回廊、入园动画、房间切换与缓存；`world.js` / `lanterns.js` 场景与宫灯。
- `js/scrollhall.js`、`js/theatre.js`、`js/pond7.js`：挂轴廊、宫灯阵、月池三室。
- `js/journal.js`、`js/catalog.js`：《园中游记》随身书册与九件作品目录。
- `assets/`：贴图与网格数据（`textures/`、`meshes/`）。
- `works/`：作品详情页、截图与视频。
- `简历与作品.html`：不进游园、直接看简历与作品列表的快捷页。
- `Jadeite.html`：单文件整站备份。

## 部署

GitHub Pages，`main` 分支根目录，`.nojekyll` 关闭 Jekyll 处理。
