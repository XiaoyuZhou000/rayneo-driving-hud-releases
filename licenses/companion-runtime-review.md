# Companion runtime dependency review (2026-12-22)

Gradle resolved 44 unique original JAR/AAR artifacts for both Stable and Beta. Exact binary, POM and source JAR SHA-256 values have been independently matched for all 44. The dependency-level review is complete and the publication gate passes for this exact inventory. This is not a final APK SBOM or legal clearance. New signed Stable/Beta APKs must be rebuilt and verified against the approved materials; the separate RayNeo permission and release checks remain open.

| Artifact coordinate | License identified | Evidence |
| --- | --- | --- |
| `androidx.activity:activity:1.7.0` | Apache-2.0 | Exact POM and source archive |
| `androidx.annotation:annotation-experimental:1.4.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.annotation:annotation-jvm:1.6.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.appcompat:appcompat-resources:1.7.0` | Apache-2.0 | Exact POM and source archive |
| `androidx.appcompat:appcompat:1.7.0` | Apache-2.0 | Exact POM and source archive |
| `androidx.arch.core:core-common:2.2.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.arch.core:core-runtime:2.2.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.collection:collection:1.1.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.concurrent:concurrent-futures:1.1.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.core:core-ktx:1.13.1` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.core:core:1.13.1` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.cursoradapter:cursoradapter:1.0.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.customview:customview:1.0.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.drawerlayout:drawerlayout:1.0.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.emoji2:emoji2-views-helper:1.3.0` | Apache-2.0 | Exact POM and source archive |
| `androidx.emoji2:emoji2:1.3.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.fragment:fragment:1.5.4` | Apache-2.0 | Exact POM and source archive |
| `androidx.interpolator:interpolator:1.0.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.lifecycle:lifecycle-common:2.6.2` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.lifecycle:lifecycle-livedata-core:2.6.2` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.lifecycle:lifecycle-livedata:2.6.2` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.lifecycle:lifecycle-process:2.6.2` | Apache-2.0 | Exact POM and source archive |
| `androidx.lifecycle:lifecycle-runtime:2.6.2` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.lifecycle:lifecycle-viewmodel-savedstate:2.6.2` | Apache-2.0 | Exact POM and source archive |
| `androidx.lifecycle:lifecycle-viewmodel:2.6.2` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.loader:loader:1.0.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.profileinstaller:profileinstaller:1.3.1` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.resourceinspection:resourceinspection-annotation:1.0.1` | Apache-2.0 | Exact POM and source archive |
| `androidx.savedstate:savedstate:1.2.1` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.startup:startup-runtime:1.1.1` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.tracing:tracing:1.0.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.vectordrawable:vectordrawable-animated:1.1.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.vectordrawable:vectordrawable:1.1.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.versionedparcelable:versionedparcelable:1.1.1` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `androidx.viewpager:viewpager:1.0.0` | Apache-2.0 | Exact POM, source headers, AAR text resources where applicable |
| `com.google.guava:listenablefuture:1.0` | Apache-2.0 | Exact source Apache-2.0 header and Maven Central 1.0 metadata |
| `org.java-websocket:Java-WebSocket:1.5.7` | MIT; public-domain Base64 attribution | Exact POM and source archive |
| `org.jetbrains.kotlin:kotlin-stdlib-jdk7:1.8.0` | Apache-2.0 | Exact POM, source archive and Kotlin release tag |
| `org.jetbrains.kotlin:kotlin-stdlib-jdk8:1.8.0` | Apache-2.0 | Exact POM, source archive and Kotlin release tag |
| `org.jetbrains.kotlin:kotlin-stdlib:2.1.0` | Apache-2.0; embedded Boost-1.0-derived code | Exact POM, source archive and Kotlin release tag |
| `org.jetbrains.kotlinx:kotlinx-coroutines-android:1.6.4` | Apache-2.0 | Exact Coroutines release tag |
| `org.jetbrains.kotlinx:kotlinx-coroutines-core-jvm:1.6.4` | Apache-2.0 | Exact Coroutines release tag |
| `org.jetbrains:annotations:13.0` | Apache-2.0 | Exact POM and source copyright headers |
| `org.slf4j:slf4j-api:2.0.6` | MIT | Exact parent POM, source headers and release tag |

## License texts and provenance

- AndroidX: [upstream project license](https://github.com/androidx/androidx/blob/androidx-main/LICENSE.txt); retained shared [Apache-2.0 text](Apache-2.0.txt). See [artifact copyright attributions](companion-runtime-attributions.txt) from exact source headers and AAR text resources.
- Kotlin: [2.1.0 license](https://github.com/JetBrains/kotlin/blob/v2.1.0/license/LICENSE.txt) and [NOTICE](https://github.com/JetBrains/kotlin/blob/v2.1.0/license/NOTICE.txt), retained as [LICENSE](kotlin-2.1.0-LICENSE.txt) and [NOTICE](kotlin-2.1.0-NOTICE.txt); corresponding [1.8.0 license](https://github.com/JetBrains/kotlin/blob/v1.8.0/license/LICENSE.txt) and [NOTICE](https://github.com/JetBrains/kotlin/blob/v1.8.0/license/NOTICE.txt), retained as [LICENSE](kotlin-1.8.0-LICENSE.txt) and [NOTICE](kotlin-1.8.0-NOTICE.txt).
- Coroutines 1.6.4: [upstream exact release](https://github.com/Kotlin/kotlinx.coroutines/blob/1.6.4/LICENSE.txt); [retained license](kotlinx-coroutines-1.6.4-LICENSE.txt).
- Java-WebSocket 1.5.7: [retained exact version MIT notice](java-websocket-MIT.txt).
- SLF4J 2.0.6: [upstream exact release](https://github.com/qos-ch/slf4j/blob/v_2.0.6/LICENSE.txt); [retained MIT notice](slf4j-2.0.6-MIT.txt).
- Guava ListenableFuture 1.0: [exact Maven Central artifact](https://central.sonatype.com/artifact/com.google.guava/listenablefuture/1.0); Apache-2.0 confirmed by the exact source header; original attribution retained.
- JetBrains Annotations 13.0: [Apache Maven dependency metadata](https://maven.apache.org/resolver/maven-resolver-tools/dependencies.html) identifies Apache-2.0 for this version; exact source attributions, including Sascha Weinreuter, retained.

## Exact-version evidence and disposition

- The owner ran source collection successfully on 2026-12-22. All 44 artifacts
  have matching original binary, exact POM and source JAR hashes. Both runtime
  configurations still match the [baseline](companion-runtime-baseline.json).
  42 child POMs declare a license; ListenableFuture and SLF4J inherit from a
  parent. The SLF4J parent POM was available and verified as MIT. The Guava
  parent POM was not locally cached, but the sole ListenableFuture Java source
  explicitly declares Apache-2.0 and exact-version Maven Central metadata
  agrees.
- No standalone LICENSE/NOTICE files were found in the exact source or binary
  archives (including nested JARs). Source comments and relevant AAR text
  resources were examined; the reviewed copyright statements are retained in
  [companion-runtime-attributions.txt](companion-runtime-attributions.txt).
  A few source files omit individual headers; their artifact POM/project
  licenses apply. The two Kotlin 1.8.0 JDK compatibility source archives
  contain only module-info.java and a manifest; their original runtime
  JARs contain no classes outside META-INF.
- Kotlin 2.1.0's exact-version upstream
  [third-party license inventory](https://android.googlesource.com/platform/external/jetbrains/kotlin/+/refs/tags/v2.1.0/license/)
  identifies JVM MathJVM.kt as Boost-derived, consistent with the exact
  stdlib source attribution to Eric Ford and Hubert Holin. The
  [Boost license](Boost-1.0.txt) is retained in full; its Git blob SHA-1
  matches upstream 127a5bc39ba030c7cb99cc0aedc4f280ffe27310. The inventory
  also identifies Apache-2.0 GWT and Guava-derived code; their copyright
  statements and Apache license are retained. The Kotlin compiler NOTICEs
  previously gathered are supplementary and not the sole stdlib evidence.
- Java-WebSocket 1.5.7 includes Base64 2.3.7, whose exact source contains
  Robert Harder's public-domain statement; attribution is retained with
  the project MIT license.
- All 44 baseline rows are marked approved for this exact dependency
  inventory (42 Apache-2.0 primary and 2 MIT primary, one additional
  Boost-1.0 and one public-domain attribution). This is an engineering
  license/NOTICE review for the identified dependencies, not a formal legal
  certification or proof of absence of every possible hidden obligation.
  Raw source jars and attribution candidates stay outside Git.
- The previous signed Stable APK (1.0.0 / code 3, SHA-256
  5ba6bbe7c9e77682c89a843dc89f20223c43d0093f7c4a91d9b2cb48014856d4)
  matched the expected signing certificate; it had 4,692 DEX classes,
  with evidence from 42 of the 44 dependencies (two compatibility JARs
  had no executable classes outside META-INF). It predates packaging the
  notices and is not the final distributable artifact.

## Before public distribution

### Local APK verification (2026-12-22, 23:31 PT)

The owner successfully built both local variants. Existing Gradle XML results
report 152 passing tests per variant, zero failures/errors/skips. Both APKs
have 4,692 DEX classes and class-name evidence for 42/44 resolved artifacts;
the remaining two Kotlin compatibility JARs contain no runtime classes.
All 12 required embedded license/baseline files match the repository bytes.
No debug-only manifest component or debuggable flag was found.

| Variant | Package / version | SHA-256 | Signing result |
| --- | --- | --- | --- |
| Stable | dev.googlemaphud.companion / 1.0.0 (3) | `f367113c88e33b00ed232d78d976d2037d0823f85d56dea2e14f16c45c2d332a` | Valid; expected Stable certificate |
| Beta | dev.googlemaphud.companion.beta / 1.0.0 (3) | `353a3467da1fbb3aced73dbdc00d795859378e91ab95053f536bc66038706692` | Unsigned local build; not distributable |

Reports are in ignored `dist/companion/audit/local-stable-apk-review.json`
and `local-beta-apk-review.json`. The dependency publication gate and all
22 release logic tests pass. The signing-check workflow now verifies APK
class overlap and embedded notice bytes for each signed channel without
publishing an artifact. Both remote signing-check jobs still need to pass
for the updated commit.

1. Verify both CI-signed APKs, including byte-for-byte embedded
   license files and the class-overlap report. Class overlap is corroboration,
   not a complete SBOM or byte-equivalence of transformed classes.
2. Preserve the approved materials both inside the APK assets and as release
   attachments. The release gate checks artifact/hash/channel membership,
   reviewed POM hashes, approval, additional licenses and referenced notice
   files. A future dependency change must be reviewed before publication.
3. Resolve RayNeo Rapp/template asset permission and other release review
   requirements separately. No publication gate variable has been changed.

Regenerate the ignored inventory when dependencies change:

```powershell
Push-Location android
try {
    .\gradlew.bat --no-daemon -I ..\tools\companion-runtime-inventory.init.gradle :app:companionRuntimeInventory -PcompanionFetchSources
} finally { Pop-Location }
node tools/check-companion-runtime.mjs --snapshot
node tools/check-companion-runtime.mjs --publication
```

The source collector yields attribution candidates, not automatic approval.
Review changes manually, retain required texts, then update reviewed hashes,
evidence and status. Do not distribute raw archive evidence.
