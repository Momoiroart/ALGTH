#include <stdio.h>
int main(void)
{
    int y, x, s = 0;
    for(y=1;y<=3;y++)
    {
        for(x=1;x<=y;x++)
            if(x%2==1)
                s = s+x;
        printf("%d ",s);
    }
    printf("\n");
    return 0;
}
