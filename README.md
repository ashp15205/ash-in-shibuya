# Ash in Shibuya

**Night Routes** is an interactive street map of Shibuya. Start at Scramble Crossing, choose a destination and compare the routes a pedestrian and a driver take through the same streets.

[Play Ash in Shibuya](https://ash-in-shibuya.vercel.app/) · [Street access data](src/streetData.json) · [Road geometry](src/roads.json)

## Run locally

From the project directory, serve the files with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://127.0.0.1:8000). Choose Ebisu, Shinsen, Harajuku, Omote-sando or Shibuya 109. Select **Walk** or **Drive** and press **Start**. The red marker follows the turquoise route to the gold destination at eight times simulated speed.

The demo runs in a modern browser without dependencies, API keys or a build step. Run the tests with Node.js 20 or later.

```sh
node --test
```

## How it works

- [Street graph](src/streetGraph.js) builds separate walking and driving networks. A* searches shared street vertices and respects directional links.
- [Motion](src/motion.js) uses cumulative distance and binary search to place the marker along a route.
- [Drivetrain](src/drivetrain.js) models six forward gears, shift delays and engine speed.
- [Destinations](src/stops.js) use local metre coordinates measured east and south from Scramble Crossing. Add a stop here and rerun the tests to check both modes.

The simulation uses adapted street geometry and compressed travel times. Use it for gameplay and experiments only.

## Credits

Original code is available under the [MIT License](LICENSE). The project name and branding are outside the code license.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The adapted road geometry, access data and geographic coordinates are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
