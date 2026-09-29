/* Instrumented twin of posn-2564-q6.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper; no printed
   line numbers, so the code counts from 1):
   2 int x,y,sum = 0;  4 for(x=1;x<=100;x++)  5 if(((x%3)==0)||((x%5)==0))  7 x++;  8 sum = sum+x;
   10 printf("sum = %d",sum);  (the paper has no conio.h/getch(), so there is no 'wait' step)
   x, y and sum are globals: they hold 0 before main starts, so their record is the first step of main.
   The body x++ on line 7 is an 'update' step on its own line (E8); the loop's own x++ is the 'update'
   on line 4. The condition is the printed expression, evaluated once (with the same || short-circuit)
   inside tr_cond. */
#include "trace.h"
int x,y,sum = 0;
int main(void) {
  tr_step(2, "decl", "int x,y,sum = 0;"); tr_i("x", x); tr_i("y", y); tr_i("sum", sum); tr_end();
  for(x=1, (tr_step(4, "init", "x=1"), tr_i("x", x), tr_end());
      tr_cond(4, "x<=100", x<=100);
      x++, (tr_step(4, "update", "x++"), tr_i("x", x), tr_end()))
     if(tr_cond(5, "((x%3)==0)||((x%5)==0)", ((x%3)==0)||((x%5)==0)))
     {
        x++;          tr_step(7, "update", "x++;");         tr_i("x", x);     tr_end();
        sum = sum+x;  tr_step(8, "assign", "sum = sum+x;"); tr_i("sum", sum); tr_end();
     }
  tr_out(10, "printf(\"sum = %d\",sum);", "sum = %d", sum);
  return 0;
}
