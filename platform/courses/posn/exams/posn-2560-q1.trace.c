/* Instrumented twin of posn-2560-q1.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   5 int x,y,sum = 0;  6 for(x=0;x<=10;x++)  8 y = x*2;  9 sum = sum + y;  10 y = y+1;
   13 printf("%d\n",sum);  14 getch();  (getch prints nothing; recorded as a 'wait' step only) */
#include "trace.h"
int main(void)
{
    int x,y,sum = 0;
    tr_step(5, "decl", "int x,y,sum = 0;"); tr_u("x"); tr_u("y"); tr_i("sum", sum); tr_end();
    for(x=0, (tr_step(6, "init", "x=0"), tr_i("x", x), tr_end());
        tr_cond(6, "x<=10", x<=10);
        x++, (tr_step(6, "update", "x++"), tr_i("x", x), tr_end()))
    {
        y = x*2;        tr_step(8, "assign", "y = x*2;");       tr_i("y", y);     tr_end();
        sum = sum + y;  tr_step(9, "assign", "sum = sum + y;"); tr_i("sum", sum); tr_end();
        y = y+1;        tr_step(10, "assign", "y = y+1;");      tr_i("y", y);     tr_end();
    }
    tr_out(13, "printf(\"%d\\n\",sum);", "%d\n", sum);
    tr_step(14, "wait", "getch();"); tr_end();
    return 0;
}
