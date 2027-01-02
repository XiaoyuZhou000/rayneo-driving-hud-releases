package dev.googlemaphud.companion.log

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File

class TestLogTest {
    @get:Rule val folder = TemporaryFolder()

    @Test fun appendsRestartOnceAndRepairsThePartialFinalRow() {
        val dir = folder.root
        TestLog.open(dir, "old").use { it.record("run-start", 10) }
        val path = File(dir, "old.jsonl")
        path.appendText("{\"rec\":")
        assertTrue(TestLog.appendInterruptedRestart(dir, "old", 50, emptyMap()))
        assertTrue(TestLog.appendInterruptedRestart(dir, "old", 70, emptyMap()))

        val lines = path.readLines().map { JSONObject(it) }
        assertEquals(2, lines.size)
        assertEquals("run-start", lines.first().getString("rec"))
        val restart = lines.last()
        assertEquals("interruptedProcessRestart", restart.getString("event"))
        assertEquals(50L, restart.getLong("mono"))
        assertTrue(restart.getBoolean("discardedPartialRecord"))
    }

    @Test fun recoveryDoesNotModifyACompletedRunOrCreateAMissingLog() {
        val dir = folder.root
        TestLog.open(dir, "ended").use { it.record("run-end", 20) }
        assertTrue(TestLog.appendInterruptedRestart(dir, "ended", 50, emptyMap()))
        assertEquals(1, File(dir, "ended.jsonl").readLines().size)
        assertFalse(TestLog.appendInterruptedRestart(dir, "missing", 50, emptyMap()))
        assertFalse(File(dir, "missing.jsonl").exists())
        assertEquals("ended-2", TestLog.unusedSessionId(dir, "ended"))
    }
}
