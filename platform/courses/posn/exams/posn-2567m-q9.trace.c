/* Instrumented twin of posn-2567m-q9.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line AS PRINTED on the paper (Xcode numbers 8-23,
   so the lesson's firstLine is 8):
   9 int x,y,m;  11 for(y=6; y > 0; y = y-2)  13 for(x = 2; x < 5; x++)  15 m = x+y+1;  16 if((x+y) > 6)
   17 m = m - (x+y);  18 printf("  %d",m);  20 printf("\n");  (return 0 is not recorded)
   x, y and m are globals: they hold 0 before main starts, so their record is the first step of main. The outer for's
   y = y-2 is its update step, like an x++. The if's body gets braces only so it can hold its record. */
#include "trace.h"
int x,y,m;
int main(void) {
    tr_step(9, "decl", "int x,y,m;"); tr_i("x", x); tr_i("y", y); tr_i("m", m); tr_end();
    for(y=6, (tr_step(11, "init", "y=6"), tr_i("y", y), tr_end());
        tr_cond(11, "y > 0", y > 0);
        y = y-2, (tr_step(11, "update", "y = y-2"), tr_i("y", y), tr_end()))
    {
        for(x = 2, (tr_step(13, "init", "x = 2"), tr_i("x", x), tr_end());
            tr_cond(13, "x < 5", x < 5);
            x++, (tr_step(13, "update", "x++"), tr_i("x", x), tr_end()))
        {
            m = x+y+1;  tr_step(15, "assign", "m = x+y+1;"); tr_i("m", m); tr_end();
            if(tr_cond(16, "(x+y) > 6", (x+y) > 6))
                { m = m - (x+y);  tr_step(17, "assign", "m = m - (x+y);"); tr_i("m", m); tr_end(); }
            tr_out(18, "printf(\"  %d\",m);", "  %d", m);
        }
        tr_out(20, "printf(\"\\n\");", "\n");
    }
    return 0;
}
