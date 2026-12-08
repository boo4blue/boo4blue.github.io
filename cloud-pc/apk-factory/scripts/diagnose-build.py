#!/usr/bin/env python3
"""Classify common Android build failures without changing project source."""
import re
import sys
from pathlib import Path

text = sys.stdin.read()
rules = [
    ("Dependency/network resolution", r"Could not resolve|Could not GET|UnknownHostException|Connection timed out|Read timed out|429 Too Many Requests"),
    ("Android SDK / build-tools", r"SDK location not found|failed to find target|Build Tools revision|platforms;android"),
    ("Java / Gradle compatibility", r"Unsupported class file major version|requires Java|JVM target|Could not determine java version"),
    ("Manifest / Android resource", r"AndroidManifest.xml|AAPT: error|resource .* not found|Manifest merger failed"),
    ("Kotlin / Java compilation", r"Compilation error|e: .*\.kt:|error: .*\.java:|compile.* failed"),
    ("Unity license or activation", r"Unity license|No valid Unity Editor license|License activation failed"),
    ("Godot export configuration", r"Export preset|export template|Android SDK path|No export template"),
]
matches = [name for name, pattern in rules if re.search(pattern, text, re.I)]
if matches:
    print("## Build diagnosis")
    for name in matches:
        print(f"- Likely issue: {name}")
    print("- Safe recovery: retry once with a clean Gradle output directory and refreshed dependencies where applicable.")
    print("- No source-code edits were made automatically.")
else:
    print("## Build diagnosis")
    print("- No known failure signature matched. Inspect the complete job log.")
    print("- No source-code edits were made automatically.")
