# 雷鸟 iO 驾驶 HUD

[English](README.md)

驾驶 HUD 是为雷鸟 iO 眼镜开发的独立项目，可选配 Android 配套工具。眼镜端应用已在 RayNeo Park 上架，商店名称为 **雷鸟iO 驾驶HUD**。

- **原生模式**显示本地时间、行程计时器和大致的磁罗盘方向，无需配套工具。指南针需要运动权限。请在安全停车后校准，轻触镜腿后，保持水平约 2 秒，再抬头约 20–35° 并保持 2 秒。磁场干扰和传感器安装角度会影响读数。该方向表示头部朝向，原生模式不测量车速。
- **配套模式**在收到手机的最新状态后自动启用。基础界面显示 GPS 速度、时间、手机电量和八方位方向。Google Maps 开始导航后，界面可显示转向箭头、距下一转向的距离，以及可用的剩余距离和预计到达时间。HUD 可以显示「已到达」再返回基础界面，这一转换已通过模拟测试，尚未完成实车路线验证。关闭眼镜 HUD 两分钟后，手机端进入待机并关闭 GPS。
- **已知限制**。蓝牙或眼镜连接中断后，HUD 可能停止更新，需要重新打开或重启应用。

在雷鸟 AI App 的应用中打开 **模式指南**，进入 **设置与校准**，可调整原生模式的时间格式和指南针。停车后可在手机端开始或取消校准，也可轻触眼镜镜腿操作。配套模式的速度单位和导航距离单位在 Android 配套工具中设置。

## 安全提示

HUD 显示的速度、方向、距离和预计到达时间仅供参考。室内、车库、隧道和高楼密集区域的 GPS 读数可能不准确、延迟或缺失。`--` 表示当前读数不可用。金属和磁体会干扰指南针，头部朝向也可能与车辆行进方向不同。转向提示依赖 Google Maps 的通知，可能延迟、缺失或无法解析。

始终以车辆仪表、交通标志、道路实况、适用的交通法规和主要导航应用为准。请在安全停车后设置、校准和测试。如果 HUD 遮挡视线或引起分心，请停止使用。道路测试由乘员操作，司机专心驾驶。

## 安装

在雷鸟 AI App 中进入 RayNeo Park，搜索 **雷鸟iO 驾驶HUD**（**Driving HUD on RayNeo iO**）。使用配套模式时，从 [最新稳定版](https://github.com/XiaoyuZhou000/rayneo-driving-hud-releases/releases/latest)或[全部版本（含 Beta）](https://github.com/XiaoyuZhou000/rayneo-driving-hud-releases/releases)下载 Android APK，并用随附的 SHA-256 校验文件核对下载结果。

稳定版和 Beta 共用 HUD 连接端口。开始使用一个版本前，请先停止另一个版本的服务。如需显示转向提示，请授予配套工具通知访问权限，以便读取 Google Maps 的导航通知。

## 如何构建

### 雷鸟 iO 眼镜端 Rapp

安装 Node.js 24.11 或更高版本，也可使用 22.x 系列的 22.18 或更高版本。仓库不附带 RayNeo SDK。在仓库根目录运行 `npm ci`，从 npm 将雷鸟官方的 `@rayneo/rapp-pack@1.0.0` 和锁定的依赖安装至本机的 `node_modules/`。构建命令使用这份本地 SDK 中的 `rapp` 工具。SDK 受雷鸟的使用条款约束。[雷鸟 iO 官方开发指南](https://open.rayneo.com/portal/guide/index.html)

```sh
npm ci
npm run check
npm test
npm run build
```

SDK 会生成带开发签名的 `build/driving-hud-dev.rpk`。在雷鸟 AI App 中开启开发者模式，然后通过 DevTool 导入 RPK。要实时预览，在电脑上运行 `npm run dev -- --network`，再用 DevTool 连接到项目。[雷鸟调试与打包指南](https://open.rayneo.com/portal/guide/index.html)

### Android 配套工具

安装 JDK 17，并在 Android Studio 的 SDK Manager 中安装 Android SDK Platform 34、Android SDK Build-Tools 35.0.0 和 Platform-Tools。将 `ANDROID_HOME` 指向 Android SDK 安装目录。配套工具可在 Android 8.0（API 26）或更高版本上运行，构建时无需 RayNeo SDK。

Windows（PowerShell）

```powershell
cd android
.\gradlew.bat testDebugUnitTest assembleDebug
```

macOS 或 Linux

```sh
cd android
./gradlew testDebugUnitTest assembleDebug
```

构建产物位于仓库根目录下的 `android/app/build/outputs/apk/debug/app-debug.apk`。安装后打开 **Driving HUD Companion Debug**，按提示配置定位和后台运行。如需测试转向提示，再启用通知访问权限。

## 隐私与反馈

应用在本地处理 HUD 数据。配套工具读取手机定位以获取速度和方向，也可筛选 Google Maps 的导航通知以显示转向提示。普通行程摘要不保存坐标或原始通知文字，本地最多保留最近 100 条。测试模式默认关闭，启用后会另存诊断文件。HUD 通过手机的回环地址连接。你可以清除行程记录，也可以在系统设置中撤销可选权限。

反馈邮箱为 `rayneodrivinghud.support@gmail.com`。[安全问题报告](SECURITY.md) · [贡献指南](CONTRIBUTING.md)

## 许可证

项目原创代码和文档依照 [MIT 许可证](LICENSE)发布。第三方依赖和构建工具适用各自的条款。[第三方声明](THIRD_PARTY_NOTICES.md)
