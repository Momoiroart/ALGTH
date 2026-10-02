/* Instrumented twin of posn-2567m-q8.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the line AS PRINTED on the exam paper. The paper numbers its
   code from 7 (exams/posn-2567m-q8.first-line = 7, firstLine E5): display line 1 is printed line 7.
   8 int x,y,sum = 0;  9 int m = 5;  11 for (x = 0; x < 6; x++)  12 for(y = 2; y <= 12; y++)
   14 if (((x+y)%4)==0)  15 m = x;  16 sum = sum + m;  18 printf("sum = %d \n",sum);
   The paper prints a box where this program has 12 (E17): the one bound that makes the run print sum = 168.
   x, y, sum and m are globals: C gives them their starting values (x, y, sum 0; m 5) before main
   starts, so their records are the first steps of main, with the values the program really holds.
   The if gets braces only so its body can hold the record for line 15; the condition is the printed
   expression, evaluated once inside tr_cond. */
#include "trace.h"
int x,y,sum = 0;
int m = 5;
int main(void) {
    tr_step(8, "decl", "int x,y,sum = 0;"); tr_i("x", x); tr_i("y", y); tr_i("sum", sum); tr_end();
    tr_step(9, "decl", "int m = 5;"); tr_i("m", m); tr_end();
    for (x = 0, (tr_step(11, "init", "x = 0"), tr_i("x", x), tr_end());
         tr_cond(11, "x < 6", x < 6);
         x++, (tr_step(11, "update", "x++"), tr_i("x", x), tr_end()))
        for(y = 2, (tr_step(12, "init", "y = 2"), tr_i("y", y), tr_end());
            tr_cond(12, "y <= 12", y <= 12);
            y++, (tr_step(12, "update", "y++"), tr_i("y", y), tr_end()))
        {
            if (tr_cond(14, "((x+y)%4)==0", ((x+y)%4)==0))
            {
                m = x;  tr_step(15, "assign", "m = x;"); tr_i("m", m); tr_end();
            }
            sum = sum + m;  tr_step(16, "assign", "sum = sum + m;"); tr_i("sum", sum); tr_end();
        }
    tr_out(18, "printf(\"sum = %d \\n\",sum);", "sum = %d \n", sum);
    return 0;
}
