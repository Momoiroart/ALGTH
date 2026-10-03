#include <stdio.h>
char ch = 'A';
int main(void) {
    for(int x = 4; x<25; x++){
       if((x%3)==0)
           printf("%c ",'B'+x);
    }
    printf("\n");
    for(int x = 3; x<25; x++){
        if((x%5)==0)
           printf("%c ",'B'+x);
    }
  return 0;
}
