package dev.googlemaphud.companion.nav

import dev.googlemaphud.companion.core.SpeedUnit
import kotlin.math.roundToInt

data class RoadSpeedLimit(val value: Int, val unit: SpeedUnit) {
    fun inUnit(displayUnit: SpeedUnit): RoadSpeedLimit {
        if (unit == displayUnit) return this
        val converted = displayUnit.fromMps(value / unit.fromMps(1.0)).roundToInt()
        return RoadSpeedLimit(converted, displayUnit)
    }
}

data class SpeedLimitObservation(val limit: RoadSpeedLimit, val observedAt: Long) {
    fun current(now: Long): RoadSpeedLimit? = limit.takeIf { now - observedAt in 0L..1_700L }
}

/** Accept only explicit speed-limit semantics from inside the Maps speed-limit board. */
object MapsSpeedLimitParser {
    private val label = Regex(
        """^(?:限速|speed limit)[\s:：]*(\d{1,3})\s*(英里\s*/\s*小[时時]|公里\s*/\s*小[时時]|mph|km\s*/\s*h)$""",
        RegexOption.IGNORE_CASE,
    )

    fun parse(description: CharSequence?): RoadSpeedLimit? {
        val text = description?.toString()?.replace('\u00a0', ' ')?.trim() ?: return null
        val match = label.matchEntire(text) ?: return null
        val value = match.groupValues[1].toInt().takeIf { it > 0 } ?: return null
        val unitLabel = match.groupValues[2]
        val unit = if (unitLabel.startsWith("英里") || unitLabel.equals("mph", ignoreCase = true)) {
            SpeedUnit.MPH
        } else {
            SpeedUnit.KMH
        }
        return RoadSpeedLimit(value, unit)
    }
}
