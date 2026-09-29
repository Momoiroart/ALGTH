/* Instrumented twin of posn-2565-q2.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper; no printed
   line numbers, so the code counts from 1 and the blank line 2 counts):
   4 int x,y,sum1,sum2 = 3,sum3;  5 char ch = 'A',ch1;  6 for(x=2;x<=22;x++)  8 sum1 = sum2;
   9 for(y = (x*2); y > 0; y--)  11 if ((x%3)==0)  12 sum1 = sum1+sum2;  14 sum1++;
   15 ch1 = ch+((x+y)%25);  17 sum3 = sum1;  18 sum2++;  20 printf("sum2 = %d\n",sum2);
   21 printf("sum3 = %d\n",sum3);  22 printf("Char = %c\n",ch1);
   (the paper has no conio.h/getch(), so there is no 'wait' step; line 13 else is not a step)
   Line 4 makes five boxes; only sum2 gets a value (3). Line 5 makes ch ('A') and an empty ch1.
   y = (x*2) is the inner loop's 'init' step, recorded after it runs, so the box shows its value.
   sum1++; and sum2++; are 'update' steps on their own lines (E8). The if and else get braces only
   so each body can hold its record; the condition is the printed expression, evaluated once
   inside tr_cond. */
#include "trace.h"
int main(void) {
  int x,y,sum1,sum2 = 3,sum3;
  tr_step(4, "decl", "int x,y,sum1,sum2 = 3,sum3;");
  tr_u("x"); tr_u("y"); tr_u("sum1"); tr_i("sum2", sum2); tr_u("sum3"); tr_end();
  char ch = 'A',ch1;
  tr_step(5, "decl", "char ch = 'A',ch1;"); tr_c("ch", ch); tr_u("ch1"); tr_end();
  for(x=2, (tr_step(6, "init", "x=2"), tr_i("x", x), tr_end());
      tr_cond(6, "x<=22", x<=22);
      x++, (tr_step(6, "update", "x++"), tr_i("x", x), tr_end()))
  {
     sum1 = sum2;               tr_step(8, "assign", "sum1 = sum2;");         tr_i("sum1", sum1); tr_end();
     for(y = (x*2), (tr_step(9, "init", "y = (x*2)"), tr_i("y", y), tr_end());
         tr_cond(9, "y > 0", y > 0);
         y--, (tr_step(9, "update", "y--"), tr_i("y", y), tr_end()))
     {
         if(tr_cond(11, "(x%3)==0", (x%3)==0))
         {
             sum1 = sum1+sum2;  tr_step(12, "assign", "sum1 = sum1+sum2;");   tr_i("sum1", sum1); tr_end();
         }
         else
         {
             sum1++;            tr_step(14, "update", "sum1++;");              tr_i("sum1", sum1); tr_end();
         }
         ch1 = ch+((x+y)%25);   tr_step(15, "assign", "ch1 = ch+((x+y)%25);"); tr_c("ch1", ch1);   tr_end();
     }
     sum3 = sum1;               tr_step(17, "assign", "sum3 = sum1;");         tr_i("sum3", sum3); tr_end();
     sum2++;                    tr_step(18, "update", "sum2++;");              tr_i("sum2", sum2); tr_end();
  }
  tr_out(20, "printf(\"sum2 = %d\\n\",sum2);", "sum2 = %d\n", sum2);
  tr_out(21, "printf(\"sum3 = %d\\n\",sum3);", "sum3 = %d\n", sum3);
  tr_out(22, "printf(\"Char = %c\\n\",ch1);", "Char = %c\n", ch1);
  return 0;
}
