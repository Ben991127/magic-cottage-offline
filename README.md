# 魔法小屋 · 单机版

魔法小屋是给魔术爱好者用的离线笔记和排练工具，支持安卓和 Windows。作者为超加飞。

## 下载单机版 v0.23

[![安卓下载 APK](art/download-android.svg)](https://github.com/Ben991127/magic-cottage-offline/releases/download/v0.23/MagicCottage-Offline-v0.23.apk)
[![Windows 下载 EXE](art/download-windows.svg)](https://github.com/Ben991127/magic-cottage-offline/releases/download/v0.23/MagicCottage-Offline-v0.23-Windows.exe)

[下载完整 ZIP（含安卓、Windows 和中文说明）](https://github.com/Ben991127/magic-cottage-offline/releases/download/v0.23/MagicCottage-Offline-v0.23.zip) · [查看本版更新说明](https://github.com/Ben991127/magic-cottage-offline/releases/tag/v0.23) · [查看所有版本](https://github.com/Ben991127/magic-cottage-offline/releases)

- **安卓 8 及以上**　下载 APK 后打开文件，按手机提示安装。
- **64 位 Windows**　双击 EXE 即可使用，无需安装 Python。浏览器打开后，请保留启动窗口。

无需登录。笔记保存在当前设备，换机或卸载前请先导出备份。

## v0.23 更新说明 · 七位魔术师来小屋做客了

这次给魔法小屋新增了 **七位魔术师、17 个互动节目和 117 段随机闲聊**。他们有时来表演，有时只想喝杯咖啡，聊聊手上的一副牌。打开 **设置 → 访客簿**，就能看看今天谁在，也可以点「邀请」直接去见他。

### 一楼 · 酒馆

- **Dai Vernon** 在吧台摆好了三只铜杯。指一只杯子，猜猜球在哪儿。你还可以亲手摊开《胜利者》里那副正反交错的牌，或安静地看完六环默演《银环交响曲》。
- **Ed Marlo** 坐在咖啡桌旁。他负责切牌，你来翻开四张 A。想看仔细点，还可以请他演示 Tilt 和 Dribble Pass，落牌时由你喊停。
- **René Lavand** 面前只有一只咖啡杯和三颗面包球。第三颗放进口袋，还是弹到地上？由你决定。看《油与水》时，还可以请他再慢一点。

### 二楼 · 杂物间

- **Juan Tamariz** 带来了一辆会找牌的小红车。轻轻推它一下，看看它在哪儿刹车。玩《任意牌，任意位置》时，牌和数字都由你选。
- **Alex Elmsley** 正在窗边数牌。在《四张牌的魔术》里找出 Joker，翻动《Dazzle》中间那张牌，再在《双掌之间》里亲手画一颗星，请红围巾小兔帮忙保管一张牌。

### 三楼 · 藏书阁

- **Max Maven** 邀你在《B’Wave》里想一位皇后。你也可以抛一枚想象中的硬币，或加入五个人的黑球游戏，看看谁藏着那颗黑球。
- **Arturo de Ascanio** 请你在绿绒桌边看住一张黑桃皇后。翻牌、按牌，再看看《坐不住的皇后》还在不在原来的位置。

### 看完一场，还能做什么

- 打开 **访客簿 → 纪念册**，可以重演看过的节目，不影响下一次见面。集齐七位访客后，别忘了和大家拍张合影。
- 二楼的 **莫妮卡牌序机** 随时可以练习正反向、邻牌和限时抽考。Juan 在场时，还能请他出题。
- 在 **访客簿 → 对话设置** 里调整对白速度、逐字提示音和自动来访。访客进度、对话设置和牌序练习记录都会随备份一起保存。

节目参考了魔术师的公开演出和著作。中文台词、闲聊与小屋情节经过改编或原创。

## 在小屋里可以做什么

- **木桌**可以记录魔术的效果、方法、作者和来源，支持分类、搜索和批量导入。
- **酒馆吧台**可以安排节目顺序、写台词，并在时间轴上编排配乐。
- **藏书阁**可以添加本地书籍，保存阅读进度和笔记。

## 从源码运行

安装 Python 3.11 或更高版本后，在仓库根目录执行下面的命令。直接运行源码只需 Python 标准库。

```powershell
python desktop/cottage.py
```

浏览器会打开 [本机小屋](http://127.0.0.1:8766/index.html)。使用时保留启动窗口，退出时关闭网页和启动窗口。请一直使用同一个浏览器和用户配置。换浏览器、切换地址或使用无痕窗口时，可能看不到之前的存档。

## 带走自己的资料

在「设置 → 备份与恢复」导出 `.mcbak`，在另一台设备上选择「从文件恢复」。恢复会替换接收端的资料，两份记录不会自动合并。换机、卸载、清除网站数据前，先导出并妥善保管备份。备份文件没有加密，请勿提交到仓库。详见[使用说明](使用说明.txt)。

## 从源码打包

安卓和 Windows 共用 [app](app/) 里的 HTML、CSS、JavaScript 和静态资源。新增或移除网页文件时，同步更新 [assets.txt](assets.txt)，每行一个相对 `app/` 的文件路径。构建结果写入 `dist/`。

| 目标 | 环境 | 在仓库根目录执行 |
| --- | --- | --- |
| Windows EXE | Windows、PowerShell、Python 和 PyInstaller | `python -m pip install pyinstaller`，再运行 `.\desktop\build.ps1` |
| 安卓调试 APK | Windows、PowerShell、Python、JDK 17、Android SDK Platform 36 和 Build Tools 36.0.0 | 设置 `ANDROID_HOME` 后运行 `.\android\build-offline.ps1`，或用 `-Sdk` 指定 SDK 路径 |

安卓支持 Android 8 及以上版本，不申请联网权限。首次构建会在本地生成调试密钥。自行编译的 APK 与发布包的签名不同，无法直接覆盖安装。换包前请导出存档。

## 验证

```powershell
python desktop/cottage.py --test
python -m unittest discover -s tests -p test_desktop.py
```

第一条命令使用临时端口逐个验证网页资源。第二条命令检查端口被占用及释放后的启动行为。安卓构建脚本会自动验证 APK 的文件、签名、对齐和联网权限。

## 第三方资源

[PDF.js](app/vendor/pdfjs-LICENSE.txt)、[JSZip](app/vendor/jszip-LICENSE.txt) 和 [tslib](app/vendor/tslib-LICENSE.txt) 的许可随源码提供。英文分类名称参考 [Conjuring Archive](https://www.conjuringarchive.com/tree)。录音出处见[音效来源](art/sounds.md)。
