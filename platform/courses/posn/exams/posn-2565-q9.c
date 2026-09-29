/* POSN camp 1 theory paper 2565 (theory2565.pdf p.5, question 9, 1 point). The paper is headed
   "POSN Theory Practice (AY2022)" and is in English. Its code is set in a monospace font (Courier New), so
   tokens and the indentation (columns 2 / 5 / 9 / 13; the text layer and the page image agree) are
   copied exactly as printed. Spaces that the text layer holds at the end of some lines are not visible
   on the page and are not copied. The code is already standard C (<stdio.h>, int main(void), return 0,
   no conio.h/getch()), so nothing is changed: no compile fixes. x, y and sum are globals, so C sets
   them to 0 before main starts. */
#include <stdio.h>
int x,y,sum = 0;
int main(void) {
  for(x = 0; x <= 20; x++)
     for(y=100; y > -1; y--)
         if ((x%3 == 0)&&(y%41)==0)
             sum = sum + x + y;
  printf("Sum = %d\n",sum);
  return 0;
}
