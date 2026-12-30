// Release identity policy shared by local builds, CI and verification.
export const DEV_PACKAGE = 'dev.googlemaphud.rayneoio'
export const STABLE_SIGNER = 'sha256:93966a6696605d37e9a46fc1716e0b36f03cea30a48bb26afc4bcb7b9b31791d'
const channels = {
  stable: Object.freeze({
    appId: DEV_PACKAGE + '.release',
    names: Object.freeze({ 'en-US.json': 'Driving HUD', 'zh-CN.json': '驾驶 HUD' }),
    slug: 'driving-hud-on-rayneo-io',
  }),
  beta: Object.freeze({
    appId: DEV_PACKAGE + '.beta',
    names: Object.freeze({ 'en-US.json': 'Driving HUD Beta', 'zh-CN.json': '驾驶 HUD Beta' }),
    slug: 'driving-hud-on-rayneo-io-beta',
  }),
}
export function rpkChannel(channel = 'stable') {
  if (!Object.hasOwn(channels, channel)) throw Error('RPK channel must be stable or beta')
  return channels[channel]
}
export function expectedRpkSigner(channel = 'stable', betaKeyId) {
  rpkChannel(channel)
  if (channel === 'stable') return STABLE_SIGNER
  if (typeof betaKeyId !== 'string' || !/^sha256:[0-9a-f]{64}$/.test(betaKeyId)) {
    throw Error('Set RPK_BETA_KEY_ID to the independently recorded Beta public key ID')
  }
  if (betaKeyId === STABLE_SIGNER) throw Error('Stable and Beta RPK signing keys must differ')
  return betaKeyId
}
export function verifySignatureVerdict(verdict, { channel = 'stable', betaKeyId, version, archiveSha256 }) {
  const appId = rpkChannel(channel).appId
  const signer = expectedRpkSigner(channel, betaKeyId)
  const id = verdict?.identity
  if (!/^\d+\.\d+\.\d+\+\d+$/.test(version) ||
      verdict?.ok !== true || verdict.cryptographicallyValid !== true || !id ||
      id.appId !== appId || id.version !== version || id.versionCode !== Number(version.split('+')[1]) ||
      id.signerKeyId !== signer || id.archiveSha256 !== archiveSha256 ||
      id.signatureVersion !== 2 || id.signingPurpose !== 'application' ||
      id.appClass !== 'normal' || id.system !== false) {
    throw Error('RPK signature, signer or package identity mismatch')
  }
  return { version, sha256: id.archiveSha256, signer, trust: verdict.trust }
}
