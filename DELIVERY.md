# 冬日情书 · 交付与发布说明

## 1. 项目与交付入口

- 交付仓库：<https://github.com/Am1ya520/snowletter-for-you>
- 正式访问地址：<https://am1ya520.github.io/snowletter-for-you/>
- 同站低动画入口：<https://am1ya520.github.io/snowletter-for-you/?lite=1>
- 发布方式：GitHub Pages，从 `master` 分支的根目录 `/(root)` 发布。
- 项目来源：fork 自 [local-host-8080/love-confession](https://github.com/local-host-8080/love-confession)，保留其 [MIT 许可证与原版权声明](LICENSE)。

正式地址已完成 GitHub Pages 发布及线上访问验证，发布证据见第 7 节。低动画入口与正式入口使用同一站点、同一托管服务，不是独立备用域名。

## 2. 完整代码与文件布局

### 下载完整代码

1. 打开 [交付仓库](https://github.com/Am1ya520/snowletter-for-you)。
2. 在文件列表上方的分支下拉框中选择 **master**。
3. 点击绿色 **Code** 按钮。
4. 在 **Local** 页签点击 **Download ZIP**。
5. 解压整个 ZIP 后保留目录结构，不要只取首页文件。

也可以直接下载 [master 分支完整 ZIP](https://github.com/Am1ya520/snowletter-for-you/archive/refs/heads/master.zip)，或使用 Git：

```bash
git clone --branch master https://github.com/Am1ya520/snowletter-for-you.git
cd snowletter-for-you
```

页面交付结构与职责如下；功能是否通过实际运行检查，见第 7 节，不以文件存在代替验收。

| 路径 | 职责 |
| --- | --- |
| [index.html](index.html) | 根入口、情书内容、启封入口与音乐控制 |
| [styles.css](styles.css) | 冬日视觉、响应式布局、动效与低动画样式 |
| [app.js](app.js) | 冬树与爱心绘制、启封交互、音乐状态与低动画模式 |
| [demo/02/js/love.js](demo/02/js/love.js) | 原项目的 `Heart` / `Branch` 图形原语来源 |
| [assets/snowfall.wav](assets/snowfall.wav) | 本地原创生成旋律的 WAV 文件；保留供检查与重新生成使用 |
| [make_audio.py](make_audio.py) | 原创旋律生成脚本，用于重新生成 WAV |
| [test-audio.cjs](test-audio.cjs) | 音乐状态回归测试 |
| [LICENSE](LICENSE) | 原项目 MIT 许可证及版权声明 |
| [DELIVERY.md](DELIVERY.md) | 本交付说明、部署步骤、验证记录与故障处理 |

使用完整代码重新分发时，保留 MIT 许可证及原版权声明。原仓库的演示页面和历史资源与新首页分开：新首页的音乐资源为本地原创生成旋律，不以旧演示音频作为新首页音乐来源。

## 3. GitHub Pages 发布：逐个按钮操作

### 3.1 发布前准备

确认最新交付文件已经上传到 **Am1ya520/snowletter-for-you** 的 **master** 分支，而不是仅保存在电脑上。打开仓库文件列表，确认根目录直接有 [index.html](index.html)，而非再套一层解压目录；其引用的样式、脚本、音频与图形原语也必须一并上传。

### 3.2 设置 Pages

1. 登录有仓库管理权限的 GitHub 账号，进入 [仓库](https://github.com/Am1ya520/snowletter-for-you)。
2. 点击仓库顶部的 **Settings**。窄屏下若顶部未显示，先展开顶部的 **…** 菜单寻找 **Settings**。
3. 在左侧导航的 **Code and automation** 分组点击 **Pages**。
4. 在 **Build and deployment** 区域找到 **Source** 下拉框。
5. 将 **Source** 选为 **Deploy from a branch**，不要选为 **GitHub Actions**。
6. 在 **Branch** 区域，第一个下拉框选择 **master**。
7. 第二个目录下拉框选择 **/(root)**，不要选择 **/docs**。
8. 点击右侧 **Save**。

按钮路径汇总：**Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: master / (root) → Save**。

### 3.3 确认部署及 HTTPS

1. 保存后等待 GitHub Pages 完成构建与发布；首次发布可能需要几分钟，不能仅凭点击 **Save** 就认定已经上线。
2. 打开仓库顶部 **Actions**，查看 **pages build and deployment** 对应最新提交的任务。展开失败的任务查看日志；成功后回到 **Settings → Pages**。
3. 在 Pages 顶部查看站点发布状态，点击 **Visit site**，确认打开的是 <https://am1ya520.github.io/snowletter-for-you/>。
4. 在同一 Pages 页面找到 **Enforce HTTPS**，确认处于勾选状态。GitHub 提供的 `github.io` 默认域名通常已强制使用 HTTPS；若该项已勾选且不可取消，无需重复操作。
5. 若 HTTPS 选项暂时不可用，先等待站点发布与证书准备完成再刷新该设置页。首次交付不需要填写 **Custom domain**，也不要为了启用 HTTPS 随意填入未配置的域名。
6. 分别用 HTTPS 打开标准入口与 `?lite=1` 入口，检查首页资源是否成功、是否存在 404 或混合内容问题，并验证内嵌音频可播放；当前音乐不产生独立音频文件请求。
7. 若看到旧页面，先确认 **master** 上已包含最新文件、Pages 发布任务对应最新提交，再用无痕窗口或刷新页面检查缓存。

后续更新只需将修改上传到同一 **master** 分支。已有 Pages 配置无需每次重设，但仍需等最新一次部署成功后再分享。

## 4. 页面体验与实现约定

### 冬日情书

页面以冬树、爱心和信件为核心。树枝与爱心使用原 [love.js](demo/02/js/love.js) 的 `Heart` / `Branch` 图形原语形成，而不是将“引用原文件”当作已经复用了图形逻辑。启封入口展开情书；手机竖屏应能阅读正文、触达启封与音乐控制，不依赖鼠标悬停。

### 音乐与微信内置浏览器

- 音乐是本地原创生成的旋律：16000 Hz、单声道、16 秒，WAV 文件大小 512044 字节。最终 [index.html](index.html) 内嵌 `data:audio/wav`，播放不再单独请求音频文件，也不依赖第三方音乐接口或外部播放器。
- [snowfall.wav](assets/snowfall.wav) 保留为可再生成的音频文件；使用 [make_audio.py](make_audio.py) 重新生成。若改动旋律，需同时更新首页内嵌的音频内容，单独替换 WAV 不会改变已内嵌的播放版本。
- 监听 **WeixinJSBridgeReady**，在微信桥接就绪时自动尝试播放。自动尝试可能被设备、系统或浏览器策略阻止，不能等同于所有设备均可自动出声。
- 点击“启封”提供一次用户手势播放机会；音乐按钮提供明确的手动播放、暂停入口。
- 用户主动暂停后，后续桥接就绪事件、启封动作或自动播放尝试不能擅自重新打开音乐。只有用户再次明确点击播放，才恢复播放。
- 播放按钮状态应与实际播放结果一致。若自动播放失败，仍能正常阅读信件并手动开启音乐。

### 同站低动画模式

打开 [低动画入口](https://am1ya520.github.io/snowletter-for-you/?lite=1) 使用静态、低动画呈现。此模式用于减少持续动画负担，保留情书阅读和必要交互。它不是独立部署，也不能绕过同一域名的网络不可达问题。

## 5. 候选项目与取舍

以下 stars 与许可信息为本次选型时已核实的快照（2026-12-20），不是持续更新的排行榜。

| 候选 | stars 快照 | 许可信息 | 本次使用范围 |
| --- | ---: | --- | --- |
| [local-host-8080/love-confession](https://github.com/local-host-8080/love-confession) | 80 | MIT | 作为 fork 基础，并复用原演示的 `Heart` / `Branch` 图形原语；保留许可与版权声明 |
| [loveeating233/letter](https://github.com/loveeating233/letter) | 23 | GPL-3.0 | 作为候选比较，不将其代码混入本次 MIT 交付 |
| [shrimp19/snowletter](https://github.com/shrimp19/snowletter) | 1 | 未声明许可 | 仅作视觉参考，不复制其代码或资源 |

stars 只是选型背景，实际选择同时考虑许可证、可复用图形逻辑、静态托管难度与移动端体验。未声明许可不代表可以自由复制。

## 6. 分享与 Plan B

### 正常分享

将 <https://am1ya520.github.io/snowletter-for-you/> 直接发给收件人。若微信或 QQ 内置浏览器静音，先点击启封，再使用音乐按钮；仍无声时检查媒体音量，并通过右上角菜单选择在系统浏览器中打开。避免把 GitHub 仓库文件页面或本地磁盘地址当成作品地址分享。

### Plan B：按故障类型处理

1. **页面能打开，但动画卡顿或设备性能较低**：改发同站 [低动画链接](https://am1ya520.github.io/snowletter-for-you/?lite=1)，保留信件内容并减少动画。
2. **页面能打开，但内置浏览器限制音乐或跳转**：在微信/QQ 中通过右上角菜单尝试系统浏览器；以手动音乐按钮为播放入口，不反复触发自动播放。
3. **整个 GitHub Pages 域名无法访问或连接不稳定**：同站 `?lite=1` 不能解决域名不可达。可以将同一完整静态目录迁移到 Cloudflare Pages、Netlify 等静态托管服务，或自己的 HTTPS 静态站点；是否可用应由收件人实际网络验证。
4. **需要迁移托管**：选择支持静态目录发布的服务，将根目录作为发布目录，无需服务端和构建命令；确保相对路径资源随站点部署。取得新 HTTPS 地址后，检查首页、样式、脚本、音频和 `?lite=1`，再替换分享链接。若使用自有域名，另行完成 DNS、域名绑定及 HTTPS 配置。

本交付不将任何候选托管服务或备用域名表述为“已部署”。只有新站点实际部署成功并完成访问验证后，才把该地址登记为可用备用入口。

## 7. 自检与验证记录

状态口径：**已核实**表示已有明确文件或选型证据；**已验证**表示已有下表所述环境中的运行结果；**待验证**表示尚未记录该项运行结果；**真机待测**表示必须在实际手机及对应 App 内确认。以下运行结果由本次交付验证记录汇总，桌面浏览器和窄屏模拟均不能代替 Android/iOS 微信/QQ 真机结果，也不代表已实际听辨所有设备的扬声器输出。

| 检查项 | 当前记录 | 验收动作与通过标准 |
| --- | --- | --- |
| 原项目许可与版权 | 已核实：[LICENSE](LICENSE) 为 MIT，含原版权声明 | 分发时保留该文件与声明 |
| 图形原语来源 | 已验证：保留并调用原 [love.js](demo/02/js/love.js) 的 `Heart` / `Branch`，线上冬树和爱心正常绘制 | 检查最终代码实际使用 `Heart` / `Branch`，并观察冬树与爱心绘制 |
| 根入口与内嵌音频 | 已验证：线上首页可操作，内嵌音频 `readyState=4` | 页面与音频已加载；独立资源 404 的完整网络审计未在此记录 |
| 正常启封体验 | 已验证：线上点击启封后信件可见 | 覆盖本次浏览器运行，不替代真机交互检查 |
| 音乐播放与暂停 | 已验证：线上音频 `currentTime=13.388`、`paused=false`；可主动暂停 | 证明媒体进入播放状态，不等同于手机扬声器实听通过 |
| 主动暂停后的状态保持 | 已验证：暂停后触发 `WeixinJSBridgeReady`，仍为 `paused=true` | 此处为浏览器事件模拟；真实微信桥接行为仍需真机确认 |
| 音频状态回归 | 已验证：`node test-audio.cjs`，8/8 通过 | [测试文件](test-audio.cjs) 覆盖的状态逻辑检查，不替代设备媒体策略检查 |
| `?lite=1` 低动画 | 已验证：线上独立打开，body.lite 生效，信件直接可见；无持续降雪动画 | 检查同站链接正常打开、无持续高负担动画，正文与必要交互可用 |
| 桌面与窄屏布局 | 已验证：1249 CSS 像素桌面及窄屏模拟无横向溢出 | 窄屏工具会自行调整视口，故不将设定值表述为稳定实际尺寸；不代表真机通过 |
| GitHub Pages 部署 | 已验证：状态 `built`；[部署任务 50584839756](https://github.com/Am1ya520/snowletter-for-you/actions/runs/50584839756) 成功，对应提交 [9a61969](https://github.com/Am1ya520/snowletter-for-you/commit/9a61969) | 此处记录已验证版本；后续提交需查看对应新任务 |
| HTTPS | 已验证：Pages 返回 `https_enforced=true`，正式 HTTPS 地址可访问 | 完整混合内容审计尚未单独记录 |
| Android 微信内置浏览器 | 真机待测 | 记录机型、系统与微信版本；检查桥接播放、启封、暂停保持、布局及低动画 |
| iOS 微信内置浏览器 | 真机待测 | 记录机型、系统与微信版本；检查桥接播放、启封、暂停保持、布局及低动画 |
| Android QQ 内置浏览器 | 真机待测 | 记录机型、系统与 QQ 版本；检查启封手势、音乐按钮、暂停保持、布局及低动画 |
| iOS QQ 内置浏览器 | 真机待测 | 记录机型、系统与 QQ 版本；检查启封手势、音乐按钮、暂停保持、布局及低动画 |

本次浏览器截图证据保存在仓库上一级工作区：[桌面截图](../snowletter-desktop.png)、[窄屏模拟截图](../snowletter-mobile.png)。这两张截图是本地验收附件，不属于已部署网站；在线仓库不提供对应附件链接。

真机记录应分别写明：标准入口是否打开、自动尝试是否出声、点击启封后是否出声、音乐按钮是否可用、主动暂停是否保持、低动画入口是否可读。自动播放被系统阻止但手动入口可用，应如实分项记录，不能写成“全平台自动播放通过”。
