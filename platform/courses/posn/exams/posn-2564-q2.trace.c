/* Instrumented twin of posn-2564-q2.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   2 char str[] = {'A','K','F','C'};  3 int x,y,sum = 0;  5 x = 0;  6 for(y = 0 ; y <= 20; y++)
   8 x = y%4;  9 int i = 3 - x;  10 int n = str[i]-'A';  11 sum = sum + n;  13 printf("SUM = %d\n",sum);
   Lines 2 and 3 are file-scope definitions: C initialises them before main runs, so their values
   (read back from the program's own memory) are recorded once, as the first two steps of main.
   The block-scope int i / int n are recorded as 'assign' steps (one fresh value per round). */
#include "trace.h"
char str[] = {'A','K','F','C'};
int x,y,sum = 0;
int main(void) {
    tr_step(2, "decl", "char str[] = {'A','K','F','C'};");
    tr_c("str[0]", str[0]); tr_c("str[1]", str[1]); tr_c("str[2]", str[2]); tr_c("str[3]", str[3]); tr_end();
    tr_step(3, "decl", "int x,y,sum = 0;"); tr_i("x", x); tr_i("y", y); tr_i("sum", sum); tr_end();
    x = 0;              tr_step(5, "init", "x = 0;");               tr_i("x", x);     tr_end();
    for(y = 0, (tr_step(6, "init", "y = 0"), tr_i("y", y), tr_end());
        tr_cond(6, "y <= 20", y <= 20);
        y++, (tr_step(6, "update", "y++"), tr_i("y", y), tr_end()))
    {
        x = y%4;            tr_step(8, "assign", "x = y%4;");            tr_i("x", x);     tr_end();
        int i = 3 - x;      tr_step(9, "assign", "int i = 3 - x;");      tr_i("i", i);     tr_end();
        int n = str[i]-'A'; tr_step(10, "assign", "int n = str[i]-'A';"); tr_i("n", n);     tr_end();
        sum = sum + n;      tr_step(11, "assign", "sum = sum + n;");     tr_i("sum", sum); tr_end();
    }
  tr_out(13, "printf(\"SUM = %d\\n\",sum);", "SUM = %d\n", sum);
  return 0;
}
