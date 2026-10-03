/* Instrumented twin of posn-2562-q3.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   5 int x,y,m,j;  6 char ch = 'B';  7 m = 0;  8 j = 1;  9 for(y=0;y<=5;y++)  11 for(x=0;x<=y;x++)
   13 printf(" %c",ch);  14 ch = ch+(j-m);  16 printf("\n");  18 getch();
   (getch prints nothing; recorded as a 'wait' step only)
   The boxed values (lines 6-8) are recorded with their semicolons, as the box covers them on the paper. */
#include "trace.h"
int main(void)
{
     int x,y,m,j;
     tr_step(5, "decl", "int x,y,m,j;"); tr_u("x"); tr_u("y"); tr_u("m"); tr_u("j"); tr_end();
     char ch = 'B';
     tr_step(6, "decl", "char ch = 'B';"); tr_c("ch", ch); tr_end();
     m = 0;   tr_step(7, "assign", "m = 0;"); tr_i("m", m); tr_end();
     j = 1;   tr_step(8, "assign", "j = 1;"); tr_i("j", j); tr_end();
     for(y=0, (tr_step(9, "init", "y=0"), tr_i("y", y), tr_end());
         tr_cond(9, "y<=5", y<=5);
         y++, (tr_step(9, "update", "y++"), tr_i("y", y), tr_end()))
     {
        for(x=0, (tr_step(11, "init", "x=0"), tr_i("x", x), tr_end());
            tr_cond(11, "x<=y", x<=y);
            x++, (tr_step(11, "update", "x++"), tr_i("x", x), tr_end()))
        {
            tr_out(13, "printf(\" %c\",ch);", " %c", ch);
            ch = ch+(j-m);   tr_step(14, "assign", "ch = ch+(j-m);"); tr_c("ch", ch); tr_end();
        }
        tr_out(16, "printf(\"\\n\");", "\n");
     }
     tr_step(18, "wait", "getch();"); tr_end();
     return 0;
}
