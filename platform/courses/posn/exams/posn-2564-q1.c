/* POSN camp 1 theory 2564 Q1 (theory2564.pdf p.2, 2 points). Tokens exactly as printed (digits that the page
   sets in a smaller font are the same tokens): the paper already uses <stdio.h>, int main(void) and return 0
   and has no conio.h/getch(), so nothing is changed (no fixes). The paper uses a proportional font (Calibri,
   space 3.17 pt): the text layer and the glyph positions give 4 / 8 / 11 / 14 spaces, with printf and return
   at 2. Shown with 4-space steps (if at 12 and x++ at 16, each one level past the line above, as 2560 Q9
   shows 4/8/11 as 4/8/12); printf and return keep the paper's half step (2 spaces), as in 2564 Q2.
   x, y and sum are globals, so C sets them to 0 before main starts. int i (C99) lives only inside the for. */
#include <stdio.h>
int x,y,sum;
int main(void) {
    sum = 0;
    for(y = 0; y <= 100 ; y++)
    {
        x = 0;
        for(int i = 0; i <= 12;i++)
            if ((i%3)==0)
                x++;
        sum = sum + x;
    }
  printf("SUM = %d\n",sum);
  return 0;
}
