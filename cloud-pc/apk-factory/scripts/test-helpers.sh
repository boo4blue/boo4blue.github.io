#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
python3 -m py_compile "$ROOT/cloud-pc/apk-factory/scripts/diagnose-build.py"
printf '%s\n' 'Could not resolve com.example:missing:1.0' \
  | python3 "$ROOT/cloud-pc/apk-factory/scripts/diagnose-build.py" \
  | grep -q 'Dependency/network resolution'
mkdir -p "$TMP/bin" "$TMP/project"
cat > "$TMP/bin/gradle" <<'SH'
#!/usr/bin/env bash
printf '%s\n' "$*" > "$FAKE_GRADLE_ARGS"
SH
chmod +x "$TMP/bin/gradle"
export FAKE_GRADLE_ARGS="$TMP/gradle-args.txt"
PATH="$TMP/bin:$PATH" bash "$ROOT/cloud-pc/apk-factory/scripts/retry-gradle.sh" "$TMP/project" assembleDebug
grep -q -- '--refresh-dependencies clean assembleDebug' "$FAKE_GRADLE_ARGS"
echo "APK Factory helper tests passed."
