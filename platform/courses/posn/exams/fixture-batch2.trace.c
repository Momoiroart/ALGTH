/* Test fixture for the player's batch-2 extensions; not a POSN question. The "paper" prints this code
   from line 7 (fixture-batch2.first-line), so every record names the PRINTED line (E5):
   10 int x, sum = 0, n = 20;  11 for(x=1;x<=12;x++)  13 if((x%3)==0)  15 x++;  16 sum += x;
   18 if((x%5)==0)  19 n -= x - 1;  21 printf("%d %d\n",sum,n);
   Lines 15, 16 and 19 run only in some rounds (E2 sparse cells); the rounds where line 13 or line 18 is
   true are the event rows (E3); x++ on line 15 changes the loop's x inside the body, and x++ / += / -=
   are 'update' steps (E8). Instrumented twin of fixture-batch2.c: same statements in the same order;
   braces are added around the unbraced body of line 18 only so it can carry its record. */
#include "trace.h"
int main(void)
{
    int x, sum = 0, n = 20;
    tr_step(10, "decl", "int x, sum = 0, n = 20;"); tr_u("x"); tr_i("sum", sum); tr_i("n", n); tr_end();
    for(x=1, (tr_step(11, "init", "x=1"), tr_i("x", x), tr_end());
        tr_cond(11, "x<=12", x<=12);
        x++, (tr_step(11, "update", "x++"), tr_i("x", x), tr_end()))
    {
        if(tr_cond(13, "(x%3)==0", (x%3)==0))
        {
            x++;          tr_step(15, "update", "x++;");        tr_i("x", x);     tr_end();
            sum += x;     tr_step(16, "update", "sum += x;");   tr_i("sum", sum); tr_end();
        }
        if(tr_cond(18, "(x%5)==0", (x%5)==0))
            { n -= x - 1; tr_step(19, "update", "n -= x - 1;"); tr_i("n", n);     tr_end(); }
    }
    tr_out(21, "printf(\"%d %d\\n\",sum,n);", "%d %d\n", sum, n);
    return 0;
}
