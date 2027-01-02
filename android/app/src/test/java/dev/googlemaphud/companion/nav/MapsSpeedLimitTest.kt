package dev.googlemaphud.companion.nav

import dev.googlemaphud.companion.core.SpeedUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class MapsSpeedLimitTest {
    @Test fun explicitUnitAndLabelAreRequired() {
        assertEquals(RoadSpeedLimit(60, SpeedUnit.MPH), MapsSpeedLimitParser.parse("限速 60 英里/小时"))
        assertEquals(RoadSpeedLimit(50, SpeedUnit.KMH), MapsSpeedLimitParser.parse("Speed limit: 50 km/h"))
        for (text in listOf("当前速度 55 英里/小时", "Current speed 60 mph", "60", "限速 60", "限速 0 km/h")) {
            assertNull(text, MapsSpeedLimitParser.parse(text))
        }
    }

    @Test fun normalizesToHudUnitAndDiscardsOldObservations() {
        val limit = RoadSpeedLimit(60, SpeedUnit.MPH)
        assertEquals(RoadSpeedLimit(97, SpeedUnit.KMH), limit.inUnit(SpeedUnit.KMH))
        val sample = SpeedLimitObservation(limit, 1_000)
        assertEquals(limit, sample.current(2_700))
        assertNull(sample.current(2_701))
    }
}
