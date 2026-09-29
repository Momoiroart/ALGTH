/* POSN camp 1 theory 2560 Q4 (theory2560.pdf p.4, 4 points). Tokens as printed, except: conio.h/getch()
   removed and main() -> int main(void) + return 0 so a modern compiler accepts it,
   #include "stdio.h" -> #include <stdio.h> (no effect on behaviour), and one disclosed fix:
   (void)&z; added after the declarations because the printed code never uses z, which is warning C4101
   ('z': unreferenced local variable) at /W3. It only takes z's address: z keeps no value and is
   never read, so behaviour is unchanged (as 2560 Q9 does for its unused y).
   Indentation: the paper uses a proportional font (Calibri; the text layer gives 5 / 7 / 11 / 14 spaces).
   Shown with 4-space steps by structure. The paper prints lines 18-20 (sum = sum % 26; ch = 'A' + sum;
   printf) one level deeper than their braces, as deep as line 14; they are shown one level inside the
   braces of the if on line 16, where they belong. ch = 'A' + sum stores an int in a char: sum is 0..25
   after % 26, so the value always fits. */
#include <stdio.h>
int main(void)
{
    int x,y,z;
    int sum = 0;
    char ch;
    (void)&z;
    for(y=0;y<10;y++)
    {
        for(x=0;x<=20;x++)
        {
            sum = sum + x+y;
            if ((x*y)%3 == 0)
                sum = sum -1;
        }
        if ((y%3)==0)
        {
            sum = sum % 26;
            ch = 'A' + sum;
            printf(" %c \n",ch);
        }
    }
    return 0;
}
