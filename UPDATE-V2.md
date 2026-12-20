# 寄你一场雪 · 双页版本部署与自检

## 文件级部署清单

解压源码包后，以包含首页的目录为站点根目录原样部署。不需要构建或安装依赖。

| 文件 | 用途 |
| --- | --- |
| [index.html](index.html) | 冬夜首页、第一封信正文、内嵌音乐、彩蛋入口 |
| [styles.css](styles.css) | 原有雪夜首页、信纸与手机布局 |
| [envelope.css](envelope.css) | 蜡封、翻盖、抽纸铺平和切页遮罩 |
| [app.js](app.js) | 首页与音乐、拆信、跳转、返回直接展开 |
| [demo/02/js/love.js](demo/02/js/love.js) | 原有雪树、爱心图形依赖；保持原目录 |
| [letter2.html](letter2.html) | 第二封信与返回入口 |
| [letter2.css](letter2.css) | 黑场文字、微抖/呼吸/错位、暖色结尾 |
| [letter2.js](letter2.js) | 单向时间轴、会话幂等与恢复逻辑 |
| [LICENSE](LICENSE) | 保留原项目 MIT 许可及版权声明 |

[assets/snowfall.wav](assets/snowfall.wav) 和 [make_audio.py](make_audio.py) 为音乐源文件与生成工具，线上播放不单独下载 WAV。[test-audio.cjs](test-audio.cjs) 和 [test-letter2.cjs](test-letter2.cjs) 为本地自检，无须作为网站资源部署。

## 发布

- GitHub Pages 当前配置：`master` → `/(root)`；本版同步到 `main`，不切换现有发布源。独立部署时，分支可任选一个，但 Pages 必须指向实际上传的分支与正确根目录。
- [第一封信](https://am1ya520.github.io/snowletter-for-you/) · [轻量入口](https://am1ya520.github.io/snowletter-for-you/?lite=1) · [第二封信](https://am1ya520.github.io/snowletter-for-you/letter2.html)。开启 Enforce HTTPS；页面只请求同站相对路径资源，音乐与蜡封音效不走第三方服务。
- 本地：在根目录运行 `python -m http.server 8765`，浏览 `http://localhost:8765/`。

## 自检清单

1. 桌面和窄屏：点「拆开这封信」，先见蜡封裂开，再见翻盖，最后看信纸抽出并铺平；遮罩退出后正文立即在视口内，可以收起并重开。
2. 音频被系统阻止、手动关闭音乐或进入轻量模式时，正文仍能读。轻量版跳过拆信和切页动效。
3. 新标签页会话从信纸末尾点「不要点开」，单次黑色过渡后到第二页。第一幕约 15 秒，纯黑底、白红文字逐字加速循环，无图片；紧接着文字 0.2 秒清空，黑场静默 1.5 秒，背景用 2 秒转暖。
4. 留在第二页直到两句文字和返回按钮出现；恐怖文字的节点和动效应已经移除。返回按钮落到已展开的第一封信，轻量入口的回链保留轻量模式。
5. 第二页进入后台超过 24 秒再回来，应直接呈现结尾；同标签页刷新或复访也应直达结尾（会话存储可用时）。要重测首次体验，请用新的无痕会话。
6. 微信和 QQ 各用一台真实手机打开正式链接，重复 1–5；重点看正文是否落在视口、音频不可用时能否阅读、以及从后台回到暖色结尾。
7. 自动测试：`node test-audio.cjs` 和 `node --test test-letter2.cjs`。
