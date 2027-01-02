package dev.googlemaphud.companion.nav

import dev.googlemaphud.companion.notify.NavParser
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class MapsPreviewTest {
    @Test fun readsOnlyExplicitActionAndDirection() {
        assertEquals(ManeuverPreview(PreviewKind.EXIT), MapsPreviewParser.parse("然后下出口"))
        assertEquals(ManeuverPreview(PreviewKind.ROUNDABOUT, roundaboutExit = 3),
            MapsPreviewParser.parse("然后从环岛的3出口出来"))
        assertEquals(ManeuverPreview(PreviewKind.TURN, PreviewDirection.RIGHT),
            MapsPreviewParser.parse("然后在红绿灯处向右转"))
        assertEquals(ManeuverPreview(PreviewKind.EXIT, PreviewDirection.LEFT),
            MapsPreviewParser.parse("Then take the left exit"))
        assertEquals(ManeuverPreview(PreviewKind.TURN), MapsPreviewParser.parse("然后转弯"))
        assertNull(MapsPreviewParser.parse("然后驶向一条路"))
        assertNull(MapsPreviewParser.parse("向右转"))
    }

    @Test fun hidesExpiredMismatchAndPreviousStepObservations() {
        val session = NavSession()
        val cue = ManeuverPreview(PreviewKind.EXIT)
        val primary = NavParser.parse("100 米", null, null).copy(action = "straight")
        val observation = PreviewObservation(cue, 100.0, observedAt = 250)
        session.onRoute("route", primary, 200)
        assertEquals(cue, session.preview(observation, 300))
        assertEquals(cue, session.preview(observation.copy(primaryMetres = 80.0), 301))
        assertNull(session.preview(observation.copy(primaryMetres = 60.0), 302))
        assertNull(session.preview(observation, 2_000))
        assertNull(session.preview(observation.copy(primaryMetres = 80.0), 300))

        session.onRoute("route", primary.copy(action = "turn-right"), 350)
        assertNull(session.preview(observation, 360))
        assertEquals(cue, session.preview(observation.copy(observedAt = 355), 360))
        session.onRemoved("route", 400)
        assertNull(session.preview(observation.copy(observedAt = 395), 400))
    }

    @Test fun uiWithoutDistanceOnlyMatchesZeroOrNow() {
        val cue = ManeuverPreview(PreviewKind.EXIT)
        val observed = PreviewObservation(cue, null, 250)
        val primary = NavParser.parse("0 米", null, null).copy(action = "straight")
        assertEquals(cue, matchingMapsPreview(primary, observed, 200, 280))
        assertNull(matchingMapsPreview(primary.copy(nextMetres = 50.0), observed, 200, 280))
        assertNull(matchingMapsPreview(primary.copy(action = "arrive-left"), observed, 200, 280))
    }
}
