/* Instrumented twin of posn-2564-q3.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   2 int x,y;  3 ch = 'A';  5 for(y=0;y<=4;y++)  7 for(x=1;x<5;x++)  9 printf("%c ",ch+x+y);  11 printf("\n");
   (no conio.h/getch(), so no 'wait' step; return 0 is not recorded)
   The paper declares ch with no type (pre-standard C: int is assumed); like the clean program, this says int ch.
   x, y and ch are globals: they hold 0, 0 and 65 (the code of 'A') before main starts, so their records are the
   first steps of main. ch+x+y is computed inside printf, so line 9 records only its output. */
#include "trace.h"
int x,y;
int ch = 'A';
int main(void) {
    tr_step(2, "decl", "int x,y;"); tr_i("x", x); tr_i("y", y); tr_end();
    tr_step(3, "decl", "ch = 'A';"); tr_i("ch", ch); tr_end();
    for(y=0, (tr_step(5, "init", "y=0"), tr_i("y", y), tr_end());
        tr_cond(5, "y<=4", y<=4);
        y++, (tr_step(5, "update", "y++"), tr_i("y", y), tr_end()))
    {
        for(x=1, (tr_step(7, "init", "x=1"), tr_i("x", x), tr_end());
            tr_cond(7, "x<5", x<5);
            x++, (tr_step(7, "update", "x++"), tr_i("x", x), tr_end()))
        {
            tr_out(9, "printf(\"%c \",ch+x+y);", "%c ", ch+x+y);
        }
        tr_out(11, "printf(\"\\n\");", "\n");
    }
    return 0;
}
