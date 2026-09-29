/* Instrumented twin of posn-2566m-q6.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   2 int A = 3, B = 5;  4 int m = 0;  5 for(int x=0; x<5; x++)  6 if(((A+B)%3)!=0)  7 m = x;
   8 else if (m <= A)  9 m = B - 1;  11 if (m > B)  12 m = A+1;  13 m = A + B - 1;  14 A = A+2;
   15 B = A + m;  17 printf("%d  %d ",A,B);
   The globals are initialised before main starts, so their line-2 record is the first step.
   Braces are added around the unbraced if/else bodies only so each body can carry its record;
   the if / else if / else-if chain is the same as printed (the last if has no else). */
#include "trace.h"
int A = 3, B = 5;
/* for(int x=0; ...) declares x, so its init record rides in the initialiser: returns v unchanged. */
static int tr_init_i(int line, const char *hl, const char *name, int v) { tr_step(line, "init", hl); tr_i(name, v); tr_end(); return v; }
int main(void) {
  tr_step(2, "decl", "int A = 3, B = 5;"); tr_i("A", A); tr_i("B", B); tr_end();
  int m = 0;
  tr_step(4, "decl", "int m = 0;"); tr_i("m", m); tr_end();
  for(int x=tr_init_i(5, "int x=0", "x", 0);
      tr_cond(5, "x<5", x<5);
      x++, (tr_step(5, "update", "x++"), tr_i("x", x), tr_end())){
     if(tr_cond(6, "((A+B)%3)!=0", ((A+B)%3)!=0))
        { m = x;         tr_step(7, "assign", "m = x;");         tr_i("m", m); tr_end(); }
     else if (tr_cond(8, "m <= A", m <= A))
        { m = B - 1;     tr_step(9, "assign", "m = B - 1;");     tr_i("m", m); tr_end(); }
     else
        { if (tr_cond(11, "m > B", m > B))
            { m = A+1;   tr_step(12, "assign", "m = A+1;");      tr_i("m", m); tr_end(); } }
      m = A + B - 1;     tr_step(13, "assign", "m = A + B - 1;"); tr_i("m", m); tr_end();
      A = A+2;           tr_step(14, "assign", "A = A+2;");       tr_i("A", A); tr_end();
      B = A + m;         tr_step(15, "assign", "B = A + m;");     tr_i("B", B); tr_end();
  }
  tr_out(17, "printf(\"%d  %d \",A,B);", "%d  %d ", A, B);
  return 0;
}
