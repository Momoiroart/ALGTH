/* POSN camp 1 theory 2560 Q3 (theory2560.pdf p.3, bottom). Tokens as printed, except: conio.h/getch()
   removed and main() -> int main(void) + return 0 so a modern compiler accepts it, and
   #include "stdio.h" -> #include <stdio.h> (no effect on behaviour). No other fix was needed. */
#include <stdio.h>
int main(void)
{
    int x,sum = 0;
    for(x=0;x<=60;x++)
    {
        if ((x%7)==0)
            sum = sum+x;
    }
    printf("%d\n",sum);
    return 0;
}
