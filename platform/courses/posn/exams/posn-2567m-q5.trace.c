/* Instrumented twin of posn-2567m-q5.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line AS PRINTED on the paper (Xcode numbers 7-24,
   so the lesson's firstLine is 7):
   8 char dis = 'A';  9 int x,y;  11 for(x = 1; x <= 5; x++)  13 for(y = 1; y <= 5; y++)  15 printf("%c  ",dis);
   16 dis = dis+y;  18 dis = 'A'+x;  19 printf("\n");  (return 0 is not recorded)
   dis, x and y are globals: they hold 'A', 0 and 0 before main starts, so their records are the first steps of
   main. */
#include "trace.h"
char dis = 'A';
int x,y;
int main(void) {
    tr_step(8, "decl", "char dis = 'A';"); tr_c("dis", dis); tr_end();
    tr_step(9, "decl", "int x,y;"); tr_i("x", x); tr_i("y", y); tr_end();
    for(x = 1, (tr_step(11, "init", "x = 1"), tr_i("x", x), tr_end());
        tr_cond(11, "x <= 5", x <= 5);
        x++, (tr_step(11, "update", "x++"), tr_i("x", x), tr_end()))
    {
        for(y = 1, (tr_step(13, "init", "y = 1"), tr_i("y", y), tr_end());
            tr_cond(13, "y <= 5", y <= 5);
            y++, (tr_step(13, "update", "y++"), tr_i("y", y), tr_end()))
        {
            tr_out(15, "printf(\"%c  \",dis);", "%c  ", dis);
            dis = dis+y;  tr_step(16, "assign", "dis = dis+y;"); tr_c("dis", dis); tr_end();
        }
        dis = 'A'+x;  tr_step(18, "assign", "dis = 'A'+x;"); tr_c("dis", dis); tr_end();
        tr_out(19, "printf(\"\\n\");", "\n");
    }

    return 0;
}
