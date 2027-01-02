package dev.googlemaphud.companion.log

import dev.googlemaphud.companion.location.FixResult
import dev.googlemaphud.companion.location.SpeedNormalizer

/** Tracks callback delivery separately from whether a fix is usable by the speedometer. */
internal class SessionDiagnostics(
    private val records: RecordSink,
    private val startedMono: Long,
    private val environment: () -> Map<String, Any?>,
) {
    private var lastCallback: Long? = null
    private var lastAcceptedFix: Long? = null
    private var lastResult: FixResult? = null
    private var lastGnss: Long? = null
    private var lastGnssUsed: Int? = null
    private var lastGnssVisible: Int? = null
    private var lastAck: Long? = null
    private var interruptedAt: Long? = null
    private var lastTick: Long = startedMono
    private var lastTickUptime: Long? = null

    fun onFix(now: Long, fixMono: Long, result: FixResult) {
        checkLocation(now)
        lastCallback = now
        lastResult = result
        if (result != FixResult.ACCEPTED) return
        lastAcceptedFix = fixMono
        val interrupted = interruptedAt ?: return
        if (now - fixMono > SpeedNormalizer.EXPIRY_MS) return
        interruptedAt = null
        record("location-diagnostic", now, locationFields() + mapOf(
            "event" to "recovered", "durationMs" to now - interrupted,
        ))
    }

    fun onGnss(now: Long, used: Int, visible: Int) {
        lastGnss = now
        lastGnssUsed = used
        lastGnssVisible = visible
    }

    fun onAck(now: Long) {
        lastAck = now
    }

    fun checkLocation(now: Long) {
        val expiredAt = (lastAcceptedFix ?: startedMono) + SpeedNormalizer.EXPIRY_MS
        if (now <= expiredAt || interruptedAt != null) return
        interruptedAt = expiredAt
        val callbackMissing = lastCallback?.let { now - it > SpeedNormalizer.EXPIRY_MS } ?: true
        record("location-diagnostic", now, locationFields() + mapOf(
            "event" to "interrupted",
            "reason" to if (callbackMissing) "noRecentCallback" else "noUsableFix",
            "expiredAtMono" to expiredAt,
        ))
    }

    fun onServiceTick(now: Long, uptime: Long) {
        val elapsedGap = now - lastTick
        val uptimeGap = lastTickUptime?.let { uptime - it }
        lastTick = now
        lastTickUptime = uptime
        if (elapsedGap < TICK_GAP_MS) return
        record("service-tick-gap", now, locationFields() + mapOf(
            "elapsedGapMs" to elapsedGap, "uptimeGapMs" to uptimeGap,
        ))
    }

    fun record(rec: String, now: Long, fields: Map<String, Any?>) {
        records.record(rec, now, fields + environment())
    }

    private fun locationFields() = mapOf(
        "lastGpsCallbackMono" to lastCallback,
        "lastAcceptedFixMono" to lastAcceptedFix,
        "lastFixResult" to lastResult?.code,
        "lastGnssMono" to lastGnss,
        "lastGnssUsed" to lastGnssUsed,
        "lastGnssVisible" to lastGnssVisible,
        "lastHudAckMono" to lastAck,
    )

    private companion object {
        const val TICK_GAP_MS = 5_000L
    }
}
