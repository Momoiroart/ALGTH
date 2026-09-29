/* Instrumented twin of posn-2560-q9.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   5 char ch1,ch2;  6 int x,y;  7 ch1 = 'A';  8 ch2 = 'Z';  9 for(x = 1;x<100;x++)
   11 if((x%5) == 0)  12 ch1 = ch1 + 1;  13 if((x%12) == 0)  14 ch2 = ch2 - 1;
   16 printf("%c  %c\n",ch1,ch2);  17 getch();  (getch prints nothing; recorded as a 'wait' step only)
   (void)&y; is the clean copy's disclosed C4101 fix (not a display line), so it has no record.
   ch1 = 'A'; and ch2 = 'Z'; put a constant in a box, so they are 'init' steps (like 2564 Q2's x = 0;).
   Each if gets braces only so its body can hold the record for lines 12 / 14; the condition is the
   printed expression, evaluated once inside tr_cond. */
#include "trace.h"
int main(void)
{
    char ch1,ch2;
    tr_step(5, "decl", "char ch1,ch2;"); tr_u("ch1"); tr_u("ch2"); tr_end();
    int x,y;
    tr_step(6, "decl", "int x,y;"); tr_u("x"); tr_u("y"); tr_end();
    (void)&y;
    ch1 = 'A';      tr_step(7, "init", "ch1 = 'A';");      tr_c("ch1", ch1); tr_end();
    ch2 = 'Z';      tr_step(8, "init", "ch2 = 'Z';");      tr_c("ch2", ch2); tr_end();
    for(x = 1, (tr_step(9, "init", "x = 1"), tr_i("x", x), tr_end());
        tr_cond(9, "x<100", x<100);
        x++, (tr_step(9, "update", "x++"), tr_i("x", x), tr_end()))
    {
        if(tr_cond(11, "(x%5) == 0", (x%5) == 0))
        {
            ch1 = ch1 + 1;  tr_step(12, "assign", "ch1 = ch1 + 1;"); tr_c("ch1", ch1); tr_end();
        }
        if(tr_cond(13, "(x%12) == 0", (x%12) == 0))
        {
            ch2 = ch2 - 1;  tr_step(14, "assign", "ch2 = ch2 - 1;"); tr_c("ch2", ch2); tr_end();
        }
    }
    tr_out(16, "printf(\"%c  %c\\n\",ch1,ch2);", "%c  %c\n", ch1, ch2);
    tr_step(17, "wait", "getch();"); tr_end();
    return 0;
}
