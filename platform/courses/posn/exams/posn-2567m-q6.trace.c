/* Instrumented twin of posn-2567m-q6.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line AS PRINTED on the paper (Xcode numbers 8-34,
   so the lesson's firstLine is 8):
   9 char ch1 = 'A';  10 char ch2 = 'Z';  11 int x,y;  14 for(x = 4; x < 20; x++)  16 printf("%c  ",ch1);
   17 ch1 = ch1+1;  18 if ((x%2)==0)  19 ch1 = ch1+2;  20 if ((x%3)==0)  21 ch1 = ch1 - 3;  23 printf("\n");
   24 for(x = 4; x < 20; x++)  26 printf("%c  ",ch2);  27 ch2 = ch2-1;  28 if ((x%2)==0)  29 ch2 = ch2-2;
   30 if ((x%3)==0)  31 ch2 = ch2 + 3;  (no conio.h/getch(), so no 'wait' step; return 0 is not recorded)
   ch1, ch2, x and y are globals: they hold 'A', 'Z', 0 and 0 before main starts, so their records are the first
   steps of main. Each condition is the printed expression, evaluated once inside tr_cond; each if's body gets
   braces only so it can hold its record. */
#include "trace.h"
char ch1 = 'A';
char ch2 = 'Z';
int x,y;

int main(void) {
    tr_step(9, "decl", "char ch1 = 'A';"); tr_c("ch1", ch1); tr_end();
    tr_step(10, "decl", "char ch2 = 'Z';"); tr_c("ch2", ch2); tr_end();
    tr_step(11, "decl", "int x,y;"); tr_i("x", x); tr_i("y", y); tr_end();
    for(x = 4, (tr_step(14, "init", "x = 4"), tr_i("x", x), tr_end());
        tr_cond(14, "x < 20", x < 20);
        x++, (tr_step(14, "update", "x++"), tr_i("x", x), tr_end()))
    {
        tr_out(16, "printf(\"%c  \",ch1);", "%c  ", ch1);
        ch1 = ch1+1;   tr_step(17, "assign", "ch1 = ch1+1;");   tr_c("ch1", ch1); tr_end();
        if (tr_cond(18, "(x%2)==0", (x%2)==0))
            { ch1 = ch1+2;   tr_step(19, "assign", "ch1 = ch1+2;");   tr_c("ch1", ch1); tr_end(); }
        if (tr_cond(20, "(x%3)==0", (x%3)==0))
            { ch1 = ch1 - 3; tr_step(21, "assign", "ch1 = ch1 - 3;"); tr_c("ch1", ch1); tr_end(); }
    }
    tr_out(23, "printf(\"\\n\");", "\n");
    for(x = 4, (tr_step(24, "init", "x = 4"), tr_i("x", x), tr_end());
        tr_cond(24, "x < 20", x < 20);
        x++, (tr_step(24, "update", "x++"), tr_i("x", x), tr_end()))
    {
        tr_out(26, "printf(\"%c  \",ch2);", "%c  ", ch2);
        ch2 = ch2-1;   tr_step(27, "assign", "ch2 = ch2-1;");   tr_c("ch2", ch2); tr_end();
        if (tr_cond(28, "(x%2)==0", (x%2)==0))
            { ch2 = ch2-2;   tr_step(29, "assign", "ch2 = ch2-2;");   tr_c("ch2", ch2); tr_end(); }
        if (tr_cond(30, "(x%3)==0", (x%3)==0))
            { ch2 = ch2 + 3; tr_step(31, "assign", "ch2 = ch2 + 3;"); tr_c("ch2", ch2); tr_end(); }
    }
    return 0;
}
