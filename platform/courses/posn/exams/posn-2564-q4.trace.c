/* Instrumented twin of posn-2564-q4.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   2 int x,y,i;  3 ch = 'A';  5 for(y=0;y<=4;y++)  7 for(x=1;x<5;x++)  9 if ((x+y)%2 == 0)  10 i = 1;  12 i = -1;
   13 printf("%c ",ch+x+y+i);  15 printf("\n");  (no conio.h/getch(), so no 'wait' step; return 0 is not recorded)
   The paper declares ch with no type (pre-standard C: int is assumed); like the clean program, this says int ch.
   x, y, i and ch are globals: they hold 0, 0, 0 and 65 (the code of 'A') before main starts, so their records are the
   first steps of main. i = 1; and i = -1; put a constant in a box, so they are 'init' steps (like 2564 Q2's x = 0;).
   Each branch gets braces only so it can hold its record. */
#include "trace.h"
int x,y,i;
int ch = 'A';
int main(void) {
    tr_step(2, "decl", "int x,y,i;"); tr_i("x", x); tr_i("y", y); tr_i("i", i); tr_end();
    tr_step(3, "decl", "ch = 'A';"); tr_i("ch", ch); tr_end();
    for(y=0, (tr_step(5, "init", "y=0"), tr_i("y", y), tr_end());
        tr_cond(5, "y<=4", y<=4);
        y++, (tr_step(5, "update", "y++"), tr_i("y", y), tr_end()))
    {
        for(x=1, (tr_step(7, "init", "x=1"), tr_i("x", x), tr_end());
            tr_cond(7, "x<5", x<5);
            x++, (tr_step(7, "update", "x++"), tr_i("x", x), tr_end()))
        {
            if (tr_cond(9, "(x+y)%2 == 0", (x+y)%2 == 0))
                { i = 1;  tr_step(10, "init", "i = 1;");  tr_i("i", i); tr_end(); }
            else
                { i = -1; tr_step(12, "init", "i = -1;"); tr_i("i", i); tr_end(); }
            tr_out(13, "printf(\"%c \",ch+x+y+i);", "%c ", ch+x+y+i);
        }
        tr_out(15, "printf(\"\\n\");", "\n");
    }
    return 0;
}
