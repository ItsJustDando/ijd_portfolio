I recently discovered what Wave Function Collapse (WFC) is and I wanted to make something with it. So I decided to make a randomly generated city's streets.

When a tile is collapsed, it is turned either into a city or nature tile. City tiles turn into a `Street` or a `Building` (only if one exit exists). A nature tile is just `Grass`, but if the tile is surrounded by other nature tiles, it turns into a `Forest`, otherwise into a `Park` if it has one exit like a building.

I added a `naturePercentage` that judges the amount of nature you see in the generation. 

Here you can see about 75% nature:

![Picture with 75% Nature](attachments/cityNature75.png) 

And 50% nature:

![Picture with 50% Nature](attachments/cityNature50.png)

And finally 25% nature:

![Picture with 25% Nature](attachments/cityNature25.png)

I'm looking forward to doing more to make this feel like a city.