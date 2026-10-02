/* Instrumented twin of posn-2566e-q6.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the paper, numbered from 1):
   2 int x,y,i,j,k,sum = 0;  4 for(x = -1; x < 5; x++)  5 sum = sum + x;  6 for(y = 10; y < 20; y = y + 2)
   7 sum = sum + y;  8 i = y;  9 j = sum;  10 for(y = 20; y > 1; y = y - 2)  11 sum = sum + y;  12 sum = sum + i;
   13 i = y;  14 printf("SUM = %d ",sum);  15 sum = 0;  16 for(k = 0; k < 11; k++)  17 sum = sum + k;
   18 printf("SUM = %d\n",sum);  (no conio.h/getch(), so no 'wait' step)
   x, y, i, j, k and sum are globals: they hold 0 before main starts, so their record is the first step of main.
   The four loops run one after another (none inside another). The loops' own y = y + 2 and y = y - 2 are 'update'
   steps on their for lines (as 2562 Q8's y=y+3). Braces are added around the unbraced loop bodies only so each
   body can carry its record. */
#include "trace.h"
int x,y,i,j,k,sum = 0;
int main(void) {
  tr_step(2, "decl", "int x,y,i,j,k,sum = 0;"); tr_i("x", x); tr_i("y", y); tr_i("i", i); tr_i("j", j); tr_i("k", k); tr_i("sum", sum); tr_end();
  for(x = -1, (tr_step(4, "init", "x = -1"), tr_i("x", x), tr_end());
      tr_cond(4, "x < 5", x < 5);
      x++, (tr_step(4, "update", "x++"), tr_i("x", x), tr_end()))
    { sum = sum + x; tr_step(5, "assign", "sum = sum + x;"); tr_i("sum", sum); tr_end(); }
  for(y = 10, (tr_step(6, "init", "y = 10"), tr_i("y", y), tr_end());
      tr_cond(6, "y < 20", y < 20);
      y = y + 2, (tr_step(6, "update", "y = y + 2"), tr_i("y", y), tr_end()))
    { sum = sum + y; tr_step(7, "assign", "sum = sum + y;"); tr_i("sum", sum); tr_end(); }
  i = y;         tr_step(8, "assign", "i = y;");         tr_i("i", i);     tr_end();
  j = sum;       tr_step(9, "assign", "j = sum;");       tr_i("j", j);     tr_end();
  for(y = 20, (tr_step(10, "init", "y = 20"), tr_i("y", y), tr_end());
      tr_cond(10, "y > 1", y > 1);
      y = y - 2, (tr_step(10, "update", "y = y - 2"), tr_i("y", y), tr_end()))
    { sum = sum + y; tr_step(11, "assign", "sum = sum + y;"); tr_i("sum", sum); tr_end(); }
  sum = sum + i; tr_step(12, "assign", "sum = sum + i;"); tr_i("sum", sum); tr_end();
  i = y;         tr_step(13, "assign", "i = y;");         tr_i("i", i);     tr_end();
  tr_out(14, "printf(\"SUM = %d \",sum);", "SUM = %d ", sum);
  sum = 0;       tr_step(15, "assign", "sum = 0;");       tr_i("sum", sum); tr_end();
  for(k = 0, (tr_step(16, "init", "k = 0"), tr_i("k", k), tr_end());
      tr_cond(16, "k < 11", k < 11);
      k++, (tr_step(16, "update", "k++"), tr_i("k", k), tr_end()))
    { sum = sum + k; tr_step(17, "assign", "sum = sum + k;"); tr_i("sum", sum); tr_end(); }
  tr_out(18, "printf(\"SUM = %d\\n\",sum);", "SUM = %d\n", sum);
  return 0;
}
