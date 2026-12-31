#!/bin/sh
# Installe l'appli dans un téléphone Android simulé, coupe le réseau, l'ouvre et prend des captures.
set -e
mkdir -p captures; A=com.missaouifamily.jasmin2
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell svc wifi disable; adb shell svc data disable
adb logcat -c; adb shell am start -W -n $A/.MainActivity; sleep 25
adb exec-out screencap -p > captures/android-1-menu.png
node test/pilote-android.mjs || E=1
adb logcat -d > captures/android-journal.txt
if grep -E "FATAL EXCEPTION|ANR in $A" captures/android-journal.txt; then exit 1; fi
exit ${E:-0}
