#include <stdio.h>
int x,y,sum = 0;
int m = 5;
int main(void) {
    for (x = 0; x < 6; x++)
        for(y = 2; y <= 12; y++)
        {
            if (((x+y)%4)==0)
                m = x;
            sum = sum + m;
        }
    printf("sum = %d \n",sum);
    return 0;
}
