/* POSN1 Theory Practice (midtest AY2023), unofficial English translation, Q6 (page 7, 4 points).
   Code exactly as printed (theory2566m-unofficial p.7). No fixes needed: the paper already uses
   <stdio.h>, int main(void) and return 0, and has no conio.h/getch(). */
#include <stdio.h>
int A = 3, B = 5;
int main(void) {
  int m = 0;
  for(int x=0; x<5; x++){
     if(((A+B)%3)!=0)
        m = x;
     else if (m <= A)
             m = B - 1;
          else
             if (m > B)
                m = A+1;
      m = A + B - 1;
      A = A+2;
      B = A + m;
  }
  printf("%d  %d ",A,B);
  return 0;
}
