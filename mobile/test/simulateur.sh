#!/bin/sh
# Installe l'appli dans un iPhone ou un iPad simulé, l'ouvre et prend une capture : sh test/simulateur.sh iPhone
set -e
G=$1; APP=sortie/Build/Products/Debug-iphonesimulator/App.app; mkdir -p captures
ID=$(xcrun simctl list devices available | grep "$G" | head -1 | grep -oE '[0-9A-F-]{36}'); xcrun simctl list devices available | grep "$ID"
dit(){ echo "$(date +%T) $1"; }
dit démarrage; xcrun simctl boot "$ID"; perl -e 'alarm 420; exec @ARGV' xcrun simctl bootstatus "$ID" -b | tail -2
dit installation; xcrun simctl install "$ID" $APP
dit ouverture; xcrun simctl launch "$ID" com.missaouifamily.jasmin2; sleep 30
xcrun simctl io "$ID" screenshot "captures/ios-$G.png"
xcrun simctl spawn "$ID" launchctl list | grep com.missaouifamily.jasmin2 && dit "ok   $G : l'appli est ouverte" || { dit "RATÉ $G : l'appli s'est fermée"; exit 1; }
