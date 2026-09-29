/* POSN camp 1 theory practice paper 2565 (theory2565.pdf p.1, question 1, 2 points). The paper is headed
   "POSN Theory Practice (AY2022)" and is in English. Its code is set in a monospace font (Courier New), so
   tokens, the blank line 2 and the indentation (columns 2 / 5 / 9 / 13; the text layer and the page image
   agree) are copied exactly as printed. Spaces that the text layer holds at the end of some lines are not
   visible on the page and are not copied. The code is already standard C (<stdio.h>, int main(void),
   return 0, no conio.h/getch()), so nothing is changed: no compile fixes. */
#include <stdio.h>

int main(void) {
  int x,y,sum1,sum2 = 3,sum3;
  for(x=2;x<=22;x++)
  {
     sum1 = sum2;
     for(y = 1; y < x+1; y++)
     {
         if ((x%3)==0)
             sum1 = sum1+sum2;
         sum1++;
     }
     sum3 = sum1;
     sum2++;
  }
  printf("sum2 = %d\n",sum2);
  printf("sum3 = %d\n",sum3);
  return 0;
}
