/* POSN camp 1 theory 2562 Q3 (theory2562.pdf p.4, 6 points). The paper prints a box after each of char ch =, m = and
   j = (the value and the semicolon), and asks for the values that make the program print its letter triangle. This copy
   fills them with one right answer, ch = 'B', m = 0 and j = 1 (any m and j with j - m = 1 are right; see the lesson).
   Tokens as printed, except: conio.h/getch() removed and main() -> int main(void) + return 0 so a modern compiler
   accepts it, and #include "stdio.h" -> #include <stdio.h> (the same header; no effect on behaviour). No other fix.
   Indentation as printed: 5 / 8 / 12 spaces (the text layer of the proportional font; the page image agrees), like Q2
   and Q8 of the same paper. */
#include <stdio.h>
int main(void)
{
     int x,y,m,j;
     char ch = 'B';
     m = 0;
     j = 1;
     for(y=0;y<=5;y++)
     {
        for(x=0;x<=y;x++)
        {
            printf(" %c",ch);
            ch = ch+(j-m);
        }
        printf("\n");
     }
     return 0;
}
