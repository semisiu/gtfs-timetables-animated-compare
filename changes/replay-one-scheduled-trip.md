# replay-one-scheduled-trip

## Summary

Describe replaying one scheduled trip with three stops. The route curves between stops, and the vehicle waits at the middle stop until its scheduled departure.

## Scenarios

### Hide markers outside the trip

Given the selected trip runs from **Oak Street** via **Central Square** to **River Park**
And markers for other trips are present
When the trip is displayed
Then markers outside the selected trip are hidden
And markers for its three stops are visible

### Move along the curve

Given the vehicle is traveling from Oak Street toward Central Square along a curved route
When replay time advances
Then the vehicle marker moves along the curve toward Central Square

### Wait until departure

Given the vehicle has arrived at Central Square before its scheduled departure
When replay time advances but the departure time has not arrived
Then the vehicle remains at Central Square
When the scheduled departure time arrives
Then the vehicle continues toward River Park

### Pause and seek back to the same position

Given the vehicle is moving along the route
When replay is paused
Then the vehicle stays at its current position
When the user seeks to an earlier time that corresponds to that same route position
Then the vehicle returns to the same position on the curve
