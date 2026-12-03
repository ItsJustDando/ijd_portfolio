I recently discovered what Wave Function Collapse (WFC) is and I wanted to make something with it. So I decided to make a randomly generated city's streets.

When a tile is collapsed, it is turned either into a city or nature tile.City tiles turn into streets or buildings (only if one exit exists). A nature tile is just grass, but if the tile is surrounded by other nature tiles, it turns into a forest, otherwise into a park if it has one exit like a building.

![Picture with 75% Nature](attachments/cityNature75.png) ![Picture with 50% Nature](attachments/cityNature50.png) ![Picture with 25% Nature](attachments/cityNature25.png)

I added a `naturePercentage` that judges the amount of nature you see in the generation. 

Looking forward to doing more to make this feel like a city.