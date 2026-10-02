/* POSN camp 1 theory 2564 Q4 (theory2564.pdf p.4). Tokens as printed, except: the paper declares ch at file scope
   with no type (ch = 'A';), pre-standard C in which int is assumed; a modern compiler wants the type, so this says
   int ch = 'A'; (no effect on behaviour). */
#include <stdio.h>
int x,y,i;
int ch = 'A';
int main(void) {
    for(y=0;y<=4;y++)
    {
        for(x=1;x<5;x++)
        {
            if ((x+y)%2 == 0)
                i = 1;
            else
                i = -1;
            printf("%c ",ch+x+y+i);
        }
        printf("\n");
    }
  return 0;
}
