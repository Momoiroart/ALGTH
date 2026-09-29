/* POSN camp 1 theory practice paper 2565 (theory2565.pdf p.1, question 2, 3 points). The paper is headed
   "POSN Theory Practice (AY2022)" and is in English. Its code is set in a monospace font (Courier New), so
   tokens, the blank line 2 and the indentation (columns 2 / 5 / 9 / 13; the text layer and the page image
   agree) are copied exactly as printed. Spaces that the text layer holds at the end of some lines (after
   else, for example) are not visible on the page and are not copied. The code is already standard C
   (<stdio.h>, int main(void), return 0, no conio.h/getch()), so nothing is changed: no compile fixes.
   ch1 = ch+((x+y)%25) stores an int in a char; the value is 0..24 above 'A', so it always fits. */
#include <stdio.h>

int main(void) {
  int x,y,sum1,sum2 = 3,sum3;
  char ch = 'A',ch1;
  for(x=2;x<=22;x++)
  {
     sum1 = sum2;
     for(y = (x*2); y > 0; y--)
     {
         if ((x%3)==0)
             sum1 = sum1+sum2;
         else
             sum1++;
         ch1 = ch+((x+y)%25);
     }
     sum3 = sum1;
     sum2++;
  }
  printf("sum2 = %d\n",sum2);
  printf("sum3 = %d\n",sum3);
  printf("Char = %c\n",ch1);
  return 0;
}
