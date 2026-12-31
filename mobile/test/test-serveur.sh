#!/bin/sh
# Teste api/jasmin_mobile.php sur une base neuve : sh test/test-serveur.sh
cd "$(dirname "$0")/../.." || exit 1
export JASMIN_DONNEES="$(mktemp -d)"; php -S 127.0.0.1:8931 -t . >/dev/null 2>&1 & P=$!; trap 'kill $P; rm -rf "$JASMIN_DONNEES"' EXIT; sleep 1
U=http://127.0.0.1:8931/api/jasmin_mobile.php; N=0
p(){ curl -s --noproxy 127.0.0.1 -X POST -d "$1" $U; }; v(){ case "$2" in *"$3"*) echo "ok   $1";; *) echo "RATÉ $1 : $2"; N=1;; esac; }
j(){ php -r 'echo json_decode($argv[1])->jeton ?? "";' "$1"; }
A=$(p '{"a":"creer","pseudo":"Lynx7","code":"123456"}'); v création "$A" jeton; J=$(j "$A")
v 'pseudo déjà pris (casse)' "$(p '{"a":"creer","pseudo":"LYNX7","code":"111111"}')" pris
v 'gros mot refusé' "$(p '{"a":"creer","pseudo":"C0nnard","code":"111111"}')" '"pseudo"'
v 'code trop court' "$(p '{"a":"creer","pseudo":"Abc","code":"12"}')" '"code"'
v score "$(p "{\"a\":\"score\",\"jeton\":\"$J\",\"scores\":[{\"monde\":1,\"score\":5000}]}")" ok
p "{\"a\":\"score\",\"jeton\":\"$J\",\"scores\":[{\"monde\":1,\"score\":10}]}" >/dev/null
v 'le meilleur reste' "$(curl -s --noproxy 127.0.0.1 "$U?a=classement&monde=1")" '"score":5000'
v 'score impossible refusé' "$(p "{\"a\":\"score\",\"jeton\":\"$J\",\"scores\":[{\"monde\":1,\"score\":9999999}]}")" '"scores"'
v 'jeton faux refusé' "$(p '{"a":"charge","jeton":"x"}')" '"jeton"'
v sauve "$(p "{\"a\":\"sauve\",\"jeton\":\"$J\",\"rev\":0,\"donnees\":{\"jasmin\":{\"best\":{}}}}")" ok
v 'ancienne version refusée' "$(p "{\"a\":\"sauve\",\"jeton\":\"$J\",\"rev\":0,\"donnees\":{}}")" '"rev"'
B=$(p '{"a":"connexion","pseudo":"lynx7","code":"123456"}'); v 'autre appareil' "$B" jeton; v 'partie retrouvée, { } gardé' "$(p "{\"a\":\"charge\",\"jeton\":\"$(j "$B")\"}")" '{"best":{}}'
for i in 1 2 3 4 5 6 7 8; do p '{"a":"connexion","pseudo":"lynx7","code":"000000"}' >/dev/null; done; v 'trop d'"'"'essais' "$(p '{"a":"connexion","pseudo":"lynx7","code":"123456"}')" attends
v suppression "$(p "{\"a\":\"supprimer\",\"jeton\":\"$J\"}")" ok; v 'tout est effacé' "$(curl -s --noproxy 127.0.0.1 "$U?a=classement&monde=1")" '"liste":[]'; v 'jeton effacé' "$(p "{\"a\":\"charge\",\"jeton\":\"$(j "$B")\"}")" '"jeton"'
v 'infos vides' "$(curl -s --noproxy 127.0.0.1 "$U?a=infos")" '"versions":{}'; v 'page vie privée' "$(curl -s --noproxy 127.0.0.1 "$U?a=confidentialite")" 'vie privée'
exit $N
