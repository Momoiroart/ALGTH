/* POSN camp 1 theory 2563 Q3 (theory2563.pdf p.3, 6 points). Tokens and indentation as printed (the paper is
   set in a monospace font: indents at columns 2 / 5 / 8 / 11). The paper's code is already standard C
   (int main(void), return 0, no conio.h/getch()), so nothing is changed. */
#include <stdio.h>

int main(void)
{
  int x,y,z,m;
  char ch1 = 'A';
  for(y=0;y<=5;y++)
  {
     for(x=0;x<=5;x++)
     {
        for(z = 0;z <= x; z++)
           printf(" ");
        if(x>=y)
           printf("%c",ch1++);
     }
     printf("\n");
     ch1 = 'B'+x+y;
     m = (x+y)%23;
  }
  return 0;
}
