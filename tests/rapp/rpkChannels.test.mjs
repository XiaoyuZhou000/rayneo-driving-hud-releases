import assert from 'node:assert/strict'
import test from 'node:test'
import { DEV_PACKAGE, STABLE_SIGNER, rpkChannel, expectedRpkSigner, verifySignatureVerdict } from '../../tools/rpk-channels.mjs'

const betaKeyId = 'sha256:' + 'a'.repeat(64)
const version = '1.0.0+10'
const archiveSha256 = 'b'.repeat(64)
const verdict = (channel) => ({
  ok: true, cryptographicallyValid: true, trust: 'self-signed',
  identity: { appId: rpkChannel(channel).appId, version, versionCode: 10,
    signerKeyId: expectedRpkSigner(channel, betaKeyId), archiveSha256,
    signatureVersion: 2, signingPurpose: 'application', appClass: 'normal', system: false },
})
const verify = (channel, result) => verifySignatureVerdict(result, { channel, betaKeyId, version, archiveSha256 })

test('development, Stable and Beta identities and filenames are distinct', () => {
  assert.equal(DEV_PACKAGE, 'dev.googlemaphud.rayneoio')
  assert.equal(rpkChannel('stable').appId, DEV_PACKAGE + '.release')
  assert.equal(rpkChannel('beta').appId, DEV_PACKAGE + '.beta')
  assert.notEqual(rpkChannel('stable').slug, rpkChannel('beta').slug)
  assert.notEqual(rpkChannel('stable').names['en-US.json'], rpkChannel('beta').names['en-US.json'])
  assert.throws(() => rpkChannel('development'), /channel/)
})
test('Stable is pinned and Beta must use a separately recorded key ID', () => {
  assert.equal(expectedRpkSigner('stable', betaKeyId), STABLE_SIGNER)
  assert.equal(expectedRpkSigner('beta', betaKeyId), betaKeyId)
  for (const invalid of [undefined, '', 'wrong', STABLE_SIGNER]) {
    assert.throws(() => expectedRpkSigner('beta', invalid))
  }
})
test('both channels accept correct identity and reject cross-channel packages or signers', () => {
  for (const channel of ['stable', 'beta']) {
    const other = channel === 'stable' ? 'beta' : 'stable'
    assert.equal(verify(channel, verdict(channel)).signer, expectedRpkSigner(channel, betaKeyId))
    assert.throws(() => verify(channel, verdict(other)), /identity mismatch/)
    const swapped = verdict(channel)
    swapped.identity.signerKeyId = expectedRpkSigner(other, betaKeyId)
    assert.throws(() => verify(channel, swapped), /identity mismatch/)
  }
})
test('signature version, app class, version/code, system flag, digest and validity fail closed', () => {
  for (const [key, value] of Object.entries({
    version: '1.0.0+8', versionCode: 8, signatureVersion: 1, signingPurpose: 'system',
    appClass: 'system', system: true, archiveSha256: 'bad',
  })) {
    const invalid = verdict('stable')
    invalid.identity[key] = value
    assert.throws(() => verify('stable', invalid), /identity mismatch/)
  }
  assert.throws(() => verify('stable', { ...verdict('stable'), cryptographicallyValid: false }), /identity mismatch/)
})
