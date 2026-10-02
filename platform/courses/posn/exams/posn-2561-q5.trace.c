/* Instrumented twin of posn-2561-q5.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   5 int x,y,z;  6 for(x=1; x<=5; x++)  7 for(y=2; y < 4; y++)  9 z = x+y;  10 if((z+x)%4 = = 1)
   11 printf(" %d\n",z);  12 if((x+y*z)%4 = = 0)  13 printf("%d  %d  %d\n",x,y,x+y);  15 getch();
   (getch prints nothing; recorded as a 'wait' step only)
   E18: lines 10 and 12 are printed with the misprint "= =" (exams/posn-2561-q5.misprint). Each check records the
   printed text as its highlighted part and evaluates ==, as the clean program does. Each body of the outer for and
   of the ifs gets braces only so it can hold its record. */
#include "trace.h"
int main(void)
{
    int x,y,z;
    tr_step(5, "decl", "int x,y,z;"); tr_u("x"); tr_u("y"); tr_u("z"); tr_end();
    for(x=1, (tr_step(6, "init", "x=1"), tr_i("x", x), tr_end());
        tr_cond(6, "x<=5", x<=5);
        x++, (tr_step(6, "update", "x++"), tr_i("x", x), tr_end()))
    {
        for(y=2, (tr_step(7, "init", "y=2"), tr_i("y", y), tr_end());
            tr_cond(7, "y < 4", y < 4);
            y++, (tr_step(7, "update", "y++"), tr_i("y", y), tr_end()))
        {
            z = x+y;  tr_step(9, "assign", "z = x+y;"); tr_i("z", z); tr_end();
            if(tr_cond(10, "(z+x)%4 = = 1", (z+x)%4 == 1))
                tr_out(11, "printf(\" %d\\n\",z);", " %d\n", z);
            if(tr_cond(12, "(x+y*z)%4 = = 0", (x+y*z)%4 == 0))
                tr_out(13, "printf(\"%d  %d  %d\\n\",x,y,x+y);", "%d  %d  %d\n", x, y, x+y);
        }
    }
    tr_step(15, "wait", "getch();"); tr_end();
    return 0;
}
