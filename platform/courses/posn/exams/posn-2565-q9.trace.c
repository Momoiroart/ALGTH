/* Instrumented twin of posn-2565-q9.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper; no printed
   line numbers, so the code counts from 1):
   2 int x,y,sum = 0;  4 for(x = 0; x <= 20; x++)  5 for(y=100; y > -1; y--)
   6 if ((x%3 == 0)&&(y%41)==0)  7 sum = sum + x + y;  8 printf("Sum = %d\n",sum);
   (the paper has no conio.h/getch(), so there is no 'wait' step)
   x, y and sum are globals: they hold 0 before main starts, so their record is the first step of main.
   The loop on line 5 runs inside the loop on line 4 (101 passes each time). The if gets braces only
   so its body can hold the record for line 7; the condition is the printed expression, evaluated once
   (with the same && short-circuit) inside tr_cond. */
#include "trace.h"
int x,y,sum = 0;
int main(void) {
  tr_step(2, "decl", "int x,y,sum = 0;"); tr_i("x", x); tr_i("y", y); tr_i("sum", sum); tr_end();
  for(x = 0, (tr_step(4, "init", "x = 0"), tr_i("x", x), tr_end());
      tr_cond(4, "x <= 20", x <= 20);
      x++, (tr_step(4, "update", "x++"), tr_i("x", x), tr_end()))
     for(y=100, (tr_step(5, "init", "y=100"), tr_i("y", y), tr_end());
         tr_cond(5, "y > -1", y > -1);
         y--, (tr_step(5, "update", "y--"), tr_i("y", y), tr_end()))
         if (tr_cond(6, "(x%3 == 0)&&(y%41)==0", (x%3 == 0)&&(y%41)==0))
         {
             sum = sum + x + y;  tr_step(7, "assign", "sum = sum + x + y;"); tr_i("sum", sum); tr_end();
         }
  tr_out(8, "printf(\"Sum = %d\\n\",sum);", "Sum = %d\n", sum);
  return 0;
}
