/* Instrumented twin of posn-2560-q3.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   5 int x,sum = 0;  6 for(x=0;x<=60;x++)  8 if ((x%7)==0)  9 sum = sum+x;
   11 printf("%d\n",sum);  12 getch();  (getch prints nothing; recorded as a 'wait' step only)
   The if gets braces only so its body can hold the record for line 9; the condition is the
   printed expression, evaluated once inside tr_cond. */
#include "trace.h"
int main(void)
{
    int x,sum = 0;
    tr_step(5, "decl", "int x,sum = 0;"); tr_u("x"); tr_i("sum", sum); tr_end();
    for(x=0, (tr_step(6, "init", "x=0"), tr_i("x", x), tr_end());
        tr_cond(6, "x<=60", x<=60);
        x++, (tr_step(6, "update", "x++"), tr_i("x", x), tr_end()))
    {
        if (tr_cond(8, "(x%7)==0", (x%7)==0))
        {
            sum = sum+x;    tr_step(9, "assign", "sum = sum+x;"); tr_i("sum", sum); tr_end();
        }
    }
    tr_out(11, "printf(\"%d\\n\",sum);", "%d\n", sum);
    tr_step(12, "wait", "getch();"); tr_end();
    return 0;
}
