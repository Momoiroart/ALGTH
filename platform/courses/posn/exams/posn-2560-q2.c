/* POSN camp 1 theory 2560 Q2 (theory2560.pdf p.3). Tokens as printed; only conio.h/getch()
   removed and main() -> int main(void) + return 0 so a modern compiler accepts it. */
#include <stdio.h>
int main(void)
{
    int x = 2,y = 0;
    char ch1;
    for(ch1 = 'A';ch1 <= 'Z'; ch1++)
    {
        y = y+x;
    }
    printf("%d \n",y);
    return 0;
}
