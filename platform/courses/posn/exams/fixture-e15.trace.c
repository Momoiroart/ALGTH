/* Test fixture for sequential loops (E15); not a POSN question.
   Instrumented twin of fixture-e15.c: same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line:
   2 int x, y, sum = 0;  4 for(x = 1; x <= 3; x++)  5 sum = sum + x;  6 sum = sum - 1;
   7 for(y = 4; y > 2; y = y - 2)  8 if((y%4)==0)  9 sum = sum + y;  10 for(x = 0; x < 3; x++)
   11 if(x != 1)  12 sum = sum * 2;  13 printf("SUM = %d\n",sum);
   Three loops run one after another, none inside another: line 4 (3 passes), line 7 (1 pass) and line 10
   (3 passes, x again). Line 6 writes sum between two loops, outside every pass. The if on line 11 is false in one
   pass, which then leaves sum as it was. x, y and sum are globals: they hold 0 before main
   starts, so their record is the first step of main. The loop's own y = y - 2 is the 'update' on line 7 (as
   2562 Q8's y=y+3). Braces are added around the unbraced bodies only so each body can carry its record. */
#include "trace.h"
int x, y, sum = 0;
int main(void) {
  tr_step(2, "decl", "int x, y, sum = 0;"); tr_i("x", x); tr_i("y", y); tr_i("sum", sum); tr_end();
  for(x = 1, (tr_step(4, "init", "x = 1"), tr_i("x", x), tr_end());
      tr_cond(4, "x <= 3", x <= 3);
      x++, (tr_step(4, "update", "x++"), tr_i("x", x), tr_end()))
    { sum = sum + x; tr_step(5, "assign", "sum = sum + x;"); tr_i("sum", sum); tr_end(); }
  sum = sum - 1; tr_step(6, "assign", "sum = sum - 1;"); tr_i("sum", sum); tr_end();
  for(y = 4, (tr_step(7, "init", "y = 4"), tr_i("y", y), tr_end());
      tr_cond(7, "y > 2", y > 2);
      y = y - 2, (tr_step(7, "update", "y = y - 2"), tr_i("y", y), tr_end()))
    if(tr_cond(8, "(y%4)==0", (y%4)==0))
      { sum = sum + y; tr_step(9, "assign", "sum = sum + y;"); tr_i("sum", sum); tr_end(); }
  for(x = 0, (tr_step(10, "init", "x = 0"), tr_i("x", x), tr_end());
      tr_cond(10, "x < 3", x < 3);
      x++, (tr_step(10, "update", "x++"), tr_i("x", x), tr_end()))
    if(tr_cond(11, "x != 1", x != 1))
      { sum = sum * 2; tr_step(12, "assign", "sum = sum * 2;"); tr_i("sum", sum); tr_end(); }
  tr_out(13, "printf(\"SUM = %d\\n\",sum);", "SUM = %d\n", sum);
  return 0;
}
