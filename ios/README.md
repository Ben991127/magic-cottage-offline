# 魔法小屋 · iPhone 与 iPad

用 Xcode 打开 `ios/MagicCottage.xcodeproj`，选择共享方案 **MagicCottage**。最低系统版本为 iOS / iPadOS 16.0，建议使用 Xcode 16 或更新版本。工程使用系统 SwiftUI 和 WebKit，无需安装 CocoaPods、Node.js 或启动 Python 服务。

## 打包机检查

从仓库根目录运行以下命令。只编译模拟器版本，无需签名，也不会启动模拟器。

```sh
xcodebuild -project ios/MagicCottage.xcodeproj \
  -scheme MagicCottage -configuration Debug \
  -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath "$PWD/build/ios" \
  CODE_SIGNING_ALLOWED=NO build
```

构建成功后，应用位于 `build/ios/Build/Products/Debug-iphonesimulator/MagicCottage.app`。需要交互验证时，在 Xcode 中选具体设备并运行。

## 真机与归档

在 Xcode 中登录开发者账号。将以下配置写入本机的 `ios/Local.xcconfig`，把占位值换成你的团队 ID 和该团队可签名的独立 Bundle ID。这个文件已被 Git 忽略。保留同一 Bundle ID 才能继续访问原安装的资料。

```xcconfig
DEVELOPMENT_TEAM = YOUR_TEAM_ID
PRODUCT_BUNDLE_IDENTIFIER = your.unique.magiccottage
```

默认 Bundle ID 为 `studio.magiccottage.offline.ios`，使用自动签名。完成上述配置且打包机已具备签名证书和描述文件后，可选择 **Product → Archive**，或执行以下命令生成本地归档。

```sh
xcodebuild -project ios/MagicCottage.xcodeproj \
  -scheme MagicCottage -configuration Release \
  -destination 'generic/platform=iOS' \
  -archivePath "$PWD/build/MagicCottage.xcarchive" archive
```

## 离线资源与首轮验收

- 构建阶段按根目录的 `assets.txt` 把 `app/` 中的文件复制到应用包的 `Cottage/`。添加网页资源时同步更新清单。图标来自 `app/assets/cottage.svg`。
- 本版使用 WebKit 持久化网站数据。先用虚构资料，在飞行模式下打开小屋，在木桌新增记录，退出并重开确认记录仍在。
- 从「文件」导入一份 CSV、一本 PDF 和一段音乐。检查 iPhone 键盘遮挡、iPad 横竖屏切换、排练翻页和音频暂停。
- 在「设置 → 备份与恢复」导出一份包含附件的 `.mcbak`，确认系统文件选择器完成保存。在空测试环境预览并恢复，核对记录、书籍和音乐。备份未加密，恢复会覆盖当前资料。验证完成前请保留其他设备上的原始存档。
