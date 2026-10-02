/* POSN camp 1 theory 2564 Q7 (theory2564.pdf p.5, 3 points). Tokens exactly as printed: the paper
   already uses <stdio.h>, int main(void) and return 0 and has no conio.h/getch(), so nothing is
   changed (no fixes). Indentation as printed (the page's text layer and image agree): 2 / 5 / 5 /
   8 / 8 / 8 / 8 / 11 / 5 / 2. The same loop and if as Q6 on the same page. */
#include <stdio.h>
int x,y,ch = 0;
int main(void) {
  for(x=1;x<=100;x++)
     if(((x%3)==0)||((x%5)==0))
     {
        x++;
        ch = ch+x;
        ch = ch%24;
        if ((x%5)==0)
           printf("%c ",'A'+ch);
     }
  return 0;
}
