During my first semester of 11th grade, I wanted to try to make something that could read text and do something in return.

Turns out, that's what a parser does. So I ended up making a parser for a programming language I would call `Parse`.

It could print back text to the screen. You could define functions, have variables, expressions, types, control flow, etc. And mostly was based around Java's syntax.

All in all, made a coding language was fun. Figuring out each part and creating the system that allowed for text to action was a beneficial experience. It taught me to seperate things into chunks.

The project was made in Java. And I made a text editor from scratch, using JavaFX. Columns, rows, and single text character boxes helped shape it, literally, because it was fullscreen.

I added in `system functions`, able to do things on the editor level such as print, or convert types into other types.

```
@sys echo "Hello World";

int a = 3;
int b = (6 + a);
@sys echo (@sys toString b);
```

That first line prints to the screen. Following that, 2 variables are initialized as `int`, integers, then `b` is printed. As seen for `b` and the `toString` call, to retrieve a value from an expression or function, you must surround it in parentheses.