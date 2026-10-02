/* Instrumented twin of fixture-e20.c (E20 test fixture, not a lesson). Same statements in the same order; every
   statement is followed by a tr_* record that names the DISPLAY line:
   3 int r,c;  4 for(r=1; r<=2; r++){  5 for(c=1; c<=3; c++)  6 printf("%d ", r*c);  7 printf("\n");
   9 for(r=1; r<=3; r++){  10 for(c=0; c<2; c++)  11 printf("%d ", r-c*2);  12 printf("\n");  (return 0 is not recorded)
   Line 6 prints a 2 by 3 grid, line 11 a 3 by 2 one with a negative number: their product is 2 by 2. */
#include "trace.h"
int main(void) {
    int r,c;
    tr_step(3, "decl", "int r,c;"); tr_u("r"); tr_u("c"); tr_end();
    for(r=1, (tr_step(4, "init", "r=1"), tr_i("r", r), tr_end());
        tr_cond(4, "r<=2", r<=2);
        r++, (tr_step(4, "update", "r++"), tr_i("r", r), tr_end())){
        for(c=1, (tr_step(5, "init", "c=1"), tr_i("c", c), tr_end());
            tr_cond(5, "c<=3", c<=3);
            c++, (tr_step(5, "update", "c++"), tr_i("c", c), tr_end()))
            tr_out(6, "printf(\"%d \", r*c);", "%d ", r*c);
        tr_out(7, "printf(\"\\n\");", "\n");
    }
    for(r=1, (tr_step(9, "init", "r=1"), tr_i("r", r), tr_end());
        tr_cond(9, "r<=3", r<=3);
        r++, (tr_step(9, "update", "r++"), tr_i("r", r), tr_end())){
        for(c=0, (tr_step(10, "init", "c=0"), tr_i("c", c), tr_end());
            tr_cond(10, "c<2", c<2);
            c++, (tr_step(10, "update", "c++"), tr_i("c", c), tr_end()))
            tr_out(11, "printf(\"%d \", r-c*2);", "%d ", r-c*2);
        tr_out(12, "printf(\"\\n\");", "\n");
    }
    return 0;
}
