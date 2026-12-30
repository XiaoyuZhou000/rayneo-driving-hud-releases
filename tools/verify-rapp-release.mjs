#!/usr/bin/env node
// Validate a signed Rapp before it becomes the accepted release candidate.
import { readFileSync } from 'node:fs'
import { createHash, createPublicKey } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { parseArgs } from 'node:util'
import { rpkChannel, STABLE_SIGNER, expectedRpkSigner, verifySignatureVerdict } from './rpk-channels.mjs'

// Use the pinned SDK's own ZIP dependency; no new runtime dependency.
const sdkRequire = createRequire(new URL('../node_modules/@rayneo/rapp-pack/package.json', import.meta.url))
const { unzipSync } = sdkRequire('fflate')
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
export const RELEASE_PACKAGE = rpkChannel('stable').appId
export const RELEASE_ICON = 'res/driving-hud-icon.png'
// White 60×60 line art on transparency, matching the RayNeo entry icon.
export const RELEASE_ICON_SHA256 = '1667646dd8ac40ccfad40f4503fa2c724b8068e3a031ae7c2dccff07bda07bff'
export const RELEASE_NAMES = rpkChannel('stable').names

export function verifyCandidateContents(archive, { version, strings, expectedIconHash = RELEASE_ICON_SHA256, channel = 'stable' }) {
  const config = rpkChannel(channel)
  const files = unzipSync(archive)
  const allowedResources = new Set([RELEASE_ICON, ...Object.keys(config.names).map(locale => `res/strings/${locale}`)])
  const allowedEntries = new Set([...allowedResources, 'manifest.json', 'main.js', 'resources.json', 'META-INF/rpk-signature.json', 'res/', 'res/strings/', 'META-INF/'])
  for (const name of Object.keys(files)) {
    if (!allowedEntries.has(name)) throw Error(`Unapproved RPK resource or entry: ${name}`)
  }
  const read = name => {
    if (!files[name]) throw Error(`Missing RPK entry: ${name}`)
    return Buffer.from(files[name])
  }
  const manifest = JSON.parse(read('manifest.json').toString('utf8'))
  if (manifest.package !== config.appId || manifest.version !== version || manifest.icon !== RELEASE_ICON) {
    throw Error('RPK package, version or icon reference mismatch')
  }
  if (sha256(read(RELEASE_ICON)) !== expectedIconHash) throw Error('RPK approved icon checksum mismatch')
  const resourceIndex = JSON.parse(read('resources.json').toString('utf8'))
  if (resourceIndex.version !== 2 || JSON.stringify(resourceIndex.resources) !== JSON.stringify({ '@driving-hud-icon.png': RELEASE_ICON })) {
    throw Error('RPK resource index contains unapproved resources')
  }
  for (const [locale, appName] of Object.entries(config.names)) {
    const packaged = JSON.parse(read(`res/strings/${locale}`).toString('utf8'))
    if (packaged.app_name !== appName ||
        (strings?.[locale] && JSON.stringify(packaged) !== JSON.stringify(strings[locale]))) {
      throw Error(`RPK localized strings mismatch: ${locale}`)
    }
  }
  const code = read('main.js').toString('utf8')
  // Corroboration, not a semantic execution test of the HUD handshake.
  if (!code.includes(JSON.stringify(version)) || /p3-hud-\d+\.\d+\.\d+/.test(code)) {
    throw Error('RPK bundled build stamp is missing or stale; rebuild from current source')
  }
  return manifest
}

export function verifyRappRelease(file, root = process.cwd(), { channel = 'stable', betaKeyId = process.env.RPK_BETA_KEY_ID } = {}) {
  const config = rpkChannel(channel)
  expectedRpkSigner(channel, betaKeyId)
  const version = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8')).version
  if (!/^\d+\.\d+\.\d+\+\d+$/.test(version)) throw Error('Unexpected Rapp version format')
  const strings = Object.fromEntries(Object.entries(config.names).map(([locale, appName]) => [
    locale, { ...JSON.parse(readFileSync(join(root, 'res', 'strings', locale), 'utf8')), app_name: appName },
  ]))
  const archive = readFileSync(file)
  verifyCandidateContents(archive, { version, strings, channel })
  const publicKey = createPublicKey({ key: readFileSync(join(root, 'developer-public.spki.der')), format: 'der', type: 'spki' }).export({ format: 'jwk' })
  if (publicKey.kty !== 'OKP' || publicKey.crv !== 'Ed25519') throw Error('Expected Ed25519 release public key')
  const stableSigner = `sha256:${sha256(Buffer.from(publicKey.x, 'base64url'))}`
  if (stableSigner !== STABLE_SIGNER) throw Error('Committed Stable public key differs from the approved signer')
  const result = spawnSync(process.execPath, [
    join(root, 'node_modules/@rayneo/rapp-pack/packer/cli.mjs'), 'verify', resolve(file), '--json',
  ], { encoding: 'utf8', cwd: root })
  if (result.status !== 0) throw Error('RPK cryptographic verification failed')
  const verdict = JSON.parse(result.stdout)
  return verifySignatureVerdict(verdict, { channel, betaKeyId, version, archiveSha256: sha256(archive) })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values, positionals } = parseArgs({
    options: { channel: { type: 'string', default: 'stable' } },
    allowPositionals: true,
  })
  if (positionals.length !== 1) throw Error('Usage: node tools/verify-rapp-release.mjs <signed.rpk> [--channel stable|beta]')
  console.log(JSON.stringify(verifyRappRelease(positionals[0], process.cwd(), { channel: values.channel }), null, 2))
}
