package dev.googlemaphud.companion.notify

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/** contracts/nav-parsing.md → Icon table; data-model.md NavItems.action, ManeuverId. */
class ManeuverTableTest {
    private val asset = File("src/main/assets/maneuver-icons.json").readText()

    @Test fun phase0AndPhase2IconsMapToTheirIds() {
        val t = ManeuverTable.parse(asset)
        assertEquals(17, t.size)
        val byPrefix = t.entries.mapKeys { it.key.take(12) }
        assertEquals("turn-right", byPrefix["ca320cb517ef"])
        assertEquals("turn-left", byPrefix["dd0f0d243f72"])
        assertEquals("roundabout-straight", byPrefix["a717ced8d0bf"])
        assertEquals("exit-right", byPrefix["e4352bcc6384"])
        assertEquals("straight", byPrefix["822570422ddc"])
        assertEquals("slight-right", byPrefix["2b9405087ea5"])
        assertEquals("slight-left", byPrefix["8284ae0da667"])
        assertEquals("roundabout-slight-right", byPrefix["9e9c8a8111f3"])
        assertEquals("keep-left", byPrefix["da78395d2ec9"])
        assertEquals("keep-right", t.lookup("55f6c906dabc86d6ab91fe890808bfa251f708ce575aaedba4ccba7bdd2f51dc"))
        assertEquals("merge", byPrefix["afdeb749bfa6"])
    }

    @Test fun unknownHashIsUnknown() {
        val t = ManeuverTable.parse(asset)
        assertEquals("unknown", t.lookup("0".repeat(64)))
        assertEquals("unknown", t.lookup(null))
    }

    @Test fun everyIdIsAKnownManeuver() {
        val t = ManeuverTable.parse(asset)
        assertTrue(t.entries.values.all { it in ManeuverTable.IDS })
    }

    @Test fun badJsonGivesAnEmptyTable() {
        assertEquals(0, ManeuverTable.parse("{not json").size)
    }
}
