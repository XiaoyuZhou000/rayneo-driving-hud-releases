# Contributing to Driving HUD on RayNeo iO

Thank you for helping improve Driving HUD on RayNeo iO. This is an independent RayNeo iO application and optional Android Driving HUD Companion.

## Before contributing

- Start from the appropriate active branch and open an issue or discussion for substantial changes.
- Keep changes small and explain what changed, why, and how it was tested. Contributions to original project code are offered under the [MIT License](LICENSE); do not contribute content you are not authorized to license. Keep original third-party notices intact.
- You may use development tools, including AI-assisted tools, but review and test all submitted code. The contributor is responsible for the correctness, security and provenance of their changes.

## How Companion pull requests are integrated

Open your pull request against this repository's `main` branch. Maintainers review
the proposal here, then import the reviewed commits into the private development
repository, preserving contributor attribution. Companion contributions land in
the development repository before the next applicable Stable or Beta release
syncs them back to public `main`. The original PR can be closed with a link to the
published change once it is available.

## Development and tests

- Follow the [README](README.md) setup and build instructions. Use `npm run check` and `npm test` for Rapp changes.
- For Companion changes, run `cd android` and `./gradlew testDebugUnitTest` (`.\gradlew.bat testDebugUnitTest` on Windows).
- Use simulated data or a stationary setup. Never test while driving; on-road validation must be conducted by a passenger with a separate driver.
- Preserve the Native fallback and privacy-by-design behavior. Treat missing or stale data as unavailable rather than inventing speed, course or navigation instructions.

## Privacy and security

Do not commit private signing keys, credentials, personal device identifiers, location coordinates, route recordings, raw notifications or unreviewed test logs. Keep local `probe-data/` private. Never include private keys in a bug report or pull request.

Report sensitive issues using the private channel in [SECURITY.md](SECURITY.md), rather than a public issue. For general feedback use the project issue tracker when available.
