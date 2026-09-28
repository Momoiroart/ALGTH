/* Instrumented twin of posn-2566m-q7.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   2 int sum = 0;  4 for(int x=0; x<100; x++)  6 if(((x%3)==0)&&((x%5)==0))  7 sum = sum + x;
   9 printf("SUM = %d ",sum);  (the paper has no conio.h/getch(), so there is no 'wait' step)
   sum is a global: it holds 0 before main starts, so its record is the first step of main.
   int x=0 is recorded by tr_init_i, which returns the initializer's value unchanged into x.
   The if gets braces only so its body can hold the record for line 7; the condition is the
   printed expression, evaluated once (with the same && short-circuit) inside tr_cond. */
#include "trace.h"
static int tr_init_i(int line, const char *hl, const char *name, int v) { tr_step(line, "init", hl); tr_i(name, v); tr_end(); return v; }
int sum = 0;
int main(void) {
    tr_step(2, "decl", "int sum = 0;"); tr_i("sum", sum); tr_end();
    for(int x=tr_init_i(4, "int x=0", "x", 0);
        tr_cond(4, "x<100", x<100);
        x++, (tr_step(4, "update", "x++"), tr_i("x", x), tr_end()))
    {
         if(tr_cond(6, "((x%3)==0)&&((x%5)==0)", ((x%3)==0)&&((x%5)==0)))
         {
             sum = sum + x;  tr_step(7, "assign", "sum = sum + x;"); tr_i("sum", sum); tr_end();
         }
    }
  tr_out(9, "printf(\"SUM = %d \",sum);", "SUM = %d ", sum);
  return 0;
}
