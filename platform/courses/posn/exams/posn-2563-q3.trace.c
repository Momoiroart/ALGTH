/* Instrumented twin of posn-2563-q3.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   5 int x,y,z,m;  6 char ch1 = 'A';  7 for(y=0;y<=5;y++)  9 for(x=0;x<=5;x++)
   11 for(z = 0;z <= x; z++)  12 printf(" ");  13 if(x>=y)  14 printf("%c",ch1++);
   16 printf("\n");  17 ch1 = 'B'+x+y;  18 m = (x+y)%23;
   Line 14: C evaluates the argument ch1++ (its value is the old letter, and ch1 goes up by one)
   before printf runs, so the twin records the ch1++ write first, then the printed text.
   tr_arg is the twin's only extra variable: it carries the argument value past the record calls. */
#include "trace.h"
int main(void)
{
    char tr_arg;
    int x,y,z,m;
    tr_step(5, "decl", "int x,y,z,m;"); tr_u("x"); tr_u("y"); tr_u("z"); tr_u("m"); tr_end();
    char ch1 = 'A';
    tr_step(6, "decl", "char ch1 = 'A';"); tr_c("ch1", ch1); tr_end();
    for(y=0, (tr_step(7, "init", "y=0"), tr_i("y", y), tr_end());
        tr_cond(7, "y<=5", y<=5);
        y++, (tr_step(7, "update", "y++"), tr_i("y", y), tr_end()))
    {
        for(x=0, (tr_step(9, "init", "x=0"), tr_i("x", x), tr_end());
            tr_cond(9, "x<=5", x<=5);
            x++, (tr_step(9, "update", "x++"), tr_i("x", x), tr_end()))
        {
            for(z = 0, (tr_step(11, "init", "z = 0"), tr_i("z", z), tr_end());
                tr_cond(11, "z <= x", z <= x);
                z++, (tr_step(11, "update", "z++"), tr_i("z", z), tr_end()))
                tr_out(12, "printf(\" \");", " ");
            if(tr_cond(13, "x>=y", x>=y))
                tr_out(14, "printf(\"%c\",ch1++);", "%c",
                       (tr_arg = ch1++, tr_step(14, "update", "ch1++"), tr_c("ch1", ch1), tr_end(), tr_arg));
        }
        tr_out(16, "printf(\"\\n\");", "\n");
        ch1 = 'B'+x+y;  tr_step(17, "assign", "ch1 = 'B'+x+y;"); tr_c("ch1", ch1); tr_end();
        m = (x+y)%23;   tr_step(18, "assign", "m = (x+y)%23;");  tr_i("m", m);     tr_end();
    }
    return 0;
}
