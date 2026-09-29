/* POSN camp 1 theory 2564 Q6 (theory2564.pdf p.5, 3 points). Tokens exactly as printed: the paper
   already uses <stdio.h>, int main(void) and return 0 and has no conio.h/getch(), so nothing is
   changed (no fixes). Indentation as measured on the page image: 2 / 5 / 5 / 8 / 8 / 5 / 2 / 2. */
#include <stdio.h>
int x,y,sum = 0;
int main(void) {
  for(x=1;x<=100;x++)
     if(((x%3)==0)||((x%5)==0))
     {
        x++;
        sum = sum+x;
     }
  printf("sum = %d",sum);
  return 0;
}
