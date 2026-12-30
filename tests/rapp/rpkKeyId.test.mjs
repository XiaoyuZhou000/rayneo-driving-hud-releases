import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash, generateKeyPairSync } from 'node:crypto'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

test('encrypted Ed25519 key ID helper emits only the public fingerprint and rejects a wrong passphrase', () => {
  const directory = mkdtempSync(join(tmpdir(), 'rpk-key-id-test-'))
  const passphrase = 'fixture-only-passphrase'
  try {
    const { publicKey, privateKey } = generateKeyPairSync('ed25519')
    const path = join(directory, 'fixture.pem')
    writeFileSync(path, privateKey.export({ type: 'pkcs8', format: 'pem', cipher: 'aes-256-cbc', passphrase }), { mode: 0o600 })
    const expected = 'sha256:' + createHash('sha256').update(Buffer.from(publicKey.export({ format: 'jwk' }).x, 'base64url')).digest('hex')
    const helper = fileURLToPath(new URL('../../tools/rpk-key-id.mjs', import.meta.url))
    const derive = input => spawnSync(process.execPath, [helper, path], { input, encoding: 'utf8' })
    const correct = derive(passphrase + '\r\n')
    assert.equal(correct.status, 0)
    assert.equal(correct.stdout.trim(), expected)
    assert.equal(correct.stderr, '')
    const wrong = derive('wrong-fixture-passphrase\n')
    assert.notEqual(wrong.status, 0)
    assert.equal(wrong.stdout, '')
    assert.doesNotMatch(wrong.stderr, /wrong-fixture-passphrase|PRIVATE KEY/)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})
