/* Instrumented twin of posn-2565-q1.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper; no printed
   line numbers, so the code counts from 1 and the blank line 2 counts):
   4 int x,y,sum1,sum2 = 3,sum3;  5 for(x=2;x<=22;x++)  7 sum1 = sum2;  8 for(y = 1; y < x+1; y++)
   10 if ((x%3)==0)  11 sum1 = sum1+sum2;  12 sum1++;  14 sum3 = sum1;  15 sum2++;
   17 printf("sum2 = %d\n",sum2);  18 printf("sum3 = %d\n",sum3);
   (the paper has no conio.h/getch(), so there is no 'wait' step)
   Line 4 makes five boxes; only sum2 gets a value (3), the others are recorded as empty.
   sum1++; and sum2++; are 'update' steps on their own lines (E8). The if gets braces only so its
   body can hold the record for line 11 (line 12 runs on every pass, as printed); the condition is
   the printed expression, evaluated once inside tr_cond. */
#include "trace.h"
int main(void) {
  int x,y,sum1,sum2 = 3,sum3;
  tr_step(4, "decl", "int x,y,sum1,sum2 = 3,sum3;");
  tr_u("x"); tr_u("y"); tr_u("sum1"); tr_i("sum2", sum2); tr_u("sum3"); tr_end();
  for(x=2, (tr_step(5, "init", "x=2"), tr_i("x", x), tr_end());
      tr_cond(5, "x<=22", x<=22);
      x++, (tr_step(5, "update", "x++"), tr_i("x", x), tr_end()))
  {
     sum1 = sum2;               tr_step(7, "assign", "sum1 = sum2;");       tr_i("sum1", sum1); tr_end();
     for(y = 1, (tr_step(8, "init", "y = 1"), tr_i("y", y), tr_end());
         tr_cond(8, "y < x+1", y < x+1);
         y++, (tr_step(8, "update", "y++"), tr_i("y", y), tr_end()))
     {
         if(tr_cond(10, "(x%3)==0", (x%3)==0))
         {
             sum1 = sum1+sum2;  tr_step(11, "assign", "sum1 = sum1+sum2;"); tr_i("sum1", sum1); tr_end();
         }
         sum1++;                tr_step(12, "update", "sum1++;");            tr_i("sum1", sum1); tr_end();
     }
     sum3 = sum1;               tr_step(14, "assign", "sum3 = sum1;");       tr_i("sum3", sum3); tr_end();
     sum2++;                    tr_step(15, "update", "sum2++;");            tr_i("sum2", sum2); tr_end();
  }
  tr_out(17, "printf(\"sum2 = %d\\n\",sum2);", "sum2 = %d\n", sum2);
  tr_out(18, "printf(\"sum3 = %d\\n\",sum3);", "sum3 = %d\n", sum3);
  return 0;
}
