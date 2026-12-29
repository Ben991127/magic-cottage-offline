# 魔法小屋 · 单机版

魔法小屋是给魔术爱好者用的离线笔记和排练工具，支持安卓和 Windows。作者为超加飞。

## 下载单机版 v0.16

[![安卓下载 APK](art/download-android.svg)](https://github.com/Ben991127/magic-cottage-offline/releases/download/v0.16/MagicCottage-Offline-v0.16.apk)
[![Windows 下载 EXE](art/download-windows.svg)](https://github.com/Ben991127/magic-cottage-offline/releases/download/v0.16/MagicCottage-Offline-v0.16-Windows.exe)

[下载完整 ZIP（含安卓、Windows 和中文说明）](https://github.com/Ben991127/magic-cottage-offline/releases/download/v0.16/MagicCottage-Offline-v0.16.zip) · [查看所有版本](https://github.com/Ben991127/magic-cottage-offline/releases)

- **安卓 8 及以上**　下载 APK 后打开文件，按手机提示安装。
- **64 位 Windows**　双击 EXE 即可使用，无需安装 Python。浏览器打开后，请保留启动窗口。

无需登录。笔记保存在当前设备，换机或卸载前请先导出备份。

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
