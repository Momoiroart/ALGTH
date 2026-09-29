/* Test fixture for the replay's "Finish this loop" jump (E7) and for nested loops (E13); not a POSN question.
   Instrumented twin of fixture-batch3.c: same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line:
   4 int y, x, s = 0;  5 for(y=1;y<=3;y++)  7 for(x=1;x<=y;x++)  8 if(x%2==1)  9 s = s+x;
   10 printf("%d ",s);  12 printf("\n");
   The loop on line 7 runs inside the loop on line 5 (1, 2, then 3 passes); line 9 runs only when x is odd.
   Braces are added around the unbraced body of line 8 only so it can carry its record. */
#include "trace.h"
int main(void)
{
    int y, x, s = 0;
    tr_step(4, "decl", "int y, x, s = 0;"); tr_u("y"); tr_u("x"); tr_i("s", s); tr_end();
    for(y=1, (tr_step(5, "init", "y=1"), tr_i("y", y), tr_end());
        tr_cond(5, "y<=3", y<=3);
        y++, (tr_step(5, "update", "y++"), tr_i("y", y), tr_end()))
    {
        for(x=1, (tr_step(7, "init", "x=1"), tr_i("x", x), tr_end());
            tr_cond(7, "x<=y", x<=y);
            x++, (tr_step(7, "update", "x++"), tr_i("x", x), tr_end()))
            if(tr_cond(8, "x%2==1", x%2==1))
                { s = s+x; tr_step(9, "assign", "s = s+x;"); tr_i("s", s); tr_end(); }
        tr_out(10, "printf(\"%d \",s);", "%d ", s);
    }
    tr_out(12, "printf(\"\\n\");", "\n");
    return 0;
}
