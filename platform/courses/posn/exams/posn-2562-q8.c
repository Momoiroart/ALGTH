/* POSN camp 1 theory 2562 Q8 (theory2562.pdf p.9, 2 points). Tokens as printed, except: conio.h/getch()
   removed and main() -> int main(void) + return 0 so a modern compiler accepts it, and
   #include "stdio.h" -> #include <stdio.h> (the same header; no effect on behaviour). No other fix.
   The paper uses a proportional font (Calibri): the text layer gives 5 / 8 / 12 / 15 spaces. Shown with
   4-space steps by structure (4 / 8 / 12 / 16), like the 2560 lessons. printf(" %d",A) ends with no newline. */
#include <stdio.h>
int main(void)
{
    int x,y,A;
    A = 0;
    for(y=0; y<=50; y=y+3)
        for(x=50; x>0; x=x-2)
        {
            if((x%6) == (y%6))
                A++;
        }
    printf(" %d",A);
    return 0;
}
