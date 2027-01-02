package dev.googlemaphud.companion.log

import org.json.JSONObject
import java.io.Closeable
import java.io.File
import java.io.FileWriter
import java.io.RandomAccessFile

/**
 * Where session records go (contracts/session-records.md §2). The session logic writes through
 * this interface so it can be tested without files.
 */
interface RecordSink {
    fun record(rec: String, mono: Long, fields: Map<String, Any?> = emptyMap())
    fun close() {}
}

/** Used when test mode is off: nothing is written (spec FR-024a). */
object NoRecords : RecordSink {
    override fun record(rec: String, mono: Long, fields: Map<String, Any?>) {}
}

/**
 * Test-mode JSONL log, one file per session (spec FR-024b):
 * `Android/data/dev.googlemaphud.companion/files/testlogs/<sessionId>.jsonl`, readable over adb.
 *
 * Positions are refused: a record with any of [FORBIDDEN] keys throws, so a coordinate can never
 * reach a log by mistake (spec FR-024).
 */
class TestLog private constructor(private val writer: FileWriter) : RecordSink, Closeable {

    @Synchronized
    override fun record(rec: String, mono: Long, fields: Map<String, Any?>) {
        val bad = fields.keys.firstOrNull { it.lowercase() in FORBIDDEN }
        require(bad == null) { "test log refuses position field '$bad'" }
        val o = JSONObject()
        o.put("rec", rec)
        o.put("mono", mono)
        for ((k, v) in fields) o.put(k, toJson(v))
        writer.write(o.toString())
        writer.write("\n")
        writer.flush()
    }

    @Synchronized
    override fun close() {
        try { writer.close() } catch (_: Exception) { }
    }

    companion object {
        /** Positions (Phase 1) and notification text (Phase 2 FR-015, FR-019) are refused. */
        val FORBIDDEN = setOf(
            "lat", "lon", "lng", "latitude", "longitude", "altitude", "bearing", "address",
            "title", "text", "subtext", "road", "destination", "email",
        )

        fun open(dir: File, sessionId: String): TestLog {
            dir.mkdirs()
            return TestLog(FileWriter(File(dir, "$sessionId.jsonl"), true))
        }

        /** Preserve the first run's log when two test sessions begin in the same wall-clock second. */
        fun unusedSessionId(dir: File, base: String): String {
            if (!File(dir, "$base.jsonl").exists()) return base
            var suffix = 2
            while (File(dir, "$base-$suffix.jsonl").exists()) suffix++
            return "$base-$suffix"
        }

        /** Records the restart in the old run even if the HUD never starts another session. */
        fun appendInterruptedRestart(dir: File, sessionId: String, mono: Long, fields: Map<String, Any?>): Boolean {
            val file = File(dir, "$sessionId.jsonl")
            if (!file.isFile) return false
            val tail = RandomAccessFile(file, "r").use { input ->
                val size = input.length().coerceAtMost(8192).toInt()
                val bytes = ByteArray(size)
                input.seek(input.length() - size)
                input.readFully(bytes)
                bytes.toString(Charsets.UTF_8)
            }
            val last = tail.lineSequence().filter { it.startsWith("{") }
                .mapNotNull { runCatching { JSONObject(it) }.getOrNull() }.lastOrNull()
            if (last?.optString("rec") == "run-end" || last?.optString("event") == "interruptedProcessRestart") return true
            val missingNewline = tail.isNotEmpty() && !tail.endsWith('\n')
            val partialRecord = missingNewline &&
                runCatching { JSONObject(tail.substringAfterLast('\n')) }.isFailure
            if (partialRecord) {
                RandomAccessFile(file, "rw").use { input ->
                    // Trim only the incomplete final row so existing JSONL readers can still read the run.
                    var end = input.length()
                    while (end > 0) {
                        input.seek(end - 1)
                        if (input.read() == '\n'.code) break
                        end--
                    }
                    input.setLength(end)
                }
            }
            open(dir, sessionId).use { log ->
                if (missingNewline && !partialRecord) log.writer.write("\n")
                log.record("service-lifecycle", mono, fields + mapOf(
                    "event" to "interruptedProcessRestart", "discardedPartialRecord" to partialRecord,
                ))
            }
            return true
        }

        internal fun toJson(v: Any?): Any = when (v) {
            null -> JSONObject.NULL
            is Map<*, *> -> JSONObject().apply { v.forEach { (k, x) -> put(k.toString(), toJson(x)) } }
            is Double -> if (v.isNaN() || v.isInfinite()) JSONObject.NULL else v
            is Float -> if (v.isNaN() || v.isInfinite()) JSONObject.NULL else v.toDouble()
            is Enum<*> -> v.name.lowercase()
            else -> v
        }
    }
}
