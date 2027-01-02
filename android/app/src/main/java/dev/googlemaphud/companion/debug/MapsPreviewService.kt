package dev.googlemaphud.companion.debug

import android.accessibilityservice.AccessibilityService
import android.app.KeyguardManager
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import dev.googlemaphud.companion.nav.MapsPreviewFeed
import dev.googlemaphud.companion.nav.MapsPreviewParser
import dev.googlemaphud.companion.nav.MapsSpeedLimitParser
import dev.googlemaphud.companion.nav.PreviewObservation
import dev.googlemaphud.companion.nav.RoadSpeedLimit
import dev.googlemaphud.companion.nav.SpeedLimitObservation
import dev.googlemaphud.companion.notify.NavParser

/** Android binds this service after opt-in. Only the active Maps window is read. */
class MapsPreviewService : AccessibilityService() {
    private val main = Handler(Looper.getMainLooper())
    private val power by lazy { getSystemService(PowerManager::class.java) }
    private val keyguard by lazy { getSystemService(KeyguardManager::class.java) }
    private val sample = object : Runnable {
        override fun run() {
            if (!MapsPreviewFeed.routeAvailable) return
            runCatching { readWindow() }.onFailure { onInterrupt() }
            main.postDelayed(this, SAMPLE_INTERVAL_MS)
        }
    }

    override fun onServiceConnected() {
        MapsPreviewFeed.onRouteAvailability = ::schedule
        schedule(MapsPreviewFeed.routeAvailable)
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent) {
        if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            schedule(MapsPreviewFeed.routeAvailable)
        }
    }

    override fun onInterrupt() {
        MapsPreviewFeed.observation = null
        MapsPreviewFeed.speedLimit = null
    }

    override fun onUnbind(intent: Intent?): Boolean {
        stopReading()
        return super.onUnbind(intent)
    }

    override fun onDestroy() {
        stopReading()
        super.onDestroy()
    }

    private fun stopReading() {
        main.removeCallbacks(sample)
        MapsPreviewFeed.onRouteAvailability = null
        onInterrupt()
    }

    private fun schedule(active: Boolean) {
        main.removeCallbacks(sample)
        if (active) main.post(sample)
    }

    @Suppress("DEPRECATION") // Nodes need recycling on the Android 12 test device.
    private fun readWindow() {
        if (!power.isInteractive || keyguard.isKeyguardLocked) return onInterrupt()
        val now = SystemClock.elapsedRealtime()
        val root = rootInActiveWindow ?: return onInterrupt()
        try {
            if (root.packageName?.toString() != MAPS) return onInterrupt()
            MapsPreviewFeed.observation = root.readPreview(now)
            MapsPreviewFeed.speedLimit = root.visibleNodeValue("step_instruction_container") { primary ->
                if (primary == null) return@visibleNodeValue null
                root.visibleNodeValue("speed_limit") { board ->
                    val limits = mutableSetOf<RoadSpeedLimit>()
                    board?.collectLimits(limits)
                    limits.singleOrNull()?.let { SpeedLimitObservation(it, now) }
                }
            }
        } finally {
            root.recycle()
        }
    }

    private fun AccessibilityNodeInfo.readPreview(now: Long): PreviewObservation? {
        val cue = visibleNodeValue("next_step_instruction_container") {
            MapsPreviewParser.parse(it?.contentDescription)
        } ?: return null
        return visibleNodeValue("step_instruction_container") { primary ->
            val metres = primary?.visibleNodeValue("distance_text") { distance ->
                if (distance == null) 0.0
                else NavParser.metres(distance.text?.toString().orEmpty().replace('\u00a0', ' '))
            } ?: return@visibleNodeValue null
            PreviewObservation(cue, metres, now)
        }
    }

    @Suppress("DEPRECATION")
    private fun AccessibilityNodeInfo.collectLimits(limits: MutableSet<RoadSpeedLimit>) {
        if (!isVisibleToUser || packageName?.toString() != MAPS) return
        MapsSpeedLimitParser.parse(contentDescription)?.let(limits::add)
        MapsSpeedLimitParser.parse(text)?.let(limits::add)
        for (index in 0 until childCount) {
            val child = getChild(index) ?: continue
            try { child.collectLimits(limits) } finally { child.recycle() }
        }
    }

    @Suppress("DEPRECATION")
    private fun <T> AccessibilityNodeInfo.visibleNodeValue(id: String, read: (AccessibilityNodeInfo?) -> T?): T? {
        val matches = findAccessibilityNodeInfosByViewId("$MAPS:id/$id")
        return try {
            val visible = matches.filter { it.isVisibleToUser && it.packageName?.toString() == MAPS }
            if (visible.size <= 1) read(visible.firstOrNull()) else null
        } finally {
            matches.forEach { it.recycle() }
        }
    }

    private companion object {
        const val MAPS = "com.google.android.apps.maps"
        const val SAMPLE_INTERVAL_MS = 500L
    }
}
