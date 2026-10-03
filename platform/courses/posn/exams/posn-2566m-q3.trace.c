/* Instrumented twin of posn-2566m-q3.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line AS PRINTED on the paper:
   2 int y,x;  4 for(x=3;x<10;x++)  6 y = 3*x - 5;  7 printf(" y = %d\n",y);  (return 0 is not recorded)
   The code is the Thai original's (2566 posncom66.pdf, page 4), which prints a box on line 6 (E17): the line from the
   graph, crossing the y axis at -5 with slope 3, written in C as 3*x - 5. y and x are globals: they hold 0 before
   main starts, so their record is the first step of main. */
#include "trace.h"
int y,x;
int main(void) {
    tr_step(2, "decl", "int y,x;"); tr_i("y", y); tr_i("x", x); tr_end();
    for(x=3, (tr_step(4, "init", "x=3"), tr_i("x", x), tr_end());
        tr_cond(4, "x<10", x<10);
        x++, (tr_step(4, "update", "x++"), tr_i("x", x), tr_end()))
    {
        y = 3*x - 5;  tr_step(6, "assign", "y = 3*x - 5;"); tr_i("y", y); tr_end();
        tr_out(7, "printf(\" y = %d\\n\",y);", " y = %d\n", y);
    }
    return 0;
}
