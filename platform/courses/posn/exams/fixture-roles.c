#include <stdio.h>
int main(void)
{
    int x, y, n = 0;
    char ch = 'A';
    for(x=1;x<=3;x++)
    {
        if(x%2==0)
            n = n + x;
        else if(x==3)
            ch = ch + 2;
        else
            ch++;
        for(y=0;y<x;y++)
            n = n + 1;
        while(n>3)
            n = n - 3;
    }
    printf("%d %c\n",n,ch);
    return 0;
}
