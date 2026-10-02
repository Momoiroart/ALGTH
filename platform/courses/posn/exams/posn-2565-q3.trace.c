/* Instrumented twin of posn-2565-q3.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   2 char ch1 = 'A';  3 char ch2 = 'Z';  4 char ch3,ch4;  5 int y;  7 for(int x = 1; x <= 25; x++)
   9 for(y = 30; y > 0; y--)  11 if(x>y)  12 ch3 = ch1+(y%25);  14 ch4 = ch2-(y%25);  15 if((x+y)%50 == 0)
   16 printf("%c  %c\n",ch3,ch4);  20 printf("Char = %c   %c\n",ch3,ch4);  (return 0 is not recorded)
   ch1, ch2, ch3, ch4 and y are globals: they hold 'A', 'Z', char 0, char 0 and 0 before main starts, so their records
   are the first steps of main. The outer for declares its own x (C99): int x = 1 is recorded by tr_init_i, which
   returns the initializer's value unchanged into x. Each condition is the printed expression, evaluated once inside
   tr_cond; each branch gets braces only so it can hold its record. */
#include "trace.h"
static int tr_init_i(int line, const char *hl, const char *name, int v) { tr_step(line, "init", hl); tr_i(name, v); tr_end(); return v; }
char ch1 = 'A';
char ch2 = 'Z';
char ch3,ch4;
int y;
int main(void) {
    tr_step(2, "decl", "char ch1 = 'A';"); tr_c("ch1", ch1); tr_end();
    tr_step(3, "decl", "char ch2 = 'Z';"); tr_c("ch2", ch2); tr_end();
    tr_step(4, "decl", "char ch3,ch4;"); tr_c("ch3", ch3); tr_c("ch4", ch4); tr_end();
    tr_step(5, "decl", "int y;"); tr_i("y", y); tr_end();
    for(int x = tr_init_i(7, "int x = 1", "x", 1);
        tr_cond(7, "x <= 25", x <= 25);
        x++, (tr_step(7, "update", "x++"), tr_i("x", x), tr_end()))
    {
       for(y = 30, (tr_step(9, "init", "y = 30"), tr_i("y", y), tr_end());
           tr_cond(9, "y > 0", y > 0);
           y--, (tr_step(9, "update", "y--"), tr_i("y", y), tr_end()))
        {
            if(tr_cond(11, "x>y", x>y))
                { ch3 = ch1+(y%25); tr_step(12, "assign", "ch3 = ch1+(y%25);"); tr_c("ch3", ch3); tr_end(); }
            else
                { ch4 = ch2-(y%25); tr_step(14, "assign", "ch4 = ch2-(y%25);"); tr_c("ch4", ch4); tr_end(); }
            if(tr_cond(15, "(x+y)%50 == 0", (x+y)%50 == 0))
                tr_out(16, "printf(\"%c  %c\\n\",ch3,ch4);", "%c  %c\n", ch3, ch4);
        }

    }
    tr_out(20, "printf(\"Char = %c   %c\\n\",ch3,ch4);", "Char = %c   %c\n", ch3, ch4);
  return 0;
}
