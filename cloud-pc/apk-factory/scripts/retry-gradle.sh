#!/usr/bin/env bash
set -euo pipefail
# Safe retry helper: only cleans generated Gradle output and refreshes dependencies.
# It never edits project source files or attempts speculative code rewrites.
BUILD_DIR="${1:?usage: apk-factory-recovery.sh BUILD_DIR TASK}"
TASK="${2:?usage: apk-factory-recovery.sh BUILD_DIR TASK}"
cd "$BUILD_DIR"
echo "::notice::Retrying Gradle once after removing generated build outputs and refreshing dependencies."
if [[ -f ./gradlew ]]; then
  chmod +x ./gradlew
  ./gradlew --no-daemon --stacktrace --refresh-dependencies clean "$TASK"
else
  gradle --no-daemon --stacktrace --refresh-dependencies clean "$TASK"
fi
