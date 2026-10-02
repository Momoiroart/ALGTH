/* Instrumented twin of posn-2566m-q1.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   3 int a,b,x,y,m;  4 for(a=0; a<4; a++){  5 for(b=1; b<5; b++){  6 m = a+b;  7 if (m > 9)  8 m = 0;
   9 printf("%d ",m);  11 printf("\n");  13 for(a=-1; a<3; a++){  14 for(b=1; b<5; b++){  15 m = a+b;
   16 if (m > 5)  17 m = 0;  18 printf("%d ",m);  20 printf("\n");  (return 0 is not recorded)
   (void)&x; (void)&y; is the clean copy's disclosed C4101 fix (not a display line), so it has no record.
   m = 0; puts a constant in a box, so it is an 'init' step. Each if's body gets braces only so it can hold its
   record. */
#include "trace.h"
int main(void) {
    int a,b,x,y,m;
    tr_step(3, "decl", "int a,b,x,y,m;"); tr_u("a"); tr_u("b"); tr_u("x"); tr_u("y"); tr_u("m"); tr_end();
    (void)&x; (void)&y;
    for(a=0, (tr_step(4, "init", "a=0"), tr_i("a", a), tr_end());
        tr_cond(4, "a<4", a<4);
        a++, (tr_step(4, "update", "a++"), tr_i("a", a), tr_end())){
       for(b=1, (tr_step(5, "init", "b=1"), tr_i("b", b), tr_end());
           tr_cond(5, "b<5", b<5);
           b++, (tr_step(5, "update", "b++"), tr_i("b", b), tr_end())){
           m = a+b;  tr_step(6, "assign", "m = a+b;"); tr_i("m", m); tr_end();
           if (tr_cond(7, "m > 9", m > 9))
                   { m = 0;  tr_step(8, "init", "m = 0;"); tr_i("m", m); tr_end(); }
               tr_out(9, "printf(\"%d \",m);", "%d ", m);
       }
       tr_out(11, "printf(\"\\n\");", "\n");
    }
    for(a=-1, (tr_step(13, "init", "a=-1"), tr_i("a", a), tr_end());
        tr_cond(13, "a<3", a<3);
        a++, (tr_step(13, "update", "a++"), tr_i("a", a), tr_end())){
       for(b=1, (tr_step(14, "init", "b=1"), tr_i("b", b), tr_end());
           tr_cond(14, "b<5", b<5);
           b++, (tr_step(14, "update", "b++"), tr_i("b", b), tr_end())){
           m = a+b;  tr_step(15, "assign", "m = a+b;"); tr_i("m", m); tr_end();
           if (tr_cond(16, "m > 5", m > 5))
                   { m = 0;  tr_step(17, "init", "m = 0;"); tr_i("m", m); tr_end(); }
               tr_out(18, "printf(\"%d \",m);", "%d ", m);
       }
       tr_out(20, "printf(\"\\n\");", "\n");
    }
  return 0;
}
