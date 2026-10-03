#include <stdio.h>
char ch1 = 'A';
char ch2 = 'Z';
char ch3,ch4;
int y;
int main(void) {
    for(int x = 1; x <= 25; x++)
    {
       for(y = 30; y > 0; y--)
        {
            if(x>y)
                ch3 = ch1+(y%25);
            else
                ch4 = ch2-(y%25);
            if((x+y)%50 == 0)
                printf("%c  %c\n",ch3,ch4);
        }

    }
    printf("Char = %c   %c\n",ch3,ch4);
  return 0;
}
