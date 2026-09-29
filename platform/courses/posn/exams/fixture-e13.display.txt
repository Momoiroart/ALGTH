#include <stdio.h>
int main(void)
{
    int y, x, s = 0;
    for(y=1;y<=3;y++)
    {
        for(x=1;x<=2;x++)
            s = s+x;
        if(y==2)
            while(s>4)
                s = s-4;
        printf("%d ",s);
    }
    printf("\n");
    return 0;
}
