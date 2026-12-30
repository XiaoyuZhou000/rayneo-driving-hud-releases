# Third-party software and resources

The root [MIT License](LICENSE) covers the original Driving HUD project code and documentation to the extent the project owner holds the rights. It does **not** relicense third-party dependencies, SDK code, platform resources, copied templates, notices, or trademarks. Those remain governed by their respective rights holders and applicable terms.

## Source-tree components and build/runtime dependencies

| Component | Version / use | Upstream license / retained notice |
|---|---|---|
| [Gradle](https://github.com/gradle/gradle) | Gradle 8.10.2 wrappers and scripts in `android/` and `android-probe/` | Apache-2.0; [license](licenses/Apache-2.0.txt) extracted verbatim from the checked-in wrapper JAR; original script copyright notices are retained. |
| [AndroidX](https://github.com/androidx/androidx) | Core KTX 1.13.1, AppCompat 1.7.0 and transitives | Apache-2.0 (AndroidX source license; individual dependencies may carry additional notices). [License](licenses/Apache-2.0.txt). |
| [Kotlin](https://github.com/JetBrains/kotlin) | Kotlin Gradle plugin 2.1.0 and runtime libraries | Apache-2.0; [license](licenses/Apache-2.0.txt). Preserve additional upstream notices. |
| Android SDK / Android Gradle Plugin | SDK API 34, AGP 8.8.0; installed build tools | Android SDK is subject to the [Android SDK License Agreement](https://developer.android.com/studio/terms); individual open-source components have their own terms. SDK binaries are not distributed as repository source. |
| [Java-WebSocket](https://github.com/TooTallNate/Java-WebSocket) | 1.5.7, Companion and probe runtime | MIT; license confirmed by its local Maven POM and [exact-version notice](licenses/java-websocket-MIT.txt). |
| [JUnit 4](https://github.com/junit-team/junit4) | 4.13.2, unit tests only | EPL-1.0; [exact-version license](licenses/junit-EPL-1.0.txt). |
| [JSON-java](https://github.com/stleary/JSON-java) | 20240303, JVM unit tests only | Public domain declaration; [exact-version notice](licenses/json-java-Public-Domain.txt). |
| [RayNeo iO SDK](https://open.rayneo.com/portal/guide/index.html) | `@rayneo/rapp-pack` 1.0.0, installed at build time | Vendor terms; the installed npm package does not declare an OSS license or include a root license file. No claim of MIT licensing or general SDK redistribution rights is made. |

The Node.js lockfiles and Gradle build files identify direct and transitive dependencies. Downloaded SDK contents, npm dependencies, Gradle distributions, caches and other build tooling are not added to the source repository. The above is a source-tree/direct-dependency inventory, **not** an exhaustive SBOM or legal clearance of the release APK. The [Companion runtime review](licenses/companion-runtime-review.md) records the completed exact-version engineering review of 44 resolved artifacts shared by Stable and Beta. See the [runtime attributions](licenses/companion-runtime-attributions.txt) and [Boost-1.0 license](licenses/Boost-1.0.txt) for the additional Kotlin math attribution. Java-WebSocket also contains public-domain Base64 code. Rebuild and verify the final APK notices before distributing binaries; recheck when dependencies change.

## Names and trademarks

Driving HUD is an independent application. RayNeo, RayNeo iO, Google and Google Maps names are used to describe device and service compatibility. They remain the property of their respective owners; no affiliation, endorsement or trademark license is implied. Google Maps route-notification icons are not distributed as an icon collection; the Companion stores unknown icons only locally in optional test mode. The project stores lookup hashes and uses its own HUD maneuver glyphs.

The repository contains a developer public verification key (`developer-public.spki.der`); this is not a private signing key and does not convey signing authority. Private keys and signed release packages are not source-code assets.
