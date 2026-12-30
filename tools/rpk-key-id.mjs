#!/usr/bin/env node
// Derive the public RayNeo Ed25519 key ID from an encrypted PEM.
// Read one passphrase line from stdin; never print private key or passphrase.
import { readFileSync } from 'node:fs'
import { createHash, createPrivateKey, createPublicKey } from 'node:crypto'

try {
  if (process.argv.length !== 3) throw Error('Expected encrypted PEM path')
  const key = readFileSync(process.argv[2], 'utf8')
  if (!key.startsWith('-----BEGIN ENCRYPTED PRIVATE KEY-----')) throw Error('Expected encrypted private key')
  const passphrase = readFileSync(0, 'utf8').replace(/\r?\n$/, '')
  const jwk = createPublicKey(createPrivateKey({ key, passphrase })).export({ format: 'jwk' })
  if (jwk.kty !== 'OKP' || jwk.crv !== 'Ed25519') throw Error('Expected Ed25519')
  console.log('sha256:' + createHash('sha256').update(Buffer.from(jwk.x, 'base64url')).digest('hex'))
} catch {
  console.error('Unable to derive Ed25519 public key ID; check encrypted PEM and passphrase.')
  process.exitCode = 1
}
