# Driving HUD on RayNeo iO

Driving HUD is an independent project for RayNeo iO glasses with an optional
Android Companion app. The Rapp is available in RayNeo Park as
**Driving HUD on RayNeo iO** (雷鸟iO 驾驶HUD).

- **Phase 1 (GPS speedometer)** is done.
- **Phase 3** adds Native mode. With no fresh
  Companion data, the glasses show local time, approximate magnetic orientation
  and an elapsed trip timer. Motion permission is needed only for the compass.
  While parked, tap, hold level for 2 s, then look up 20–35° for 2 s. Magnetic
  interference and sensor alignment can shift the indicated sector. This is
  head orientation, not vehicle course. Native mode does not measure speed.
- **Companion mode** switches on automatically with a fresh state. The
  **Basic view** shows speed, time, phone battery
  and 8-point direction. A Google Maps route switches it to the **Navigation view**: speed beside
  the maneuver arrow and its distance, plus distance left and ETA when available.
  The HUD can show "Arrived" and return to Basic; the arrival transition has been
  verified in simulation, not fully validated on completed real-world routes.
  When the HUD has been closed for 2 minutes the phone goes to
  **Standby** with GPS off.
- **Known limitation**: after Bluetooth or the glasses link disconnects, the HUD may stop and
  need to be reopened or restarted. Automatic recovery is not implemented yet.

In RayNeo AI, open the rapp's **Mode guide** and select **Settings & calibration**.
The settings page controls the Native clock format and compass. While parked,
start or cancel alignment from the phone or tap the temple. In Companion mode
the speed unit follows the phone service. Change navigation distance units in
Driving HUD Companion.

## Important safety information

All displayed speed, heading, distance and ETA values are for reference only; the
HUD is not a calibrated vehicle instrument, independent navigation service or
certified driver-assistance safety system. GPS can be inaccurate, delayed or
unavailable indoors, in garages, underground parking, tunnels, dense urban areas
and wherever satellite signals are weak. `--` means the value is unavailable,
not that the vehicle is stationary. Native compass orientation may be inaccurate
near metal or magnets and is not vehicle course. Navigation cues depend on Google
Maps notifications and may be delayed, incomplete or unsupported. Use your
vehicle instruments, road signs, actual conditions, applicable traffic laws and
the primary navigation app. Configure and calibrate only while safely parked.
Stop using the HUD if it obscures vision or distracts you. Never test while driving;
on-road tests require a separate driver.

## Installation

In the RayNeo AI app, open RayNeo Park and search for **Driving HUD on RayNeo iO**
or **雷鸟iO 驾驶HUD**. Native mode works on its own. For Companion mode, download
the Android APK from the [latest Stable release](https://github.com/XiaoyuZhou000/rayneo-driving-hud-releases/releases/latest) or browse [all releases, including Beta](https://github.com/XiaoyuZhou000/rayneo-driving-hud-releases/releases). Verify the download using the accompanying SHA-256 checksum.
Stable and Beta share the HUD connection port, so stop the other channel's
service before starting a session. Turn guidance requires notification access
for Google Maps.

## How to build

### Rapp for RayNeo iO

Install Node.js 24.11+ (or Node.js 22.18+ within the 22.x series). The public
source does not bundle the RayNeo SDK. From the repository root, run `npm ci`
to download RayNeo's official `@rayneo/rapp-pack@1.0.0` from npm into your local
`node_modules/`, along with the pinned dependencies. The build scripts use
that local `rapp` CLI. The SDK is subject to RayNeo's terms.
[RayNeo iO development guide](https://open.rayneo.com/portal/guide/index.html)

```sh
npm ci
npm run check
npm test
npm run build
```

The SDK applies a development signature and writes
`build/driving-hud-dev.rpk`. Enable developer mode in RayNeo AI and import the
RPK from DevTool. For live preview, run `npm run dev -- --network` and connect
the project from DevTool. [RayNeo debugging and packaging guide](https://open.rayneo.com/portal/guide/index.html)

### Android Companion

Install JDK 17 and use Android Studio's SDK Manager to install Android SDK
Platform 34, Android SDK Build-Tools 35.0.0 and Platform-Tools. Set
`ANDROID_HOME` to the Android SDK directory. The Companion builds independently
of the RayNeo SDK and runs on Android 8.0 (API 26) or later.

Windows (PowerShell):

```powershell
cd android
.\gradlew.bat testDebugUnitTest assembleDebug
```

macOS or Linux:

```sh
cd android
./gradlew testDebugUnitTest assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`
relative to the repository root. Open **Driving HUD Companion Debug** and
follow the location and background setup instructions. Grant notification
access if you want to test turn guidance.

## Privacy and feedback

The app processes HUD data locally. Companion reads phone location for speed and
course, and optionally filters Google Maps route notifications for turn guidance.
Raw notification text and location coordinates are not stored in ordinary session
summaries. At most 100 recent session summaries are stored locally; optional test
mode (off by default) creates separate local diagnostic files. The HUD connection
uses the phone's loopback address, not a developer cloud service. Users can clear
session history and revoke optional permissions in system settings.

For feedback, email `rayneodrivinghud.support@gmail.com`. See [security reporting](SECURITY.md) for
sensitive issues and [contributing](CONTRIBUTING.md) for development guidance.

## 中文

眼镜端应用已在 RayNeo Park 上架，可搜索 **雷鸟iO 驾驶HUD**。Android 配套工具可在
[稳定版](https://github.com/XiaoyuZhou000/rayneo-driving-hud-releases/releases/latest)
或[全部版本（含测试版）](https://github.com/XiaoyuZhou000/rayneo-driving-hud-releases/releases)下载。

本仓库提供应用源码。构建眼镜端前，在项目根目录运行 `npm ci`，从 npm 安装官方
RayNeo SDK `@rayneo/rapp-pack@1.0.0`。完整步骤见上面的 [How to build](#how-to-build)。

## License

Original project code and documentation are licensed under the [MIT License](LICENSE).
Third-party dependencies and build tools retain their own terms. See
[Third-party notices](THIRD_PARTY_NOTICES.md).
