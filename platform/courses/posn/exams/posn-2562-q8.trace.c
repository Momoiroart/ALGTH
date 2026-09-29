/* Instrumented twin of posn-2562-q8.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   5 int x,y,A;  6 A = 0;  7 for(y=0; y<=50; y=y+3)  8 for(x=50; x>0; x=x-2)  10 if((x%6) == (y%6))
   11 A++;  13 printf(" %d",A);  14 getch();  (getch prints nothing; recorded as a 'wait' step only)
   x, y and A have no value after line 5 (recorded as unset; each is set before it is read).
   A = 0; puts a constant in a box, so it is an 'init' step (like 2564 Q2's x = 0;).
   The loop on line 8 runs inside the loop on line 7 (25 passes each time). The body A++ on line 11
   is an 'update' step on its own line (E8). The if gets braces only so its body can hold the record
   for line 11; the condition is the printed expression, evaluated once inside tr_cond. */
#include "trace.h"
int main(void)
{
     int x,y,A;
     tr_step(5, "decl", "int x,y,A;"); tr_u("x"); tr_u("y"); tr_u("A"); tr_end();
     A = 0;          tr_step(6, "init", "A = 0;");  tr_i("A", A); tr_end();
     for(y=0, (tr_step(7, "init", "y=0"), tr_i("y", y), tr_end());
         tr_cond(7, "y<=50", y<=50);
         y=y+3, (tr_step(7, "update", "y=y+3"), tr_i("y", y), tr_end()))
        for(x=50, (tr_step(8, "init", "x=50"), tr_i("x", x), tr_end());
            tr_cond(8, "x>0", x>0);
            x=x-2, (tr_step(8, "update", "x=x-2"), tr_i("x", x), tr_end()))
        {
            if(tr_cond(10, "(x%6) == (y%6)", (x%6) == (y%6)))
            {
               A++;    tr_step(11, "update", "A++;"); tr_i("A", A); tr_end();
            }
        }
     tr_out(13, "printf(\" %d\",A);", " %d", A);
     tr_step(14, "wait", "getch();"); tr_end();
     return 0;
}
