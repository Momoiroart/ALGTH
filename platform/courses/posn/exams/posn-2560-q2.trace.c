/* Instrumented twin of posn-2560-q2.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   5 int x = 2,y = 0;  6 char ch1;  7 for(ch1 = 'A';ch1 <= 'Z'; ch1++)  9 y = y+x;
   11 printf("%d \n",y);  12 getch();  (getch prints nothing; recorded as a 'wait' step only) */
#include "trace.h"
int main(void)
{
    int x = 2,y = 0;
    tr_step(5, "decl", "int x = 2,y = 0;"); tr_i("x", x); tr_i("y", y); tr_end();
    char ch1;
    tr_step(6, "decl", "char ch1;"); tr_u("ch1"); tr_end();
    for(ch1 = 'A', (tr_step(7, "init", "ch1 = 'A'"), tr_c("ch1", ch1), tr_end());
        tr_cond(7, "ch1 <= 'Z'", ch1 <= 'Z');
        ch1++, (tr_step(7, "update", "ch1++"), tr_c("ch1", ch1), tr_end()))
    {
        y = y+x;        tr_step(9, "assign", "y = y+x;");        tr_i("y", y);     tr_end();
    }
    tr_out(11, "printf(\"%d \\n\",y);", "%d \n", y);
    tr_step(12, "wait", "getch();"); tr_end();
    return 0;
}
