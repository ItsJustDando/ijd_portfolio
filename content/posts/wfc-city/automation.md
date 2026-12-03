![Video of cars driving](attachments/carsDrivingToParking.gif)

`Sectors` have been added. Think of them this way, if a tile of the same type - city or nature - is connected to each other, then it is part of the same `Sector`.

When a car is created, the a path the follows (almost) the most ideal path to its destination is created. The destination being the `Parking` tile.

I have added car detection. Cars now brake when another car is in front of it and continue when they have freedom to do so.

I'm going to add traffic lights, because currently the car detection is not as accurate as it could be.