/* POSN camp 1 theory 2563 Q2 (theory2563.pdf p.2, 6 points). Tokens and indentation as printed (the paper is
   set in a monospace font: indents at columns 2 / 5 / 9). The paper's code is already standard C
   (int main(void), return 0, no conio.h/getch()), so nothing is changed. */
#include <stdio.h>
int main(void)
{
  int x,y,m;
  char ch1 = 'A';
  for(y=0;y<=5;y++)
  {
     for(x=0;x<=5;x++)
         printf("%c ",ch1++);
     printf("\n");
     ch1 = 'B'+x+y;
     m = (x+y)%23;
  }
  return 0;
}
