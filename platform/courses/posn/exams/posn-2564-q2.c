/* POSN camp 1 theory 2564 Q2 (theory2564.pdf p.3, 2 points). Tokens exactly as printed: the paper
   already uses int main(void) and return 0 and has no conio.h/getch(), so nothing is changed. */
#include <stdio.h>
char str[] = {'A','K','F','C'};
int x,y,sum = 0;
int main(void) {
    x = 0;
    for(y = 0 ; y <= 20; y++)
    {
        x = y%4;
        int i = 3 - x;
        int n = str[i]-'A';
        sum = sum + n;
    }
  printf("SUM = %d\n",sum);
  return 0;
}
