/* Test fixture for answers that are sets of printed letters (E16); not a POSN question.
   Instrumented twin of fixture-e16.c: same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line:
   4 int x;  5 for(x = 1; x <= 6; x++)  6 if(x%2 == 0)  7 printf("%c ", 'A'+x);  8 printf("\n");
   9 for(x = 1; x <= 6; x++)  10 if(x%3 == 0)  11 printf("%c%c ", 'A'+x, 'A'+x);  12 printf("\n");
   Line 7 prints C, E and G; line 11 prints DD and GG (two letters in one printf). As sets, A = the letters line 7
   prints and B = the letters line 11 prints, each letter once. 'A'+x is computed inside printf, so lines 7 and 11
   record only their output. */
#include "trace.h"
int main(void)
{
    int x;
    tr_step(4, "decl", "int x;"); tr_u("x"); tr_end();
    for(x = 1, (tr_step(5, "init", "x = 1"), tr_i("x", x), tr_end());
        tr_cond(5, "x <= 6", x <= 6);
        x++, (tr_step(5, "update", "x++"), tr_i("x", x), tr_end()))
        if(tr_cond(6, "x%2 == 0", x%2 == 0))
            tr_out(7, "printf(\"%c \", 'A'+x);", "%c ", 'A'+x);
    tr_out(8, "printf(\"\\n\");", "\n");
    for(x = 1, (tr_step(9, "init", "x = 1"), tr_i("x", x), tr_end());
        tr_cond(9, "x <= 6", x <= 6);
        x++, (tr_step(9, "update", "x++"), tr_i("x", x), tr_end()))
        if(tr_cond(10, "x%3 == 0", x%3 == 0))
            tr_out(11, "printf(\"%c%c \", 'A'+x, 'A'+x);", "%c%c ", 'A'+x, 'A'+x);
    tr_out(12, "printf(\"\\n\");", "\n");
    return 0;
}
