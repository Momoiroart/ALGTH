/* Test fixture for nested loops (E13); not a POSN question.
   Instrumented twin of fixture-e13.c: same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line:
   4 int y, x, s = 0;  5 for(y=1;y<=3;y++)  7 for(x=1;x<=2;x++)  8 s = s+x;  9 if(y==2)
   10 while(s>4)  11 s = s-4;  12 printf("%d ",s);  14 printf("\n");
   The for on line 7 runs 2 passes in every round of line 5 (equal bands); the while on line 10 runs only
   when y is 2, so a column for its end is sparse. Braces are added around the unbraced bodies only so each
   body can carry its record. */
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
            tr_cond(7, "x<=2", x<=2);
            x++, (tr_step(7, "update", "x++"), tr_i("x", x), tr_end()))
            { s = s+x; tr_step(8, "assign", "s = s+x;"); tr_i("s", s); tr_end(); }
        if(tr_cond(9, "y==2", y==2))
            while(tr_cond(10, "s>4", s>4))
                { s = s-4; tr_step(11, "assign", "s = s-4;"); tr_i("s", s); tr_end(); }
        tr_out(12, "printf(\"%d \",s);", "%d ", s);
    }
    tr_out(14, "printf(\"\\n\");", "\n");
    return 0;
}
