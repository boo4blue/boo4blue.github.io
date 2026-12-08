# APK Factory

A mobile-friendly Android build service powered by GitHub Actions. Builds run in GitHub's cloud; no desktop computer is required to start a build or download the result.

## Start a build from a phone

1. Open the [APK Factory Builder page](https://boo4blue.github.io/apk-factory/) or [open the workflow directly](https://github.com/boo4blue/boo4blue.github.io/actions/workflows/apk-factory.yml).
2. Sign in to GitHub, select **Run workflow**, and enter the source repository, branch, project folder, project type and build variant.
3. Wait for both jobs to finish successfully.
4. Open the run's **Summary** or **Artifacts** section and download **APK Factory output**. Final artifacts are kept for 14 days.

The builder page is a phone-friendly launch screen. GitHub still requires an authenticated confirmation in its workflow form; the public page never stores a GitHub token.

## Build modes

| Mode | What it builds | Requirements |
|---|---|---|
| `webview` | Static HTML/CSS/JavaScript site wrapped as an Android WebView app | Selected folder contains `index.html` |
| `native-gradle` | Existing Android Gradle project | Gradle project that produces APKs under `build/outputs/apk/` |
| `godot` | Godot 4 Android export | Godot 4 project, export templates, and an export preset named `Android` in `export_presets.cfg` |
| `unity` | Unity Android build via GameCI | Unity project in this repository and a valid `UNITY_LICENSE` secret |
| `unreal-gradle` | Android Gradle project exported from Unreal | First export/package the Unreal project to an Android Gradle project; select the exported Gradle folder |

### Important engine boundaries

- **Godot:** the workflow installs a pinned Godot 4.4.1 editor and export templates. Your project must already contain a configured Android export preset named `Android`; engine plugins or custom export requirements may need extra configuration.
- **Unity:** uses the Unity GameCI builder and requires a valid Unity license file in the repository secret `UNITY_LICENSE`. To prevent handing that license to arbitrary third-party source repositories, Unity builds are restricted to this repository. Keep Unity project code and contributors trusted.
- **Unreal:** this lane builds an Unreal-generated Android Gradle export. It does **not** compile a raw `.uproject` or install the proprietary Unreal Engine on a GitHub-hosted runner. Full Unreal packaging needs a separately licensed, provisioned self-hosted runner or an equivalent cloud engine host.

## Private source repositories

Create a fine-grained GitHub token with **read-only Contents access** to only the private source repositories that need building. Add it to this repository as an Actions secret named:

- `APK_FACTORY_SOURCE_TOKEN`

The checkout action receives this token only for source checkout and uses `persist-credentials: false`; build scripts do not receive the token as an environment variable. Do not paste tokens into workflow inputs, source code, issues, or chat.

Public source repositories do not need this secret.

## Secure release signing

Release APKs are built in the first job without signing secrets. A separate, isolated job downloads the APK and signs it; project build scripts never receive the release keystore or passwords.

Add these Actions secrets to this repository:

- `APK_FACTORY_RELEASE_KEYSTORE_BASE64` — base64-encoded JKS or PKCS12 keystore file
- `APK_FACTORY_RELEASE_STORE_PASSWORD` — keystore password
- `APK_FACTORY_RELEASE_KEY_ALIAS` — signing key alias
- `APK_FACTORY_RELEASE_KEY_PASSWORD` — signing key password

Use your own long-term Android signing key and keep a secure backup. Do not rotate it casually: apps signed with a different key generally cannot update existing installs in place. Debug builds use a temporary Android debug key and are for testing, not production release continuity.

The factory fails a release build if the signing secrets are missing or incomplete. It does not generate a new production identity on each run.

## Automatic testing and recovery

- Every successful build is signature-checked, alignment-checked and inspected for Android package metadata.
- The second job starts an Android 15/API 35 emulator, installs each APK and launches its main activity. It fails on detected fatal launch crashes. This is a launch smoke test, not a full gameplay/UI test suite.
- Gradle builds get one safe recovery retry after a failure: generated Gradle outputs are cleaned and dependencies are refreshed. The helper never edits project source code.
- A diagnostic helper classifies common Gradle, Android SDK, Java, manifest, Unity-license and Godot-export errors. It does not rewrite code or claim to fix errors it cannot safely repair.

## Security and storage

- Repository permissions are read-only.
- Source checkout credentials are not persisted.
- Release signing happens in a separate job with no project source checkout.
- Private-source tokens are used only by the checkout action.
- APKs are uploaded as workflow artifacts, not committed to the website repository.
- Intermediate unsigned artifacts are retained for one day; final verified artifacts are retained for 14 days.
- Do not put secrets in source repositories or workflow inputs.

## Smoke-test fixture

`cloud-pc/apk-factory/test-fixture/` is a small static website used for repeatable WebView build tests. It is not a production app.

## Links

- [Open APK Factory Builder](https://boo4blue.github.io/apk-factory/)
- [Run workflow](https://github.com/boo4blue/boo4blue.github.io/actions/workflows/apk-factory.yml)
- [Build history](https://github.com/boo4blue/boo4blue.github.io/actions)
