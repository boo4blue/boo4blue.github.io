# APK Factory

A reusable, phone-friendly Android build lane powered by GitHub Actions. It reuses this repository's existing GitHub-hosted runner infrastructure without modifying the existing Boo's Cloud PC workflow.

## Start a build

1. Open **Actions → Android APK Factory → Run workflow**.
2. Enter the public source repository in `owner/repository` format and its branch or tag.
3. Set the project path inside that repository.
4. Choose **Native Gradle** for an existing Android Gradle project, or **WebView** to package a static HTML/CSS/JavaScript site as an Android app.
5. Choose Debug for a normal installable test APK. Debug APKs are signed with the generated Android debug key.
6. Open the completed run and download the **APK Factory output** artifact.

The workflow also runs a smoke build of the included WebView fixture whenever the factory workflow or fixture changes.

## Build modes

- **Native Gradle:** builds an existing Android Gradle project using its Gradle wrapper when present, otherwise the pinned Gradle distribution installed by the workflow. The project must produce an APK under a Gradle `build/outputs/apk/` directory.
- **WebView:** creates a minimal Android application around the selected folder's `index.html`, CSS, JavaScript, and static assets. It does not require the source website to contain Android or Gradle files.

## Signing

- Debug builds use the Gradle-generated debug keystore and are verified with Android's `apksigner`.
- Release builds must already be signed by the source Gradle project or have the four repository Actions secrets configured: `APK_SIGNING_KEYSTORE_BASE64`, `APK_SIGNING_KEY_ALIAS`, `APK_SIGNING_KEY_PASSWORD`, and `APK_SIGNING_STORE_PASSWORD`. Never put keystore material or passwords in source files or workflow inputs.
- A debug APK and a release APK signed with different keys cannot update each other in place. Android requires the same signing identity for updates.

## Safety and storage

- APK binaries are uploaded as short-lived GitHub Actions artifacts; they are not committed into the website repository.
- Source repositories are checked out read-only. The workflow has `contents: read` permission and does not push, publish releases, or modify source projects.
- The workflow accepts public repositories. Private source repositories require a separately authorized read-only checkout credential; do not paste a token into workflow inputs.
- Inputs are validated before being used in shell commands or generated Android configuration.
- The included fixture is a small smoke-test website, not a production app.

## Limits

This is a cloud build lane, not a full Android emulator farm. Every run gets a fresh GitHub-hosted runner; Gradle dependency caching reduces repeat setup. Emulator-based UI testing remains a separate optional step using the existing Cloud PC emulator work.
