/* Instrumented twin of posn-2567m-q3.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line AS PRINTED on the paper (Xcode numbers 8-21,
   so the lesson's firstLine is 8):
   9 int x = 2,y =1,m;  10 int sum = 0;  12 for (m = -2; m < 48; m++)  14 sum = sum + x;  15 if ((m%5)==1)
   16 x = m;  18 printf("Sum = %d\n",sum);  (no conio.h/getch(), so no 'wait' step; return 0 is not recorded)
   The paper prints a box where this program has 48 (E17): 48 is the one bound that makes it print Sum = 999
   (47 prints Sum = 953 and 49 prints Sum = 1045; scratch builds, not shipped).
   x, y, m and sum are globals: they hold 2, 1, 0 and 0 before main starts, so their records are the first steps
   of main. The if's body gets braces only so it can hold its record. */
#include "trace.h"
int x = 2,y =1,m;
int sum = 0;
int main(void) {
    tr_step(9, "decl", "int x = 2,y =1,m;"); tr_i("x", x); tr_i("y", y); tr_i("m", m); tr_end();
    tr_step(10, "decl", "int sum = 0;"); tr_i("sum", sum); tr_end();
    for (m = -2, (tr_step(12, "init", "m = -2"), tr_i("m", m), tr_end());
         tr_cond(12, "m < 48", m < 48);
         m++, (tr_step(12, "update", "m++"), tr_i("m", m), tr_end()))
    {
        sum = sum + x;  tr_step(14, "assign", "sum = sum + x;"); tr_i("sum", sum); tr_end();
        if (tr_cond(15, "(m%5)==1", (m%5)==1))
            { x = m;  tr_step(16, "assign", "x = m;"); tr_i("x", x); tr_end(); }
    }
    tr_out(18, "printf(\"Sum = %d\\n\",sum);", "Sum = %d\n", sum);
    return 0;
}
