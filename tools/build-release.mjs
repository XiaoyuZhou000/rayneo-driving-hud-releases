#!/usr/bin/env node
// Build a Stable or Beta candidate from the development manifest; restore all
// temporarily changed source files even when signing or verification fails.
// Stable retains the existing release identity; Beta requires an independent key.
// The SDK reads the passphrase directly from the terminal or inherited fd 0.
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, mkdtempSync, renameSync, copyFileSync, unlinkSync, rmdirSync } from 'node:fs'
import { join, basename, dirname, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { parseArgs } from 'node:util'
import { DEV_PACKAGE, rpkChannel, expectedRpkSigner } from './rpk-channels.mjs'
import { verifyRappRelease, RELEASE_ICON, RELEASE_ICON_SHA256 } from './verify-rapp-release.mjs'

const { values: options } = parseArgs({ options: {
  channel: { type: 'string', default: 'stable' },
  'signing-profile': { type: 'string' },
  'passphrase-fd': { type: 'string' },
  output: { type: 'string' },
} })
const channel = options.channel
const config = rpkChannel(channel)
const betaKeyId = process.env.RPK_BETA_KEY_ID
expectedRpkSigner(channel, betaKeyId)
if (options['passphrase-fd'] !== undefined && options['passphrase-fd'] !== '0') throw Error('Only --passphrase-fd 0 is supported')
const profile = options['signing-profile'] ?? (channel === 'beta' ? '.rapp/signing-beta.json' : undefined)
if (profile && !existsSync(profile)) throw Error('Signing profile does not exist; configure the selected channel first')

const root = process.cwd()
const manifestPath = join(root, 'manifest.json')
const stringsDir = join(root, 'res', 'strings')
const stringFiles = readdirSync(stringsDir).filter((f) => f.endsWith('.json')).map((f) => join(stringsDir, f))

const originals = new Map([manifestPath, ...stringFiles].map((p) => [p, readFileSync(p, 'utf8')]))
const touched = new Set()

function restore() {
  for (const path of touched) writeFileSync(path, originals.get(path))
}

function replace(path, text) {
  touched.add(path)
  writeFileSync(path, text)
}

let status = 1
let stageDir, staged
try {
  const manifest = JSON.parse(originals.get(manifestPath))
  if (manifest.package !== DEV_PACKAGE) {
    throw new Error(`manifest.json package is ${manifest.package}, expected ${DEV_PACKAGE}; refusing to build`)
  }
  if (!existsSync(join(root, RELEASE_ICON))) {
    throw new Error(`Missing approved release icon ${RELEASE_ICON}; copy the white transparent entry PNG before signing.`)
  }
  for (const name of readdirSync(join(root, 'res'), { withFileTypes: true })) {
    if (!(name.isFile() && name.name === basename(RELEASE_ICON)) && !(name.isDirectory() && name.name === 'strings')) {
      throw Error(`Unapproved resource res/${name.name}; remove or review it before signing.`)
    }
  }
  const iconDigest = createHash('sha256').update(readFileSync(join(root, RELEASE_ICON))).digest('hex')
  if (iconDigest !== RELEASE_ICON_SHA256) throw new Error('Release icon differs from the approved entry PNG; review before signing.')
  manifest.package = config.appId
  manifest.icon = RELEASE_ICON
  if (!/^\d+\.\d+\.\d+\+\d+$/.test(manifest.version)) throw new Error('Unexpected Rapp version format')
  const output = options.output ? resolve(options.output) : `build/signed/${config.slug}-${manifest.version}.rpk`
  if (options.output && existsSync(output)) throw Error('Explicit candidate output already exists; refusing to overwrite')
  replace(manifestPath, JSON.stringify(manifest, null, 2) + '\n')
  for (const p of stringFiles) {
    const strings = JSON.parse(originals.get(p))
    strings.app_name = config.names[basename(p)] ?? config.names['en-US.json']
    replace(p, JSON.stringify(strings, null, 2) + '\n')
  }
  console.log(`Building ${channel} (${config.appId}, on-device: ${config.names['en-US.json']})...`)
  mkdirSync(dirname(output), { recursive: true })
  stageDir = mkdtempSync(join(dirname(output), '.candidate-'))
  staged = join(stageDir, 'candidate.rpk')
  const result = spawnSync(process.execPath, [
    join(root, 'node_modules/@rayneo/rapp-pack/packer/cli.mjs'), 'build',
    ...(profile ? ['--signing-profile', resolve(profile)] : ['--mode', 'release']),
    ...(options['passphrase-fd'] ? ['--passphrase-fd', options['passphrase-fd']] : []), '--output', staged,
  ], {
    stdio: 'inherit',
  })
  if (result.status !== 0) throw Error(`rapp build exited with ${result.status ?? 1}`)
  const verified = verifyRappRelease(staged, root, { channel, betaKeyId })
  if (existsSync(output)) {
    const oldDigest = createHash('sha256').update(readFileSync(output)).digest('hex')
    if (oldDigest !== verified.sha256) {
      mkdirSync('build/signed/archive', { recursive: true })
      const backup = join('build/signed/archive', `${config.slug}-${manifest.version}-${oldDigest}.rpk`)
      if (!existsSync(backup)) copyFileSync(output, backup)
      else if (createHash('sha256').update(readFileSync(backup)).digest('hex') !== oldDigest) {
        throw Error('Existing RPK archive backup checksum mismatch')
      }
    }
  }
  renameSync(staged, output)
  status = 0
  console.log(`Release build verified: ${output} (SHA-256 ${verified.sha256}, trust ${verified.trust}).`)
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
} finally {
  try {
    restore()
  } finally {
    if (staged && existsSync(staged)) unlinkSync(staged)
    if (stageDir && existsSync(stageDir)) rmdirSync(stageDir)
  }
  console.log('manifest.json and res/strings restored.')
}
process.exit(status)
