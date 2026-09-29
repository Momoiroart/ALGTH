/* POSN camp 1 theory 2560 Q1 (theory2560.pdf p.2). Tokens as printed, except: conio.h/getch()
   removed and main() -> int main(void) + return 0 so a modern compiler accepts it, and
   #include "stdio.h" -> #include <stdio.h> (no effect on behaviour). */
#include <stdio.h>
int main(void)
{
    int x,y,sum = 0;
    for(x=0;x<=10;x++)
    {
        y = x*2;
        sum = sum + y;
        y = y+1;

    }
    printf("%d\n",sum);
    return 0;
}
