#include <stdio.h>
int main(void)
{
    int x;
    for(x = 1; x <= 6; x++)
        if(x%2 == 0)
            printf("%c ", 'A'+x);
    printf("\n");
    for(x = 1; x <= 6; x++)
        if(x%3 == 0)
            printf("%c%c ", 'A'+x, 'A'+x);
    printf("\n");
    return 0;
}
