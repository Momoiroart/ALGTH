/* POSN camp 1 theory 2561 Q5 (theory2561.pdf p.5). Tokens as printed, except: the misprint "= =" on lines 10 and
   12 is read as == (declared in posn-2561-q5.misprint; the paper's code does not compile with it), conio.h/getch()
   removed and main() -> int main(void) + return 0 so a modern compiler accepts it, and #include "stdio.h" ->
   #include <stdio.h> (no effect on behaviour). */
#include <stdio.h>
int main(void)
{
    int x,y,z;
    for(x=1; x<=5; x++)
        for(y=2; y < 4; y++)
        {
            z = x+y;
            if((z+x)%4 == 1)
                printf(" %d\n",z);
            if((x+y*z)%4 == 0)
                printf("%d  %d  %d\n",x,y,x+y);
        }
    return 0;
}
