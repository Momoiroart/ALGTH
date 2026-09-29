/* POSN1 Theory Practice (midtest AY2023), unofficial English translation of the POSN Bangkok-centre
   camp-1 midterm (theory2566m-unofficial.pdf p.8, question 7). Code exactly as printed: the paper
   already uses <stdio.h>, int main(void) and return 0, so nothing is changed (no fixes). */
#include <stdio.h>
int sum = 0;
int main(void) {
    for(int x=0; x<100; x++)
    {
         if(((x%3)==0)&&((x%5)==0))
             sum = sum + x;
    }
  printf("SUM = %d ",sum);
  return 0;
}
