# vendor/tyme4ts-1.5.6.min.mjs

## 来源

- 包：`tyme4ts`
- 版本：`1.5.6`
- 许可证：MIT（见 `LICENSE-tyme4ts`）
- 上游：<https://github.com/6tail/tyme4ts>
- 浏览器入口：上游 `dist/lib/index.mjs`，经 esbuild 压缩为单文件 ESM。

## 生成命令

在临时构建目录（例如 `/tmp/zyg-build`）中：

```bash
npm install tyme4ts@1.5.6 esbuild@0.24.0
npx esbuild@0.24.0 node_modules/tyme4ts/dist/lib/index.mjs \
  --format=esm --minify --target=es2017 \
  --outfile=assets/apps/fortune/vendor/tyme4ts-1.5.6.min.mjs
```

输出文件首行补充 `/*! tyme4ts v1.5.6 | MIT License */` 注释头。

## 为什么不用 index.cjs.js

`index.cjs.js` 为 UMD/CJS 产物，以普通 `<script>` 加载会污染全局并覆盖 `window.Element` / `window.Event`。本项目只使用上述 ESM 压缩文件，所有 `engine/*.js` 与页面入口均为 ESM。

## 本地预览

ESM 不支持 `file://` 直接打开，请在仓库根目录运行：

```bash
python3 -m http.server 8080
```

然后访问 `http://127.0.0.1:8080/assets/apps/fortune/index.html`。
