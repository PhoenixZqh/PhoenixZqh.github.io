# 不死鸟一飞 · Phoenix

夜空蓝铠 × 凤凰焰主题的技术博客，托管于 GitHub Pages。

**线上地址**：<https://phoenixzqh.github.io/>

## 写新文章

1. 在 `posts-src/<分类>/` 下新建 `YYYY-MM-DD-标题.md`（分类目录名就是文章的分类，没有就建一个）：

   ````markdown
   ---
   layout:     post
   title:      文章标题
   subtitle:   可选副标题
   date:       2026-01-01
   author:     phoenixZ
   catalog:    true
   tags:
       - 标签1
       - 标签2
   ---

   正文用 markdown 写……
   ````

2. 文章里的图片放到 `assets/img/`（或 `assets/pic/`），markdown 里写 `![说明](assets/img/xxx.png)`
3. 重建数据：

   ```bash
   python3 tools/build_posts.py
   ```

4. 本地预览（可选）：

   ```bash
   python3 -m http.server 8000
   # 浏览器打开 http://127.0.0.1:8000
   ```

5. 提交推送，GitHub Pages 自动发布：

   ```bash
   git add -A && git commit -m "新增文章：标题" && git push
   ```

## 目录说明

| 路径 | 作用 |
| --- | --- |
| `index.html` | 站点本体（凤凰主题单页 + 阅读弹层） |
| `posts.js` | 由脚本生成的文章数据（勿手改） |
| `posts-src/` | markdown 原稿（按分类分目录） |
| `tools/build_posts.py` | posts-src → posts.js 重建脚本 |
| `assets/img/` `assets/pic/` | 文章图片 |
| `assets/avatar-circle.png` 等 | 头像与图标（一辉） |

## 特性

- 26 篇文章按 front-matter 的 `tags` **自动生成标签云**，点标签即过滤；按 `posts-src` 一级目录**自动分类**
- 全文阅读弹层：表格 / 代码块 / 图片自适应暗色主题
- 数学公式以原文展示（`$$…$$`），后续可接 KaTeX
- 纯静态零依赖，明文托管（无需访问码）
