/* POSN camp 1 theory practice paper 2567 (unofficial) Q1 (theory2567m.pdf p.1, top; 1 point). The paper is an Xcode
   screenshot whose printed line numbers run 8-17 (lines 1-7 are cropped off), so the display file
   holds those 10 lines and the lesson needs firstLine = 8. Code exactly as printed: the paper already
   uses <stdio.h>, int main(void) and return 0, with no conio.h/getch(), so nothing is changed (no fixes). */
#include <stdio.h>

int main(void)
{
    int x,sum = 0;
    for(x = -1;x<=100;x++)
        sum = sum+x;
    printf("Sum = %d\n",sum);
    return 0;
}
