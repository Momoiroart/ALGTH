#include <stdio.h>
int main(void) {
    int r,c;
    for(r=1; r<=2; r++){
        for(c=1; c<=3; c++)
            printf("%d ", r*c);
        printf("\n");
    }
    for(r=1; r<=3; r++){
        for(c=0; c<2; c++)
            printf("%d ", r-c*2);
        printf("\n");
    }
    return 0;
}
