So, now buildings spawn a car once the program begins.  

I have also added a new tile: `Parking`. This tile is made to hold cars, a destination tile.

![Video of cars driving](attachments/carsDrivingAround.gif)

For now, they randomly choose a direction to go. 

I plan to add a path finding algorithm next update. For that, I will need to make each group of streets a `sector`, so that only the cars within the `sector` can go to their destination.