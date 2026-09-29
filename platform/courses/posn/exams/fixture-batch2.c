#include <stdio.h>
int main(void)
{
    int x, sum = 0, n = 20;
    for(x=1;x<=12;x++)
    {
        if((x%3)==0)
        {
            x++;
            sum += x;
        }
        if((x%5)==0)
            n -= x - 1;
    }
    printf("%d %d\n",sum,n);
    return 0;
}
