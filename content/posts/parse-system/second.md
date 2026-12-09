In the last 6 months since that last post, I have added more to the editor.

![banner](attachments/parseSystemProjectBanner.png)

The editor now has terminal-like commands to create, save, edit, delete, and run Parse files, open the syntax window, and view created files. And a help command...

All of the commands who require arguements must have them seperated by spaces.

*Code-wise*... I have added input to the console, in a special way - through callback

Because the code is executed in a linear fashion, from top to bottom, going *into* functions and continuing down. This means that order matters, and variables defined on the outside are accessible everywhere.

```
def add(int a, int b) : int {
    return (a + b);
}

int A = 0;
int B = 0;

def getA(str input) : void {
    A = (@sys toInt input);
    @sys read 1 'Input a value for b: ';
}

def getB(str input) : void {
    B = (@sys toInt input);
    @sys echo (@sys toString add(A, B));
}

@sys callback 0 'getA';
@sys callback 1 'getB';
@sys read 0 'Input a value for a: ';
```

In this example, the user is prompted to input a value for `a` and `b` to get the sum. Input is gathered by setting the callback using `@sys callback index funName` and attributing the same index used in the callback for the read call `@sys read index message`. 

The callback call is set only at system level, and can be overridden by calling it again. You should use a function that has a string parameter `input` to retrieve the input of the `read` call.

If the syntax is not followed correctly, errors are spewed out. Missing a semicolon, giving the wrong type, or forgetting a character, are all things that can produce errors. Errors are printed to the terminal and stop the program, allowing you to edit it and run it again.

This project helped me learn a lot about the power of understanding user input at a deeper level. The amount of freedom you have when making this system is very fun.