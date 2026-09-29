/* Instrumented twin of posn-2567m-q1.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line AS PRINTED on the paper (Xcode numbers 8-17,
   so the lesson's firstLine is 8):
   12 int x,sum = 0;  13 for(x = -1;x<=100;x++)  14 sum = sum+x;  15 printf("Sum = %d\n",sum);
   (the paper has no conio.h/getch(), so there is no 'wait' step; return 0 is not recorded)
   The for body gets braces only so it can hold the record for line 14. */
#include "trace.h"

int main(void)
{
    int x,sum = 0;
    tr_step(12, "decl", "int x,sum = 0;"); tr_u("x"); tr_i("sum", sum); tr_end();
    for(x = -1, (tr_step(13, "init", "x = -1"), tr_i("x", x), tr_end());
        tr_cond(13, "x<=100", x<=100);
        x++, (tr_step(13, "update", "x++"), tr_i("x", x), tr_end()))
    {
        sum = sum+x;  tr_step(14, "assign", "sum = sum+x;"); tr_i("sum", sum); tr_end();
    }
    tr_out(15, "printf(\"Sum = %d\\n\",sum);", "Sum = %d\n", sum);
    return 0;
}
