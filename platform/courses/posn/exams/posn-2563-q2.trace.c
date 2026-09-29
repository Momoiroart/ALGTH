/* Instrumented twin of posn-2563-q2.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   4 int x,y,m;  5 char ch1 = 'A';  6 for(y=0;y<=5;y++)  8 for(x=0;x<=5;x++)
   9 printf("%c ",ch1++);  10 printf("\n");  11 ch1 = 'B'+x+y;  12 m = (x+y)%23;
   Line 9: C evaluates the argument ch1++ (its value is the old letter, and ch1 goes up by one)
   before printf runs, so the twin records the ch1++ write first, then the printed text.
   tr_arg is the twin's only extra variable: it carries the argument value past the record calls. */
#include "trace.h"
int main(void)
{
    char tr_arg;
    int x,y,m;
    tr_step(4, "decl", "int x,y,m;"); tr_u("x"); tr_u("y"); tr_u("m"); tr_end();
    char ch1 = 'A';
    tr_step(5, "decl", "char ch1 = 'A';"); tr_c("ch1", ch1); tr_end();
    for(y=0, (tr_step(6, "init", "y=0"), tr_i("y", y), tr_end());
        tr_cond(6, "y<=5", y<=5);
        y++, (tr_step(6, "update", "y++"), tr_i("y", y), tr_end()))
    {
        for(x=0, (tr_step(8, "init", "x=0"), tr_i("x", x), tr_end());
            tr_cond(8, "x<=5", x<=5);
            x++, (tr_step(8, "update", "x++"), tr_i("x", x), tr_end()))
            tr_out(9, "printf(\"%c \",ch1++);", "%c ",
                   (tr_arg = ch1++, tr_step(9, "update", "ch1++"), tr_c("ch1", ch1), tr_end(), tr_arg));
        tr_out(10, "printf(\"\\n\");", "\n");
        ch1 = 'B'+x+y;  tr_step(11, "assign", "ch1 = 'B'+x+y;"); tr_c("ch1", ch1); tr_end();
        m = (x+y)%23;   tr_step(12, "assign", "m = (x+y)%23;");  tr_i("m", m);     tr_end();
    }
    return 0;
}
