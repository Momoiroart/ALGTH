/* POSN camp 1 theory practice paper 2567 (theory2567m.pdf p.6, question 7, 2 points). The paper numbers
   its code from line 8 (the screenshot starts there): display line 1 below is printed line 8, so printed
   line n = display line n-7 (firstLine 8, exams/posn-2567m-q7.first-line). Tokens and indentation as
   printed (monospace font, 4-space indents, measured on the page image; the space before \n in the printf
   format is on the paper). The code is already standard C (int main(void), return 0, no conio.h/getch()),
   so nothing is changed: no compile fixes. x, y and sum are globals, so C sets them to 0 before main starts. */
#include <stdio.h>
int x,y,sum = 0;
int m = 5;
int main(void) {
    for (x = 0; x < 10; x++)
        for(y = 2; y <= 10; y++)
        {
            if (((x+y)%7)==0)
                m = x;
            sum = sum + m + x;
        }
    printf("sum = %d \n",sum);
    return 0;
}
