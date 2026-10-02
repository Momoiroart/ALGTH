/* Test fixture for a box in the code (E17); not a POSN question.
   Instrumented twin of fixture-e17.c: same statements in the same order; every statement is followed by a tr_*
   record that names the DISPLAY line:
   4 int k, y, sum = 0;  5 for(k = 1; k < 10; k++)  7 y = 2*k + 1;  8 sum = sum + y;  9 printf("%d ", y);
   11 printf("\nsum = %d\n", sum);
   The tests box the loop's bound 10 on line 5 (its value is the answer: k runs 1 to 9; two characters, so the box
   moves k++ after it) or the expression 2*k + 1 on line 7 (the answer is the sum of the numbers line 9 prints:
   3 + 5 + ... + 19 = 99). */
#include "trace.h"
int main(void)
{
    int k, y, sum = 0;
    tr_step(4, "decl", "int k, y, sum = 0;"); tr_u("k"); tr_u("y"); tr_i("sum", sum); tr_end();
    for(k = 1, (tr_step(5, "init", "k = 1"), tr_i("k", k), tr_end());
        tr_cond(5, "k < 10", k < 10);
        k++, (tr_step(5, "update", "k++"), tr_i("k", k), tr_end()))
    {
        y = 2*k + 1;    tr_step(7, "assign", "y = 2*k + 1;");   tr_i("y", y);     tr_end();
        sum = sum + y;  tr_step(8, "assign", "sum = sum + y;"); tr_i("sum", sum); tr_end();
        tr_out(9, "printf(\"%d \", y);", "%d ", y);
    }
    tr_out(11, "printf(\"\\nsum = %d\\n\", sum);", "\nsum = %d\n", sum);
    return 0;
}
