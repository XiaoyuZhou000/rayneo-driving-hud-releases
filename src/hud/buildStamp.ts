import manifest from '../../manifest.json' with { type: 'json' }

// The packer bundles the manifest version into both dev and release HUD builds.
// Send the complete version (including versionCode) in hello for test logs.
export const BUILD_STAMP = manifest.version
