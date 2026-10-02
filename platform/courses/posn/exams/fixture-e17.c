#include <stdio.h>
int main(void)
{
    int k, y, sum = 0;
    for(k = 1; k < 10; k++)
    {
        y = 2*k + 1;
        sum = sum + y;
        printf("%d ", y);
    }
    printf("\nsum = %d\n", sum);
    return 0;
}
