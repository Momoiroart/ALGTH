#include <stdio.h>
int x, y, sum = 0;
int main(void) {
  for(x = 1; x <= 3; x++)
    sum = sum + x;
  sum = sum - 1;
  for(y = 4; y > 2; y = y - 2)
    if((y%4)==0)
      sum = sum + y;
  for(x = 0; x < 3; x++)
    if(x != 1)
      sum = sum * 2;
  printf("SUM = %d\n",sum);
  return 0;
}
