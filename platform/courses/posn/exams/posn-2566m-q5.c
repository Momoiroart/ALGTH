/* POSN1 Theory Practice (midtest AY2023), unofficial English translation of the POSN Bangkok-centre
   camp-1 midterm (theory2566m-unofficial.pdf p.6, question 5, 5 points). Code exactly as printed: the
   paper already uses <stdio.h>, int main(void) and return 0, so nothing is changed (no fixes).
   The paper prints its own line numbers 1-18, so the code counts from 1 as usual (no firstLine).
   It is set in a monospace font (Courier New): tokens, the blank line 6 and the indentation (columns
   2 / 5 / 9) are copied exactly. Spaces that the text layer holds on line 6 and at the end of some lines
   are not visible on the page and are not copied. ch_print = ch+(...%26) stores an int in a char: the
   value is 0..25 above 'A', so it always fits. ch_count is set but never used, as printed. */
#include <stdio.h>
int ch_count;
char ch = 'A';
char ch_print;
int main(void) {

  ch_count = 5;
  for(int y=1;y<=5;y++)
  {
     for(int x = 1; x <=6 ;x++)
     {
         ch_print = ch+((int)(y+(x-1)*5 - 1)%26);
         printf("  %c",ch_print);
     }
     printf("\n");
  }
  return 0;
}
