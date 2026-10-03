/* Instrumented twin of posn-2567m-q4.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line AS PRINTED on the paper (Xcode numbers 8-22,
   so the lesson's firstLine is 8):
   11 int mx = 0,my = 1,x,fib = 0;  12 for(x=0; x< 17 ; x++)  14 fib = mx+my;  15 mx = my;  16 my = fib;
   17 printf("%d ",fib);  19 printf("Ans = %d\n",fib);  (no conio.h/getch(), so no 'wait' step; return 0 is not
   recorded)
   The paper prints a box where this program has 17 (E17): 17 is the one bound that makes line 19 print
   Ans = 2584 (16 prints Ans = 1597 and 18 prints Ans = 4181; scratch builds, not shipped). */
#include "trace.h"

int main(void) {
    int mx = 0,my = 1,x,fib = 0;
    tr_step(11, "decl", "int mx = 0,my = 1,x,fib = 0;"); tr_i("mx", mx); tr_i("my", my); tr_u("x"); tr_i("fib", fib); tr_end();
    for(x=0, (tr_step(12, "init", "x=0"), tr_i("x", x), tr_end());
        tr_cond(12, "x< 17", x< 17);
        x++, (tr_step(12, "update", "x++"), tr_i("x", x), tr_end()))
    {
        fib = mx+my;  tr_step(14, "assign", "fib = mx+my;"); tr_i("fib", fib); tr_end();
        mx = my;      tr_step(15, "assign", "mx = my;");     tr_i("mx", mx);   tr_end();
        my = fib;     tr_step(16, "assign", "my = fib;");    tr_i("my", my);   tr_end();
        tr_out(17, "printf(\"%d \",fib);", "%d ", fib);
    }
    tr_out(19, "printf(\"Ans = %d\\n\",fib);", "Ans = %d\n", fib);
    return 0;
}
