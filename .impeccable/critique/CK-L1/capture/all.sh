# Coding Knight L1 self-score: every size x TH/EN, one browser at a time. Usage: bash all.sh <tag>
tag=${1:-s1}
for s in "1920 1080 1" "1440 900 1" "1366 768 1" "768 1024 1" "390 844 1" "375 812 1" "360 800 1" "2560 1440 1" "3840 2160 2"; do
  set -- $s
  for l in en th; do node ck-shot.mjs $1 $2 $l $tag $3 2>&1 | grep -a -v "^    at " | tail -1; done
done
echo ALLDONE
