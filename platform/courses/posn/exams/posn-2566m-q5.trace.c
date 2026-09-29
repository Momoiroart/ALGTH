/* Instrumented twin of posn-2566m-q5.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (the paper prints line numbers 1-18):
   2 int ch_count;  3 char ch = 'A';  4 char ch_print;  7 ch_count = 5;  8 for(int y=1;y<=5;y++)
   10 for(int x = 1; x <=6 ;x++)  12 ch_print = ch+((int)(y+(x-1)*5 - 1)%26);  13 printf("  %c",ch_print);
   15 printf("\n");  (the paper has no conio.h/getch(), so there is no 'wait' step)
   Lines 2-4 are file-scope definitions: C initialises them before main runs (ch_count = 0, ch = 'A',
   ch_print = char 0), so their values, read back from the program's own memory, are the first three
   steps of main. ch_count = 5; puts a constant in a box, so it is an 'init' step (like 2564 Q2's x = 0;).
   int y=1 and int x = 1 are recorded by tr_init_i, which returns the initializer's value unchanged.
   In C, y and x live only inside their for; the replay boxes keep their last values (6 and 7). */
#include "trace.h"
/* for(int y=1; ...) declares y (and line 10 declares x), so the init record rides in the initialiser: returns v unchanged. */
static int tr_init_i(int line, const char *hl, const char *name, int v) { tr_step(line, "init", hl); tr_i(name, v); tr_end(); return v; }
int ch_count;
char ch = 'A';
char ch_print;
int main(void) {
  tr_step(2, "decl", "int ch_count;"); tr_i("ch_count", ch_count); tr_end();
  tr_step(3, "decl", "char ch = 'A';"); tr_c("ch", ch); tr_end();
  tr_step(4, "decl", "char ch_print;"); tr_c("ch_print", ch_print); tr_end();

  ch_count = 5;  tr_step(7, "init", "ch_count = 5;"); tr_i("ch_count", ch_count); tr_end();
  for(int y=tr_init_i(8, "int y=1", "y", 1);
      tr_cond(8, "y<=5", y<=5);
      y++, (tr_step(8, "update", "y++"), tr_i("y", y), tr_end()))
  {
     for(int x = tr_init_i(10, "int x = 1", "x", 1);
         tr_cond(10, "x <=6", x <=6);
         x++, (tr_step(10, "update", "x++"), tr_i("x", x), tr_end()))
     {
         ch_print = ch+((int)(y+(x-1)*5 - 1)%26);
         tr_step(12, "assign", "ch_print = ch+((int)(y+(x-1)*5 - 1)%26);"); tr_c("ch_print", ch_print); tr_end();
         tr_out(13, "printf(\"  %c\",ch_print);", "  %c", ch_print);
     }
     tr_out(15, "printf(\"\\n\");", "\n");
  }
  return 0;
}
