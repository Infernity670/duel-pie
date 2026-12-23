# Duel Pie · V1

面向卡店与游戏王赛事组织者的卡组分布图编辑器。粘贴报名名单，检查代表卡和数量，导出 **3600 × 2200 横版 PNG**。在「赛事信息」展开「店铺名称与 Logo」，可添加自己的店名和标志。默认导出图不带店铺标志。支持手机和电脑，运行时无需后端或在线查卡。

[下载 V1 单文件版](https://github.com/Infernity670/duel-pie/releases/tag/V1) · [开源许可](LICENSE) · [第三方资源](NOTICE.md)

## 中文 / English

点击右上角 **English / 中文** 切换界面和导出图的固定文字。浏览器会记住偏好，输入的店名、赛事名和卡组名会保留原文。

Duel Pie is an offline Yu-Gi-Oh! tournament chart editor for local game stores. Download the HTML file from [V1](https://github.com/Infernity670/duel-pie/releases/tag/V1), open it in a browser, and select **English**. Set your store name and logo under Event. Paste a list such as \`Blue-Eyes 2, Branded 3, Sky Striker\`. Upload your own art or import a local library ZIP. Preview and export a 3600 × 2200 PNG. The catalog uses Chinese names and aliases. The public download contains no card artwork.

## 第一次使用

1. 在 Releases 下载 `duel-pie-V1.html`，用支持本地 HTML 脚本的浏览器打开。聊天软件内置预览可能无法运行脚本。
2. 点击「批量粘贴」，试试下面这行。确认合并结果，选择替换示例数据或追加。

   ```text
   耀圣3，光与暗3（烙印1，小丑2），霍普2，杀手旋律2，K9魔术师，闪刀姬 2份，烙印×3
   ```

3. 公开版提供 392 个卡组及构筑主题的索引，**不含游戏王卡图**。可点击卡组旁的图标逐张上传，或点「导入本机图库」选择自己的 V1 图库 ZIP。未配图时仍可使用色块导出。
4. 点选图片焦点或使用自动构图。根据需要勾选 Others，或一键合并数量为 1 的卡组。Others 固定在左侧，可替换图片。
5. 在「图表预览」中点图放大。卡组较多时可启用编号、附大字名单，保存当前页或打包全部 PNG。

逗号和换行均可分隔条目，未写数量按 1 计，括号内备注不计数。含数字的英文名建议用空格明确数量，如 `K9 2`。混合卡组优先采用最后一个识别到的系列。自动焦点对机械、多人或非人形图可能不准确，可手动点选覆盖。

## 数据与备份

草稿、上传图、导入的图库和最近 30 场归档保存在当前浏览器的 IndexedDB。移动文件、清理浏览器或换设备可能导致记录不可用。请定期在「历史与备份」中下载本场 JSON。备份会包含本场手动上传的图片，完整图库需另行导入。支持导入旧版赛事备份。店名与 Logo 在本机单独保存，不随赛事备份转移。

## 本地开发

直接打开 `index.html` 或在项目目录运行 `python -m http.server 8000 --bind 127.0.0.1`，浏览器访问 `http://127.0.0.1:8000`。如本地文件模式限制字体加载，请使用打包后的单文件。

| 命令 | 用途 |
| --- | --- |
| `node --test tests/*.test.cjs` | 运行测试，推荐 Node.js 22 或更新版本 |
| `python scripts/build.py` | 使用 Python 3 标准库生成公开单文件，始终排除卡图 |
| `python scripts/build.py --local` | 从本机 art 目录生成含图单文件和可导入的 duel-pie-art-V1.zip |

### 自备图库

按 `catalog.json` 中每项的 `image` 相对路径放入自己有权使用的图片。392 个主题共享 386 个文件。文件名、格式和相对路径需匹配，SVG 仅接受限定的内嵌 JPEG 格式，详见 `library.js`。运行上述本地打包命令，在 `dist/` 取得 ZIP。导入只读取预期路径，校验通过后替换本机图库。请勿提交 `art/`、`dist/`、赛事备份或含卡图的样张。

### 代码导览

- `core.js` 负责录入、统计与分区，`chart.js` 负责构图、明细分页和输出。
- `app.js` 管理界面、历史和导出，`library.js` 校验本地图库。
- `catalog.json` 与 `catalog.js` 分别供工具和浏览器读取，更新时需保持一致。匹配逻辑位于 `catalog-tools.js`。
- `face.js` 在设备本地检测候选焦点，`export-font.js` 加载统一导出字体。

本项目采用 MIT 许可。卡图、商标和第三方组件遵循各自授权。
