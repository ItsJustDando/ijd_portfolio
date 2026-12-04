After having completed AP Computer Science Principles, I saught to create the simple shape-event engine that I had been using in *CMU Academy*.

This was the case specifically because a friend had made a puzzle game, which had a level system, interactable items, and even collisions, in CMU Academy.

CMU Academy, had us code in !["Python icon"](attachments/pythonIcon.png) Python to use their engine, so I wanted to make a Java version during my year in AP Computer Science A.

I ended up making an engine specific to the puzzle game, but it ended up being a fun experience.

Using JavaFX for the application window and canvas where the game would be drawn to, I coded the engine to make it easy to add levels. Although it is a tedious process, you can easily create the levels by writing manually the placement of each thing. 

This includes the starting position of the player, the exit position of the level, and the position of the interactables and walls.

An example level is this:
``` java
Level testLevel = new Level(
    176, 228, // goal pos
    40, 190, // player spawn point
    new Button(176, 320, LevelObjectColor.RED, 6, // interactable button
        new InteractableWall(296, 294, 454, 306, true) // wall bound to button state
    ),
    new Wall(100, 149, 456, 161), // middle horizontal wall
    new Wall(444, -10, 456, 610), // far right wall
    new Wall(100, 294, 306, 306), // bottom horizontal wall
    new Wall(94, 100, 106, 500), // far left wall
    new Wall(-10, 100, 106, 112) // top horizontal wall
);
```

Which is rendered as: 

!["level demo"](attachments/levelDemo.gif)

Upon interacting with the *hole*, you move on to the next level (which is blank, hehe).

Currently this system works pretty well. I have added a switch and some other things to the game as well.

When the wall reactivates as the button is bumped back up, if the player is in the way, they may get caught and not be able to move. So you need to restart the game...

That is the only bug.

For now this project is finished. It was interesting to build a system that is rendered and playable using JavaFX... Maybe something else could be made using this.