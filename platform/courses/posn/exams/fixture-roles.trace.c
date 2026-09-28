/* Test fixture for the player's condition roles (E1) and letter input (E4); not a POSN question.
   Instrumented twin of fixture-roles.c: same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line:
   4 int x, y, n = 0;  5 char ch = 'A';  6 for(x=1;x<=3;x++)  8 if(x%2==0)  9 n = n + x;
   10 else if(x==3)  11 ch = ch + 2;  13 ch++;  14 for(y=0;y<x;y++)  15 n = n + 1;
   16 while(n>3)  17 n = n - 3;  19 printf("%d %c\n",n,ch);
   Braces are added around the unbraced bodies only so each body can carry its record. */
#include "trace.h"
int main(void)
{
    int x, y, n = 0;
    tr_step(4, "decl", "int x, y, n = 0;"); tr_u("x"); tr_u("y"); tr_i("n", n); tr_end();
    char ch = 'A';
    tr_step(5, "decl", "char ch = 'A';"); tr_c("ch", ch); tr_end();
    for(x=1, (tr_step(6, "init", "x=1"), tr_i("x", x), tr_end());
        tr_cond(6, "x<=3", x<=3);
        x++, (tr_step(6, "update", "x++"), tr_i("x", x), tr_end()))
    {
        if(tr_cond(8, "x%2==0", x%2==0))
            { n = n + x;   tr_step(9, "assign", "n = n + x;");   tr_i("n", n);   tr_end(); }
        else if(tr_cond(10, "x==3", x==3))
            { ch = ch + 2; tr_step(11, "assign", "ch = ch + 2;"); tr_c("ch", ch); tr_end(); }
        else
            { ch++;        tr_step(13, "update", "ch++;");       tr_c("ch", ch); tr_end(); }
        for(y=0, (tr_step(14, "init", "y=0"), tr_i("y", y), tr_end());
            tr_cond(14, "y<x", y<x);
            y++, (tr_step(14, "update", "y++"), tr_i("y", y), tr_end()))
            { n = n + 1;   tr_step(15, "assign", "n = n + 1;");   tr_i("n", n);   tr_end(); }
        while(tr_cond(16, "n>3", n>3))
            { n = n - 3;   tr_step(17, "assign", "n = n - 3;");   tr_i("n", n);   tr_end(); }
    }
    tr_out(19, "printf(\"%d %c\\n\",n,ch);", "%d %c\n", n, ch);
    return 0;
}
