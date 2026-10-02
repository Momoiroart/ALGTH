#include <stdio.h>
int x,y,i,j,k,sum = 0;
int main(void) {
    for(x = -1; x < 5; x++)
        sum = sum + x;
     for(y = 10; y < 20; y = y + 2)
        sum = sum + y;
     i = y;
     j = sum;
     for(y = 20; y > 1; y = y - 2)
        sum = sum + y;
     sum = sum + i;
     i = y;
     printf("SUM = %d ",sum);
     sum = 0;
     for(k = 0; k < 11; k++)
         sum = sum + k;
     printf("SUM = %d\n",sum);

  return 0;
}
