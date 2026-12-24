# Search, slides 13 to 18: A* search (an outline in our own words)

## 13
A* joins two searches: uniform-cost and greedy.

## 14
Uniform-cost looks back: it sorts by g(n), the cost so far. Greedy looks ahead: it sorts by h(n), the guessed distance to the goal.

## 15
A* sorts by both together: f(n) = g(n) + h(n).

## 16
[graph] S>A 2, S>C 2, A>B 1, C>B 2, C>D 2, B>G 3, D>G 3. h: S 6, A 4, B 1, C 3, D 1, G 0.

## 17
When does A* stop? Not when a goal is enqueued, only when it is dequeued.

## 18
Is A* optimal? [graph] S>A 1, A>G 3, S>G 5. h: S 7, A 6, G 0. Here it goes wrong: the guess for the good path is higher than the real cost of the bad one. So estimates have to be less than actual costs.
