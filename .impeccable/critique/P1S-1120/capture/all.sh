cd /c/Users/wee__/AppData/Local/Temp/claude-probe/p1s
for l in en th; do
  for s in "360 800 1" "375 812 1" "390 844 1" "768 1024 1" "1366 768 1" "1440 900 1" "1920 1080 1" "2560 1440 1" "3840 2160 2"; do
    set -- $s
    node lesson-shot.mjs $1 $2 $l s1 $3 > shots/lesson-$1-$l-s1.txt 2>&1; echo "lesson $1 $l $?"
    SECS=12 node signin-probe.mjs $1 $2 $l s1 $3 gpu > shots/signin-$1-$l-s1.txt 2>&1; echo "signin $1 $l $?"
    OPEN=1 SECS=8 node signin-probe.mjs $1 $2 $l s1form $3 gpu > shots/signinform-$1-$l-s1.txt 2>&1; echo "form $1 $l $?"
  done
done
echo ALLDONE
