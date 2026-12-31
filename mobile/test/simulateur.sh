#!/bin/sh
# Installe l'appli dans un iPhone et un iPad simulés, l'ouvre et prend des captures.
set -e
mkdir -p captures; APP=sortie/Build/Products/Debug-iphonesimulator/App.app
for G in iPhone iPad; do
  ID=$(xcrun simctl list devices available | grep "$G" | head -1 | grep -oE '[0-9A-F-]{36}'); xcrun simctl boot "$ID"; xcrun simctl bootstatus "$ID" -b >/dev/null
  xcrun simctl install "$ID" $APP; xcrun simctl launch "$ID" com.missaouifamily.jasmin2; sleep 25
  xcrun simctl io "$ID" screenshot "captures/ios-$G.png"
  xcrun simctl spawn "$ID" launchctl list | grep -q com.missaouifamily.jasmin2 && echo "ok   $G : l'appli est ouverte" || { echo "RATÉ $G : l'appli s'est fermée"; exit 1; }
  xcrun simctl shutdown "$ID"
done
