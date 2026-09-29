/* Instrumented twin of posn-2564-q1.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper; no printed
   line numbers, so the code counts from 1):
   2 int x,y,sum;  4 sum = 0;  5 for(y = 0; y <= 100 ; y++)  7 x = 0;  8 for(int i = 0; i <= 12;i++)
   9 if ((i%3)==0)  10 x++;  11 sum = sum + x;  13 printf("SUM = %d\n",sum);
   (the paper has no conio.h/getch(), so there is no 'wait' step)
   x, y and sum are globals: they hold 0 before main starts, so their record is the first step of main.
   sum = 0; and x = 0; put a constant in a box, so they are 'init' steps (like 2564 Q2's x = 0;).
   int i = 0 is recorded by tr_init_i, which returns the initializer's value unchanged into i. In C, i
   lives only inside that for; the replay box keeps its last value (13) so it can still be seen.
   The body x++ on line 10 is an 'update' step on its own line (E8). The if gets braces only so its
   body can hold the record for line 10; the condition is the printed expression, evaluated once
   inside tr_cond. */
#include "trace.h"
/* for(int i = 0; ...) declares i, so its init record rides in the initialiser: returns v unchanged. */
static int tr_init_i(int line, const char *hl, const char *name, int v) { tr_step(line, "init", hl); tr_i(name, v); tr_end(); return v; }
int x,y,sum;
int main(void) {
    tr_step(2, "decl", "int x,y,sum;"); tr_i("x", x); tr_i("y", y); tr_i("sum", sum); tr_end();
    sum = 0;            tr_step(4, "init", "sum = 0;");         tr_i("sum", sum); tr_end();
    for(y = 0, (tr_step(5, "init", "y = 0"), tr_i("y", y), tr_end());
        tr_cond(5, "y <= 100", y <= 100);
        y++, (tr_step(5, "update", "y++"), tr_i("y", y), tr_end()))
    {
        x = 0;          tr_step(7, "init", "x = 0;");           tr_i("x", x);     tr_end();
        for(int i = tr_init_i(8, "int i = 0", "i", 0);
            tr_cond(8, "i <= 12", i <= 12);
            i++, (tr_step(8, "update", "i++"), tr_i("i", i), tr_end()))
            if(tr_cond(9, "(i%3)==0", (i%3)==0))
            {
                x++;    tr_step(10, "update", "x++;");          tr_i("x", x);     tr_end();
            }
        sum = sum + x;  tr_step(11, "assign", "sum = sum + x;"); tr_i("sum", sum); tr_end();
    }
  tr_out(13, "printf(\"SUM = %d\\n\",sum);", "SUM = %d\n", sum);
  return 0;
}
