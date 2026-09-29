/* POSN camp 1 theory 2562 Q2 (theory2562.pdf p.3). Tokens and indentation as printed, except: conio.h/getch()
   removed and main() -> int main(void) + return 0 so a modern compiler accepts it, and
   #include "stdio.h" -> #include <stdio.h> (the same header; no effect on behaviour). No other fix. */
#include <stdio.h>
int main(void)
{
     int x,sum = 0;
     for(x=0;x<=60;x++)
     {
        if ((x%7)==0)
        {
           sum = sum+x;
           sum = sum+x;
        }
     }
     printf("%d\n",sum);
     return 0;
}
