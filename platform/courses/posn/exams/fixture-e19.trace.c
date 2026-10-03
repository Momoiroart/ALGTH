/* Test fixture for answers about a printed grid (E19); not a POSN question.
   Instrumented twin of fixture-e19.c: same statements in the same order; every statement is followed by a tr_* record
   that names the DISPLAY line:
   4 int r, c;  5 for(r = 0; r < 3; r++)  7 for(c = 0; c < 3; c++)  8 printf(" %d", (r*5 + c*c*3 + 2) % 7);
   9 printf("\n");  (return 0 is not recorded)
   It prints the grid 2 5 0 / 0 3 5 / 5 1 3: determinant 133, sum 24, centre 3, and 5 three times. The cell value is
   computed inside printf, so line 8 records only its output. */
#include "trace.h"
int main(void)
{
    int r, c;
    tr_step(4, "decl", "int r, c;"); tr_u("r"); tr_u("c"); tr_end();
    for(r = 0, (tr_step(5, "init", "r = 0"), tr_i("r", r), tr_end());
        tr_cond(5, "r < 3", r < 3);
        r++, (tr_step(5, "update", "r++"), tr_i("r", r), tr_end()))
    {
        for(c = 0, (tr_step(7, "init", "c = 0"), tr_i("c", c), tr_end());
            tr_cond(7, "c < 3", c < 3);
            c++, (tr_step(7, "update", "c++"), tr_i("c", c), tr_end()))
            tr_out(8, "printf(\" %d\", (r*5 + c*c*3 + 2) % 7);", " %d", (r*5 + c*c*3 + 2) % 7);
        tr_out(9, "printf(\"\\n\");", "\n");
    }
    return 0;
}
