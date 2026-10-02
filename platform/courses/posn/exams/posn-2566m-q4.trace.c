/* Instrumented twin of posn-2566m-q4.c. Same statements in the same order; every statement is
   followed by a tr_* record that names the DISPLAY line (as printed on the exam paper):
   2 char ch = 'A';  4 for(int x = 4; x<25; x++){  5 if((x%3)==0)  6 printf("%c ",'B'+x);  8 printf("\n");
   9 for(int x = 3; x<25; x++){  10 if((x%5)==0)  11 printf("%c ",'B'+x);  (no conio.h/getch(), so no 'wait' step)
   ch is a global char the program never uses: it holds 'A' before main starts, so its record is the first step
   of main. Each for declares its own x (C99): int x = 4 and int x = 3 are recorded by tr_init_i, which returns the
   initializer's value unchanged into x. 'B'+x is computed inside printf, so lines 6 and 11 record only their
   output. Each condition is the printed expression, evaluated once inside tr_cond. */
#include "trace.h"
static int tr_init_i(int line, const char *hl, const char *name, int v) { tr_step(line, "init", hl); tr_i(name, v); tr_end(); return v; }
char ch = 'A';
int main(void) {
    tr_step(2, "decl", "char ch = 'A';"); tr_c("ch", ch); tr_end();
    for(int x = tr_init_i(4, "int x = 4", "x", 4);
        tr_cond(4, "x<25", x<25);
        x++, (tr_step(4, "update", "x++"), tr_i("x", x), tr_end())){
       if(tr_cond(5, "(x%3)==0", (x%3)==0))
           tr_out(6, "printf(\"%c \",'B'+x);", "%c ", 'B'+x);
    }
    tr_out(8, "printf(\"\\n\");", "\n");
    for(int x = tr_init_i(9, "int x = 3", "x", 3);
        tr_cond(9, "x<25", x<25);
        x++, (tr_step(9, "update", "x++"), tr_i("x", x), tr_end())){
        if(tr_cond(10, "(x%5)==0", (x%5)==0))
           tr_out(11, "printf(\"%c \",'B'+x);", "%c ", 'B'+x);
    }
  return 0;
}
