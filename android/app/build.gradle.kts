import java.util.Properties
import groovy.json.JsonSlurper

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Stable and Beta must have independent signing identities. For local builds use
// ignored keystore.properties / keystore-beta.properties; CI injects environment
// values, never project files or command-line passwords. Unsigned local builds
// are allowed for verification, but CI explicitly requires the chosen key.
fun signingProperties(channel: String, localFile: String): Properties = Properties().apply {
    val f = rootProject.file(localFile)
    val names = mapOf(
        "storeFile" to "STORE_FILE", "storePassword" to "STORE_PASSWORD",
        "keyAlias" to "KEY_ALIAS", "keyPassword" to "KEY_PASSWORD",
    )
    val env = names.mapValues { (_, tail) -> System.getenv("COMPANION_${channel}_$tail") }
    if (env.values.any { it != null }) {
        require(env.values.all { !it.isNullOrBlank() }) { "Incomplete $channel signing environment" }
        env.forEach { (key, value) -> setProperty(key, value!!) }
    } else if (f.exists()) {
        f.inputStream().use { load(it) }
    }
    if (isNotEmpty()) {
        require(names.keys.all { !getProperty(it).isNullOrBlank() }) { "Incomplete $channel signing configuration" }
    }
}
val stableSigning = signingProperties("STABLE", "keystore.properties")
val betaSigning = signingProperties("BETA", "keystore-beta.properties")
val signingRequired = providers.gradleProperty("companionRequireSigning").orNull
require(signingRequired == null || signingRequired in listOf("stable", "beta")) { "Unknown signing channel" }
require(signingRequired != "stable" || stableSigning.isNotEmpty()) { "Stable signing configuration required" }
require(signingRequired != "beta" || betaSigning.isNotEmpty()) { "Beta signing configuration required" }
val releaseVersionCode = providers.gradleProperty("companionVersionCode").orNull?.toInt() ?: 2
val releaseVersionName = providers.gradleProperty("companionVersionName").orNull
require(releaseVersionCode in 1..2_100_000_000) { "Invalid Companion version code" }
require(releaseVersionName == null || releaseVersionName.matches(Regex("[0-9]+\\.[0-9]+\\.[0-9]+(?:-beta\\.[0-9]+)?"))) {
    "Invalid Companion version name"
}

// Keep the license material with standalone APK copies as well as the release
// archive. Select only notices referenced by the runtime baseline, not tests
// or Rapp tooling licenses.
val companionLicenseBaseline = rootProject.file("../licenses/companion-runtime-baseline.json")
val companionRuntimeNoticeNames = ((JsonSlurper().parse(companionLicenseBaseline) as Map<*, *>)["artifacts"] as List<*>)
    .flatMap { row -> ((row as Map<*, *>)["licenseFiles"] as List<*>).map { it as String } }
    .distinct()
val companionNotices = tasks.register<Sync>("syncCompanionNotices") {
    into(layout.buildDirectory.dir("generated/companionNotices"))
    from(rootProject.file("../LICENSE")) { into("third-party") }
    from(rootProject.file("../licenses")) {
        include(companionRuntimeNoticeNames)
        include("companion-runtime-baseline.json")
        into("third-party/licenses")
    }
}

android {
    namespace = "dev.googlemaphud.companion"
    compileSdk = 34
    buildFeatures { buildConfig = true }
    sourceSets.getByName("main").assets.srcDir(companionNotices.map { it.destinationDir })

    defaultConfig {
        applicationId = "dev.googlemaphud.companion"
        minSdk = 26
        targetSdk = 34
        versionCode = releaseVersionCode
        versionName = releaseVersionName ?: "0.2.0-phase2"
        manifestPlaceholders["companionAppLabel"] = "Driving HUD Companion"
        manifestPlaceholders["companionNavigationLabel"] = "Driving HUD Companion navigation"
        manifestPlaceholders["companionMapsLabel"] = "Driving HUD Maps cues"
        buildConfigField("boolean", "BETA_CHANNEL", "false")
    }

    signingConfigs {
        for ((configName, props) in listOf("release" to stableSigning, "beta" to betaSigning)) {
            if (props.isNotEmpty()) create(configName) {
                storeFile = file(props.getProperty("storeFile"))
                storePassword = props.getProperty("storePassword")
                keyAlias = props.getProperty("keyAlias")
                keyPassword = props.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        debug {
            // The optional test install can coexist with a signed Companion on the phone.
            if (providers.gradleProperty("companionPreview").isPresent) applicationIdSuffix = ".preview"
            isMinifyEnabled = false
            manifestPlaceholders["companionAppLabel"] = "Driving HUD Companion Debug"
            manifestPlaceholders["companionNavigationLabel"] = "Driving HUD Companion Debug navigation"
            manifestPlaceholders["companionMapsLabel"] = "Driving HUD Maps cues (Debug)"
        }
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.findByName("release")
        }
        create("beta") {
            initWith(getByName("release"))
            applicationIdSuffix = ".beta"
            if (releaseVersionName == null) versionNameSuffix = "-beta"
            signingConfig = signingConfigs.findByName("beta")
            manifestPlaceholders["companionAppLabel"] = "Driving HUD Companion Beta"
            manifestPlaceholders["companionNavigationLabel"] = "Driving HUD Companion Beta navigation"
            manifestPlaceholders["companionMapsLabel"] = "Driving HUD Maps cues (Beta)"
            buildConfigField("boolean", "BETA_CHANNEL", "true")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }

    testOptions { unitTests.isReturnDefaultValues = true }
}
tasks.matching { it.name == "preBuild" }.configureEach { dependsOn(companionNotices) }

// Constitution §3.3: native Android APIs only, no Google Play Services.
dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("org.java-websocket:Java-WebSocket:1.5.7")

    testImplementation("junit:junit:4.13.2")
    // Android's org.json is a stub in JVM unit tests; use the real library there.
    testImplementation("org.json:json:20240303")
}
