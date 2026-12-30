import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { verifyCandidateContents, RELEASE_PACKAGE, RELEASE_ICON, RELEASE_NAMES } from '../../tools/verify-rapp-release.mjs'

const sdkRequire = createRequire(new URL('../../node_modules/@rayneo/rapp-pack/package.json', import.meta.url))
const { zipSync } = sdkRequire('fflate')
const version = '1.0.0+7'
const icon = Buffer.from('fixture icon')
const expectedIconHash = createHash('sha256').update(icon).digest('hex')
const strings = Object.fromEntries(Object.entries(RELEASE_NAMES).map(([locale, app_name]) => [locale, { app_name, setup: 'current' }]))
const json = x => Buffer.from(JSON.stringify(x))
const fixture = (changes = {}) => zipSync({
  'manifest.json': json({ package: RELEASE_PACKAGE, version, icon: RELEASE_ICON }),
  [RELEASE_ICON]: icon,
  'resources.json': json({ version: 2, resources: { '@driving-hud-icon.png': RELEASE_ICON } }),
  ...Object.fromEntries(Object.entries(strings).map(([locale, value]) => [`res/strings/${locale}`, json(value)])),
  'main.js': Buffer.from(`var buildStamp="${version}";`),
  ...changes,
})
const verify = archive => verifyCandidateContents(archive, { version, strings, expectedIconHash })

test('consistent RPK payload passes the candidate content gate', () => {
  assert.equal(verify(fixture()).version, version)
})
test('stale or missing bundled build stamp fails despite current manifest version', () => {
  assert.throws(() => verify(fixture({ 'main.js': Buffer.from('var buildStamp="p3-hud-0.5.1";') })), /stale/)
  assert.throws(() => verify(fixture({ 'main.js': Buffer.from(`const v="${version}"; var buildStamp="p3-hud-0.5.1";`) })), /stale/)
})
test('changed icon, locale strings, or package identity fails', () => {
  assert.throws(() => verify(fixture({ [RELEASE_ICON]: Buffer.from('different icon') })), /checksum/)
  assert.throws(() => verify(fixture({ 'res/strings/en-US.json': json({ app_name: 'Driving HUD', setup: 'stale' }) })), /localized/)
  assert.throws(() => verify(fixture({ 'manifest.json': json({ package: 'dev.googlemaphud.rayneoio', version, icon: RELEASE_ICON }) })), /mismatch/)
})
test('unused vendor template or unreviewed resources cannot ship', () => {
  for (const name of ['app_icon.svg', 'avatar.svg', 'logo.png', 'message.txt', 'other.png']) {
    assert.throws(() => verify(fixture({ [`res/${name}`]: Buffer.from('unapproved') })), /Unapproved RPK resource/)
  }
  assert.throws(() => verify(fixture({ 'sdk.zip': Buffer.from('unapproved') })), /Unapproved RPK/)
  assert.throws(() => verify(fixture({ 'resources.json': json({version: 2, resources: {'@logo.png': 'res/logo.png'}}) })), /resource index/)
})

test('Beta payload must have Beta package and both localized Beta names; Stable rejects it', () => {
  const betaStrings = {
    'en-US.json': { app_name: 'Driving HUD Beta', setup: 'current' },
    'zh-CN.json': { app_name: '驾驶 HUD Beta', setup: 'current' },
  }
  const beta = fixture({
    'manifest.json': json({ package: 'dev.googlemaphud.rayneoio.beta', version, icon: RELEASE_ICON }),
    ...Object.fromEntries(Object.entries(betaStrings).map(([locale, value]) => [`res/strings/${locale}`, json(value)])),
  })
  assert.equal(verifyCandidateContents(beta, { version, strings: betaStrings, expectedIconHash, channel: 'beta' }).version, version)
  assert.throws(() => verify(beta), /mismatch/)
  assert.throws(() => verifyCandidateContents(fixture(), { version, expectedIconHash, channel: 'beta' }), /mismatch/)
  assert.throws(() => verifyCandidateContents(fixture({
    'manifest.json': json({ package: 'dev.googlemaphud.rayneoio.beta', version, icon: RELEASE_ICON }),
  }), { version, expectedIconHash, channel: 'beta' }), /localized/)
})
