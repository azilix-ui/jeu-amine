#!/bin/sh
# Installe l'appli dans un téléphone Android simulé, coupe le réseau, l'ouvre et prend des captures.
set -e
mkdir -p captures; A=com.missaouifamily.jasmin2
# le lanceur du téléphone simulé se fige parfois : son message volerait le bouton Retour
L=com.google.android.apps.nexuslauncher; adb shell settings put global hide_error_dialogs 1; adb shell am force-stop $L
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell svc wifi disable; adb shell svc data disable
adb shell settings put secure immersive_mode_confirmations confirmed; adb logcat -c; adb shell am start -W -n $A/.MainActivity; sleep 25
adb exec-out screencap -p > captures/android-1-menu.png
adb shell am force-stop $L
node test/pilote-android.mjs || E=1
# la version à distribuer (code réduit), signée ici avec une clé jetable : elle doit s'ouvrir aussi
B=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
"$B/zipalign" -p -f 4 android/app/build/outputs/apk/release/app-release-unsigned.apk essai.apk
"$B/apksigner" sign --ks "$HOME/.android/debug.keystore" --ks-pass pass:android essai.apk
adb uninstall $A; adb install essai.apk; adb shell am start -W -n $A/.MainActivity; sleep 20
adb exec-out screencap -p > captures/android-6-distribution.png
adb logcat -d > captures/android-journal.txt
if grep -E "FATAL EXCEPTION|ANR in $A" captures/android-journal.txt; then exit 1; fi
exit ${E:-0}
