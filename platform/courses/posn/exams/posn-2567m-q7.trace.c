/* Instrumented twin of posn-2567m-q7.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the line AS PRINTED on the exam paper. The paper numbers its
   code from 8 (exams/posn-2567m-q7.first-line = 8, firstLine E5): display line 1 is printed line 8.
   9 int x,y,sum = 0;  10 int m = 5;  12 for (x = 0; x < 10; x++)  13 for(y = 2; y <= 10; y++)
   15 if (((x+y)%7)==0)  16 m = x;  17 sum = sum + m + x;  19 printf("sum = %d \n",sum);
   (the paper has no conio.h/getch(), so there is no 'wait' step)
   x, y, sum and m are globals: C gives them their starting values (x, y, sum 0; m 5) before main
   starts, so their records are the first steps of main, with the values the program really holds.
   The if gets braces only so its body can hold the record for line 16; the condition is the printed
   expression, evaluated once inside tr_cond. */
#include "trace.h"
int x,y,sum = 0;
int m = 5;
int main(void) {
    tr_step(9, "decl", "int x,y,sum = 0;"); tr_i("x", x); tr_i("y", y); tr_i("sum", sum); tr_end();
    tr_step(10, "decl", "int m = 5;"); tr_i("m", m); tr_end();
    for (x = 0, (tr_step(12, "init", "x = 0"), tr_i("x", x), tr_end());
         tr_cond(12, "x < 10", x < 10);
         x++, (tr_step(12, "update", "x++"), tr_i("x", x), tr_end()))
        for(y = 2, (tr_step(13, "init", "y = 2"), tr_i("y", y), tr_end());
            tr_cond(13, "y <= 10", y <= 10);
            y++, (tr_step(13, "update", "y++"), tr_i("y", y), tr_end()))
        {
            if (tr_cond(15, "((x+y)%7)==0", ((x+y)%7)==0))
            {
                m = x;  tr_step(16, "assign", "m = x;"); tr_i("m", m); tr_end();
            }
            sum = sum + m + x;  tr_step(17, "assign", "sum = sum + m + x;"); tr_i("sum", sum); tr_end();
        }
    tr_out(19, "printf(\"sum = %d \\n\",sum);", "sum = %d \n", sum);
    return 0;
}
