# Duel Pie · Yu-Gi-Oh! Tournament Deck Breakdown Generator

Turn deck counts from your local tournament into a **3600 × 2200 PNG pie chart**. Add your store name and logo, then share the results with players. Duel Pie runs offline in a browser on mobile or desktop.

[![Download Duel Pie V1 as a single HTML file](docs/download.svg)](https://github.com/Infernity670/duel-pie/releases/download/V1/duel-pie-V1.html)

**V1** · 15.6 MB · English / 中文 · No account required · [中文说明](#中文说明) · [Release notes](https://github.com/Infernity670/duel-pie/releases/tag/V1)

![Yu-Gi-Oh! deck breakdown for a sample 24-player local tournament, with eight decks and their player counts](docs/deck-breakdown.jpg)

*Sample event with 24 players and eight decks. The example uses custom geometric images. The public download includes no card artwork. You can export with plain fills or upload images you have permission to use.*

## Make your first chart

1. Open the [downloaded HTML](https://github.com/Infernity670/duel-pie/releases/download/V1/duel-pie-V1.html) in a browser that runs JavaScript in local files. Select **English** at the top right.
2. Choose **Paste list**, paste the line below and select **Replace list** to discard the sample entries.

   ```text
   Blue-Eyes 7, Branded 5, HERO 4, Yubel 3, K9 2, Labrynth, Tenpai, Sky Striker
   ```

3. Check that the total is **24**. Under **Event**, set your tournament name and date. Open **Store name & logo** to add your branding.
4. Select **Preview** on mobile, then **Export PNG**. To use plain fills, confirm the missing artwork prompt.

Use commas or line breaks between decks. A missing count means one player. Separate names and counts with a space, especially for names ending in digits. For example, `K9 2` means two K9 players.

### Used Duel Pie at your store?

[Share an optional store check-in](https://github.com/Infernity670/duel-pie/issues/new?template=store-usage.yml) if you made a chart with real tournament data. One report per store helps us count stores without tracking anything in the editor.

**GitHub sign-in is required for feedback. Your username and answers will be public.** A country or region, a store nickname and a confirmation are enough. Please keep player names, contact details, screenshots and backups private.

## FAQ

**Can I use English deck names without a card library?**

Yes. Enter names exactly as you want them printed. The 392-entry index mainly uses Chinese names and aliases. Switching languages changes the controls and fixed chart text, while keeping your deck and event names.

**How do I add artwork or adjust a crop?**

Tap a deck thumbnail to upload an image. Use **Set focal point** to choose what stays visible, or import your own [V1 library ZIP](#local-art-library). Automatic framing can miss faces in complex illustrations.

**How do I keep a large tournament chart readable?**

Use **Add to Others** for selected decks or **Group single entries** for all one-player decks. Others stays on the left. Enable **Large-print list** for a full breakdown, then **Export all** to save multiple PNGs in one ZIP.

**Why does my phone only show a file preview?**

A chat or file manager preview may block scripts. Save the HTML and open it in a browser that supports local HTML. If the file still opens as text or a static page, try another compatible browser or desktop.

**How do I move an event to another device?**

Use **History & backup** to download the event JSON and import it on the other device. Backups include manually uploaded deck images. Transfer the art library separately and set the store logo again. Browser storage can be cleared, so save a backup after each event.

## 中文说明

Duel Pie 是给卡店和赛事组织者使用的游戏王店赛卡组分布图生成器。支持手机和电脑，打开后可离线制作 **3600 × 2200 PNG**，无需注册。

[直接下载 V1 单文件版](https://github.com/Infernity670/duel-pie/releases/download/V1/duel-pie-V1.html) · [版本说明](https://github.com/Infernity670/duel-pie/releases/tag/V1)

1. 用能运行本地 HTML 脚本的浏览器打开文件。若聊天软件只能预览，请先保存到本机。
2. 点「批量粘贴」，输入下面这行，检查识别结果后点「替换名单」。

   ```text
   青眼 7，烙印 5，HERO 4，尤贝尔 3，K9 2，拉比林斯，天杯龙，闪刀姬
   ```

3. 确认总数为 **24**。在「赛事信息」中填写比赛名称和日期，可展开「店铺名称与 Logo」加入店标。
4. 公开版不含卡图。可直接确认使用色块导出，也可点击卡组缩略图上传有权使用的图片，点选焦点或导入自备图库。上方样图使用自制几何图案。
5. 卡组较多时，可合并数量为 1 的卡组到左侧 Others，或勾选「附大字名单」。在「图表预览」中导出单张 PNG 或全部分页 ZIP。

逗号和换行都能分隔条目，未写数量按 1 计，括号内备注不计数。含数字的英文名建议用空格明确数量，如 `K9 2`。混合卡组按最后一个已识别字段匹配。界面可随时切换中英文，输入的店名、比赛名和卡组名保留原文。

**自愿反馈**　如果你已用真实店赛数据制图，欢迎[登记一次店铺使用情况](https://github.com/Infernity670/duel-pie/issues/new?template=store-usage.yml)。提交需要登录 GitHub，用户名和反馈内容会公开。填写国家或地区、店铺代号并确认使用即可，无需真实店名、参赛名单或截图。

### 数据与备份

草稿、上传图、导入的图库和最近 30 场归档保存在当前浏览器的 IndexedDB。移动文件、清理浏览器或换设备可能导致记录不可用。请在「历史与备份」中下载本场 JSON。备份包含本场手动上传的图片，完整图库需另行导入。支持导入旧版赛事备份。店名与 Logo 在本机单独保存，不随赛事备份转移。

## Development · 本地开发

Open `index.html` or run `python -m http.server 8000 --bind 127.0.0.1` from the project root and visit [localhost](http://127.0.0.1:8000). If local font loading is blocked, use the standalone HTML build.

| Command | Purpose |
| --- | --- |
| `node --test tests/*.test.cjs` | Run the test suite with Node.js 22+ · 运行测试 |
| `python scripts/build.py` | Build the public HTML without card art · 生成公开版 |
| `python scripts/build.py --local` | Build a private HTML and `duel-pie-art-V1.zip` from local artwork · 生成本机含图版与图库 |

### Local art library

Supply images you can use at the exact paths in `catalog.json`. The 392 themes share 386 files. Run the local build above and import the ZIP from `dist/`. The importer checks known paths and formats before replacing the library. Keep art, event backups and generated builds out of public commits.

### 自备图库

按 `catalog.json` 中每项的 `image` 相对路径放入自己有权使用的图片。392 个主题共享 386 个文件。文件名、格式和相对路径需匹配，SVG 仅接受限定的内嵌 JPEG 格式，详见 `library.js`。运行上述本地打包命令，在 `dist/` 取得 ZIP。导入只读取预期路径，校验通过后替换本机图库。请勿提交 `art/`、`dist/`、赛事备份或含卡图的样张。

### 代码导览

- `core.js` 负责录入、统计与分区，`chart.js` 负责构图、明细分页和输出。
- `app.js` 管理界面、历史和导出，`library.js` 校验本地图库。
- `catalog.json` 与 `catalog.js` 分别供工具和浏览器读取，更新时需保持一致。匹配逻辑位于 `catalog-tools.js`。
- `face.js` 在设备本地检测候选焦点，`export-font.js` 加载统一导出字体。

## License · 许可

[MIT](LICENSE) for the original code. See [third-party notices](NOTICE.md) for fonts, libraries and trademarks. Duel Pie is an unofficial community tool and is not affiliated with KONAMI.

本项目原创代码采用 MIT 许可。卡图、商标和第三方组件遵循各自授权。
