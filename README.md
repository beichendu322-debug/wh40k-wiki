# 战锤40k 中文维基词典

基于 **维基百科（白/黑/蓝标准参考风格）× 剑桥词典（导引词释义与引证视图）** 架构重构的纯静态战锤40k中文设定资料库，零服务器成本，支持 GitHub Pages 自动部署。

- **在线访问**：<https://beichendu322-debug.github.io/wh40k-wiki/>
- **姊妹维基**：[崩坏3 中文维基词典](https://beichendu322-debug.github.io/honkai3-index/)

## 主要特性

- **标准维基首页与精简顶栏**：去除臃肿顶部标签，采用单行顶栏 + 可折叠左侧导航与本页目录（TOC）。
- **层级分类目录（`/categories`）**：统一将 `人类帝国（军种与机构 / 忠诚军团）`、`混沌（混沌诸神 / 叛变军团）`、`被抹除军团` 与 `异形种族` 归入 `势力与组织` 树下，另有 `历史与事件`、`装备与载具` 与 `维基考据与维护`。
- **双视图条目页**：
  - **维基条目视图**：右浮动信息框（含 20 张原体立绘）、`[[wikilink]]` 站内互链、参考资料脚注、可折叠导航框、链入页面与底部分类条。
  - **词典释义视图（Cambridge Dictionary 风格）**：按导引词（Guideword）与时期列出核心定义、可折叠出处例证与关联词表（Smart Vocabulary）。
- **中英文实时联想搜索**：编译期生成搜索索引，浏览器端毫秒级中英文/别名检索。
- **零服务器维护工作流**：所有词条以干净的 Markdown + YAML 文件存放在 `content/`；本地运行 `npm run dev` 自动解锁浏览器内编辑器直接写回 `content/**/*.md`，推送 `main` 后由 GitHub Actions 自动构建发布到 GitHub Pages。

## 本地开发与编辑

```bash
npm install
npm run dev      # 启动本地开发预览（http://localhost:5173）并解锁本地词条编辑器
npm test         # 运行分类、迁移与搜索单元测试
npm run build    # 生成 GitHub Pages 静态产物（dist/）
```

> 原始单文件数据保存在 `legacy/data.js`，可随时通过 `npm run migrate` 重新生成 `content/`。

## 说明

非官方同人整理。Warhammer 40,000 及相关名称归 Games Workshop 所有；文字为概述，不含官方原文与官方图片。原体立绘为本仓库作者的同人创作。
