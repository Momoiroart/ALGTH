/* Instrumented twin of posn-2566m-q2.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   2 int x,y,m;  4 for(y=6; y>0;y=y-2){  5 for(x=2; x<5;x++){  6 m = x+y;  7 if((x+y)>6)  8 m = m - (x+y);
   9 printf(" %d",m);  11 printf("\n");  (return 0 is not recorded)
   x, y and m are globals: they hold 0 before main starts, so their record is the first step of main. The outer for's
   y=y-2 is its update step, like an x++. The if's body gets braces only so it can hold its record. */
#include "trace.h"
int x,y,m;
int main(void) {
    tr_step(2, "decl", "int x,y,m;"); tr_i("x", x); tr_i("y", y); tr_i("m", m); tr_end();
    for(y=6, (tr_step(4, "init", "y=6"), tr_i("y", y), tr_end());
        tr_cond(4, "y>0", y>0);
        y=y-2, (tr_step(4, "update", "y=y-2"), tr_i("y", y), tr_end())){
       for(x=2, (tr_step(5, "init", "x=2"), tr_i("x", x), tr_end());
           tr_cond(5, "x<5", x<5);
           x++, (tr_step(5, "update", "x++"), tr_i("x", x), tr_end())){
          m = x+y;  tr_step(6, "assign", "m = x+y;"); tr_i("m", m); tr_end();
          if(tr_cond(7, "(x+y)>6", (x+y)>6))
              { m = m - (x+y);  tr_step(8, "assign", "m = m - (x+y);"); tr_i("m", m); tr_end(); }
          tr_out(9, "printf(\" %d\",m);", " %d", m);
       }
       tr_out(11, "printf(\"\\n\");", "\n");
    }
  return 0;
}
