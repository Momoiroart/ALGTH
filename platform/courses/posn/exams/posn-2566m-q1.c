/* POSN 2566 midterm (unofficial English translation) Q1 (theory2566m-unofficial.pdf p.2, 5 points); the Thai
   original (2566 posncom66.pdf p.2) has the same code. Tokens as printed, with one disclosed fix:
   (void)&x; (void)&y; added after int a,b,x,y,m; because the printed code never uses x or y, which is warning C4101
   ('x': unreferenced local variable) at /W3. It only takes their addresses: x and y keep no value and are never
   read, so behaviour is unchanged (as 2560 Q9 does for its unused y). */
#include <stdio.h>
int main(void) {
    int a,b,x,y,m;
    (void)&x; (void)&y;
    for(a=0; a<4; a++){
       for(b=1; b<5; b++){
           m = a+b;
           if (m > 9)
                   m = 0;
               printf("%d ",m);
       }
       printf("\n");
    }
    for(a=-1; a<3; a++){
       for(b=1; b<5; b++){
           m = a+b;
           if (m > 5)
                   m = 0;
               printf("%d ",m);
       }
       printf("\n");
    }
  return 0;
}
