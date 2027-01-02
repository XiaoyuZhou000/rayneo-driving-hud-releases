package dev.googlemaphud.companion.nav

import dev.googlemaphud.companion.notify.NavItems

enum class PreviewKind(val wire: String) {
    TURN("turn"), KEEP("keep"), EXIT("exit"), UTURN("uturn"), ROUNDABOUT("roundabout"), STRAIGHT("straight"),
}

enum class PreviewDirection(val wire: String) { LEFT("left"), RIGHT("right") }

data class ManeuverPreview(
    val kind: PreviewKind,
    val direction: PreviewDirection? = null,
    val roundaboutExit: Int? = null,
)

/** Maps foreground observations carry only an allowlisted cue and a numeric primary distance. */
data class PreviewObservation(val cue: ManeuverPreview, val primaryMetres: Double?, val observedAt: Long)

object MapsPreviewParser {
    private val prefix = Regex("""^(?:然后|然後|then\b)\s*[,，:：]?\s*""", RegexOption.IGNORE_CASE)
    private val roundabout = Regex(
        """(?:从|從)?(?:环岛|環島)(?:的)?第?\s*([1-9][0-9]?)\s*(?:号|號)?出口(?:出来|出來|驶出|駛出)?|at the roundabout,? take the ([1-9][0-9]?)(?:st|nd|rd|th) exit""",
    )
    private val trafficLights = Regex("""^(?:在(?:红绿灯|紅綠燈)处|在紅綠燈處|at the traffic lights,? )""")
    private val actions = mapOf(
        "转弯" to ManeuverPreview(PreviewKind.TURN),
        "轉彎" to ManeuverPreview(PreviewKind.TURN),
        "turn" to ManeuverPreview(PreviewKind.TURN),
        "左转" to ManeuverPreview(PreviewKind.TURN, PreviewDirection.LEFT),
        "左轉" to ManeuverPreview(PreviewKind.TURN, PreviewDirection.LEFT),
        "右转" to ManeuverPreview(PreviewKind.TURN, PreviewDirection.RIGHT),
        "右轉" to ManeuverPreview(PreviewKind.TURN, PreviewDirection.RIGHT),
        "turn left" to ManeuverPreview(PreviewKind.TURN, PreviewDirection.LEFT),
        "turn right" to ManeuverPreview(PreviewKind.TURN, PreviewDirection.RIGHT),
        "keep left" to ManeuverPreview(PreviewKind.KEEP, PreviewDirection.LEFT),
        "keep right" to ManeuverPreview(PreviewKind.KEEP, PreviewDirection.RIGHT),
        "靠左" to ManeuverPreview(PreviewKind.KEEP, PreviewDirection.LEFT),
        "靠右" to ManeuverPreview(PreviewKind.KEEP, PreviewDirection.RIGHT),
        "下出口" to ManeuverPreview(PreviewKind.EXIT),
        "驶出出口" to ManeuverPreview(PreviewKind.EXIT),
        "駛出出口" to ManeuverPreview(PreviewKind.EXIT),
        "take the exit" to ManeuverPreview(PreviewKind.EXIT),
        "take the left exit" to ManeuverPreview(PreviewKind.EXIT, PreviewDirection.LEFT),
        "take the right exit" to ManeuverPreview(PreviewKind.EXIT, PreviewDirection.RIGHT),
        "从左侧出口驶出" to ManeuverPreview(PreviewKind.EXIT, PreviewDirection.LEFT),
        "从右侧出口驶出" to ManeuverPreview(PreviewKind.EXIT, PreviewDirection.RIGHT),
        "掉头" to ManeuverPreview(PreviewKind.UTURN),
        "迴轉" to ManeuverPreview(PreviewKind.UTURN),
        "make a u-turn" to ManeuverPreview(PreviewKind.UTURN),
        "continue straight" to ManeuverPreview(PreviewKind.STRAIGHT),
        "直行" to ManeuverPreview(PreviewKind.STRAIGHT),
    )

    fun parse(description: CharSequence?): ManeuverPreview? {
        val text = description?.toString()?.replace('\u00a0', ' ')?.trim()?.trimEnd('.', '。')?.lowercase() ?: return null
        val marker = prefix.find(text) ?: return null
        val action = text.substring(marker.range.last + 1)
        roundabout.matchEntire(action)?.let {
            val exit = it.groupValues.drop(1).first(String::isNotEmpty).toInt()
            return ManeuverPreview(PreviewKind.ROUNDABOUT, roundaboutExit = exit)
        }
        return actions[trafficLights.replaceFirst(action, "").removePrefix("向")]
    }
}

/** In-process bridge from the opt-in Maps accessibility service. All accesses are on the main thread. */
object MapsPreviewFeed {
    var observation: PreviewObservation? = null
    var speedLimit: SpeedLimitObservation? = null
    var onRouteAvailability: ((Boolean) -> Unit)? = null
    var routeAvailable = false
        private set

    fun setAvailable(available: Boolean) {
        if (routeAvailable == available) return
        routeAvailable = available
        observation = null
        speedLimit = null
        onRouteAvailability?.invoke(available)
    }
}

/** Require a current foreground observation for the notification's current step. */
internal fun matchingMapsPreview(
    items: NavItems?,
    observation: PreviewObservation?,
    validSince: Long,
    now: Long,
    confirmedCue: ManeuverPreview? = null,
): ManeuverPreview? {
    if (items == null || observation == null || !items.allowsPreview()) return null
    if (observation.observedAt < validSince || now - observation.observedAt !in 0L..1_700L) return null
    val notified = items.nextMetres ?: if (items.now) 0.0 else return null
    val visible = observation.primaryMetres ?: 0.0
    val difference = kotlin.math.abs(notified - visible)
    // The UI and notification countdown can be one update apart. Only carry a cue already
    // confirmed for this primary step, and only while the foreground UI still reports that cue.
    return observation.cue.takeIf {
        difference < 0.5 || (it == confirmedCue && difference <= 25.0)
    }
}

internal fun NavItems.allowsPreview() = !starting && !rerouting && action != "unknown" && action !in NavSession.ARRIVE &&
    (nextMetres != null || now)
