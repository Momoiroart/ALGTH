/* Instrumented twin of posn-2560-q4.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   5 int x,y,z;  6 int sum = 0;  7 char ch;  8 for(y=0;y<10;y++)  10 for(x=0;x<=20;x++)
   12 sum = sum + x+y;  13 if ((x*y)%3 == 0)  14 sum = sum -1;  16 if ((y%3)==0)  18 sum = sum % 26;
   19 ch = 'A' + sum;  20 printf(" %c \n",ch);  23 getch();  (getch prints nothing; recorded as a 'wait' step only)
   x, y, z and ch have no value after their declarations (recorded as unset; x, y and ch are set before
   they are read, z is never used). (void)&z; is the clean copy's disclosed C4101 fix (not a display
   line), so it has no record. The loop on line 10 runs inside the loop on line 8 (21 passes each time).
   The if on line 13 gets braces only so its body can hold the record for line 14; both conditions are
   the printed expressions, evaluated once inside tr_cond. */
#include "trace.h"
int main(void)
{
    int x,y,z;
    tr_step(5, "decl", "int x,y,z;"); tr_u("x"); tr_u("y"); tr_u("z"); tr_end();
    int sum = 0;
    tr_step(6, "decl", "int sum = 0;"); tr_i("sum", sum); tr_end();
    char ch;
    tr_step(7, "decl", "char ch;"); tr_u("ch"); tr_end();
    (void)&z;
    for(y=0, (tr_step(8, "init", "y=0"), tr_i("y", y), tr_end());
        tr_cond(8, "y<10", y<10);
        y++, (tr_step(8, "update", "y++"), tr_i("y", y), tr_end()))
    {
        for(x=0, (tr_step(10, "init", "x=0"), tr_i("x", x), tr_end());
            tr_cond(10, "x<=20", x<=20);
            x++, (tr_step(10, "update", "x++"), tr_i("x", x), tr_end()))
        {
            sum = sum + x+y;    tr_step(12, "assign", "sum = sum + x+y;"); tr_i("sum", sum); tr_end();
            if (tr_cond(13, "(x*y)%3 == 0", (x*y)%3 == 0))
            {
                sum = sum -1;   tr_step(14, "assign", "sum = sum -1;");    tr_i("sum", sum); tr_end();
            }
        }
        if (tr_cond(16, "(y%3)==0", (y%3)==0))
        {
            sum = sum % 26;     tr_step(18, "assign", "sum = sum % 26;");  tr_i("sum", sum); tr_end();
            ch = 'A' + sum;     tr_step(19, "assign", "ch = 'A' + sum;");  tr_c("ch", ch);   tr_end();
            tr_out(20, "printf(\" %c \\n\",ch);", " %c \n", ch);
        }
    }
    tr_step(23, "wait", "getch();"); tr_end();
    return 0;
}
