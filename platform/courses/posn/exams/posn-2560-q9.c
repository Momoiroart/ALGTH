/* POSN camp 1 theory 2560 Q9 (theory2560.pdf p.9, 2 points). Tokens as printed, except:
   conio.h/getch() removed and main() -> int main(void) + return 0 so a modern compiler accepts it,
   #include "stdio.h" -> #include <stdio.h> (no effect on behaviour), and one disclosed fix:
   (void)&y; added after int x,y; because the printed code never uses y, which is warning C4101
   ('y': unreferenced local variable) at /W3. It only takes y's address: y keeps no value and is
   never read, so behaviour is unchanged (and no indeterminate value is read). */
#include <stdio.h>
int main(void)
{
    char ch1,ch2;
    int x,y;
    (void)&y;
    ch1 = 'A';
    ch2 = 'Z';
    for(x = 1;x<100;x++)
    {
        if((x%5) == 0)
            ch1 = ch1 + 1;
        if((x%12) == 0)
            ch2 = ch2 - 1;
    }
    printf("%c  %c\n",ch1,ch2);
    return 0;
}
