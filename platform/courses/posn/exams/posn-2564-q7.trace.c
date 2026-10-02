/* Instrumented twin of posn-2564-q7.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper; no printed
   line numbers, so the code counts from 1):
   2 int x,y,ch = 0;  4 for(x=1;x<=100;x++)  5 if(((x%3)==0)||((x%5)==0))  7 x++;  8 ch = ch+x;
   9 ch = ch%24;  10 if ((x%5)==0)  11 printf("%c ",'A'+ch);  (no conio.h/getch(), so no 'wait' step)
   x, y and ch are globals: they hold 0 before main starts, so their record is the first step of main.
   ch is an int (it holds 0 to 23); 'A'+ch is computed inside printf, so line 11 records only its output.
   The body x++ on line 7 is an 'update' step on its own line (E8); the loop's own x++ is the 'update'
   on line 4. Each condition is the printed expression, evaluated once (with the same || short-circuit)
   inside tr_cond. */
#include "trace.h"
int x,y,ch = 0;
int main(void) {
  tr_step(2, "decl", "int x,y,ch = 0;"); tr_i("x", x); tr_i("y", y); tr_i("ch", ch); tr_end();
  for(x=1, (tr_step(4, "init", "x=1"), tr_i("x", x), tr_end());
      tr_cond(4, "x<=100", x<=100);
      x++, (tr_step(4, "update", "x++"), tr_i("x", x), tr_end()))
     if(tr_cond(5, "((x%3)==0)||((x%5)==0)", ((x%3)==0)||((x%5)==0)))
     {
        x++;          tr_step(7, "update", "x++;");        tr_i("x", x);   tr_end();
        ch = ch+x;    tr_step(8, "assign", "ch = ch+x;");  tr_i("ch", ch); tr_end();
        ch = ch%24;   tr_step(9, "assign", "ch = ch%24;"); tr_i("ch", ch); tr_end();
        if (tr_cond(10, "(x%5)==0", (x%5)==0))
           tr_out(11, "printf(\"%c \",'A'+ch);", "%c ", 'A'+ch);
     }
  return 0;
}
