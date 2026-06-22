# Bizznizz — Game Design Document

> Monopoly-inspired browser game | Up to 6 players | JS frontend + SQL backend
> Design of game is inspired by 90s websites and basic HTML

---

## UI

- **Balance** — current liquid cash
- **Net Worth** — displayed below balance; includes property values, upgrades, and current balance

---

## Core Mechanics

- Rolling the same value on both dice → roll again
- Rolling doubles three times in a row → sent to Prison
- Negative balance → sent to Prison; collect $100 each turn until debt is cleared
- **Festival Street** — at game start, three streets are randomly selected and have rent increased by ×1.5

---

## Purchasing & Rent

```
purchaseCost = defaultRentPrice × 5
Purchase of an owned street = currentRent × 2
```

### Rent Multipliers (Upgrades)

| Upgrade   | Rent Multiplier |
| --------- | --------------- |
| Upgrade 1 | ×2              |
| Upgrade 2 | ×4              |
| Upgrade 3 | ×6              |
| Upgrade 4 | ×10             |

### Upgrade Costs

| Upgrade   | Cost               |
| --------- | ------------------ |
| Upgrade 1 | purchaseCost × 1.5 |
| Upgrade 2 | purchaseCost × 2.0 |
| Upgrade 3 | purchaseCost × 2.5 |
| Upgrade 4 | purchaseCost × 4.0 |

### Group Rules

- **Group 0** — cannot be purchased if another player already owns it
- **Upgrade 4** — other players cannot purchase the street

---

## Board Layout

### Corner Tiles

| Corner                   | Effect                                                                                                          |
| ------------------------ | --------------------------------------------------------------------------------------------------------------- |
| **Start**                | Players begin here. Collect $300 when passed. Landing on it grants one free street upgrade.                     |
| **Prison (Lost Island)** | Roll doubles to escape, or pay $200.                                                                            |
| **World Championship**   | Select a street; rent becomes ×2. Same street selected again → ×2.5, then ×3.0, incrementing by ×0.5 each time. |
| **World Tour**           | On your next turn, choose any tile to land on.                                                                  |

### Special Tiles

| Tile       | Effect                                                                     |
| ---------- | -------------------------------------------------------------------------- |
| **Chance** | Draw a chance card. Card effect is either immediate or held for later use. |
| **Tax**    | Pay 20% of net worth.                                                      |

---

## Tile Map

### Lane 1

| #   | Name                  | Default Rent | Purchase Cost | Group |
| --- | --------------------- | ------------ | ------------- | ----- |
| —   | **Start** _(Corner)_  | —            | —             | —     |
| 1   | Street 1              | 20           | 100           | 1     |
| 2   | Street 2              | 25           | 125           | 1     |
| 3   | Street 3              | 40           | 200           | 1     |
| 4   | Street 4              | 20           | 100           | 0     |
| 5   | Street 5              | 20           | 100           | 2     |
| 6   | Street 6              | 20           | 100           | 2     |
| 7   | Street 7              | 20           | 100           | 2     |
| —   | **Prison** _(Corner)_ | —            | —             | —     |

### Lane 2

| #   | Name                              | Default Rent | Purchase Cost | Group |
| --- | --------------------------------- | ------------ | ------------- | ----- |
| 8   | Street 8                          | 20           | 100           | 3     |
| 9   | Street 9                          | 20           | 100           | 3     |
| 10  | Street 10                         | 20           | 100           | 3     |
| —   | Chance Card Tile                  | —            | —             | —     |
| 11  | Street 11                         | 20           | 100           | 4     |
| 12  | Street 12                         | 20           | 100           | 0     |
| 13  | Street 13                         | 20           | 100           | 4     |
| —   | **World Championship** _(Corner)_ | —            | —             | —     |

### Lane 3

| #   | Name                      | Default Rent | Purchase Cost | Group |
| --- | ------------------------- | ------------ | ------------- | ----- |
| 14  | Street 14                 | 20           | 100           | 5     |
| 15  | Street 15                 | 20           | 100           | 0     |
| 16  | Street 16                 | 20           | 100           | 5     |
| —   | Chance Card Tile          | —            | —             | —     |
| 17  | Street 17                 | 20           | 100           | 6     |
| 18  | Street 18                 | 20           | 100           | 6     |
| 19  | Street 19                 | 20           | 100           | 6     |
| —   | **World Tour** _(Corner)_ | —            | —             | —     |

### Lane 4

| #   | Name             | Default Rent | Purchase Cost | Group |
| --- | ---------------- | ------------ | ------------- | ----- |
| 20  | Street 20        | 20           | 100           | 0     |
| 21  | Street 21        | 20           | 100           | 7     |
| 22  | Street 22        | 20           | 100           | 7     |
| 23  | Street 23        | 20           | 100           | 7     |
| —   | Chance Card Tile | —            | —             | —     |
| 24  | Street 24        | 20           | 100           | 8     |
| —   | Tax Tile         | —            | —             | —     |
| 25  | Street 25        | 20           | 100           | 8     |

---

## Chance Cards

### Beneficial

| Card                              | Effect                                                                             |
| --------------------------------- | ---------------------------------------------------------------------------------- |
| **Double Rent**                   | Doubles rent on one of your properties for 3 turns                                 |
| **Protection**                    | Shields one property from being stolen or destroyed                                |
| **Escape**                        | Leave Prison immediately                                                           |
| **World Championship**            | Choose which street hosts the championship, boosting its rent                      |
| **Beach**                         | Receive a cash bonus                                                               |
| **Collect Rent from All Players** | Everyone pays you rent regardless of their position                                |
| **Extra Turn / Free Roll**        | Grants an additional dice roll                                                     |
| **Move to Any Unowned Property**  | Teleport to claim a free street                                                    |
| **Teleport to Your Own Property** | Move to one of your own streets                                                    |
| **Insider Trading**               | Collect 20% of the next rent any opponent pays, regardless of whose property it is |
| **Hostile Takeover**              | Steal any property with no buildings on it                                         |
| **Golden**                        | If you go bankrupt, pay nothing — the opponent is sent to Prison instead           |
| **Bailout**                       | The bank covers your next rent payment, whatever the amount                        |
| **Tax Return**                    | The next time you land on Tax, receive the amount you would have paid              |
| **Dice Reroll**                   | Unhappy with your roll? Reroll your current dice result                            |

### Harmful

| Card                          | Effect                                                                                        |
| ----------------------------- | --------------------------------------------------------------------------------------------- |
| **Destroy Building**          | Demolishes one upgrade on any property                                                        |
| **Blackout / Cut Power**      | Disables a street's income for 3 turns                                                        |
| **Lost Island**               | Send yourself or an opponent to Prison for 3 rounds                                           |
| **Fraud**                     | Send an opponent to Prison for 3 rounds                                                       |
| **Pay All Players**           | You owe rent to every other player                                                            |
| **Tax**                       | Pay a percentage of your total assets                                                         |
| **Move to Championship Tile** | Sends you to the World Championship square                                                    |
| **Recession**                 | All players' rents are halved for 2 rounds                                                    |
| **Audit**                     | The richest player pays 15% of their total assets to the bank                                 |
| **Antitrust**                 | The player with the most properties must sell one back to the bank at base price              |
| **Smear Campaign**            | Choose an opponent; their next property purchase costs double                                 |
| **Pyramid Scheme**            | Collect $100k from each player, but the next time you land on Prison you pay it all back +50% |

### Neutral / Situational

| Card                  | Effect                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------- |
| **Steal Property**    | Take an opponent's unclaimed or low-level street                                          |
| **Swap Properties**   | Exchange one of your streets with an opponent's                                           |
| **Underground Party** | A random street becomes a festival street                                                 |
| **Leveraged Buyout**  | Pay double the value of any property to instantly acquire it, even if owned and developed |

---

## Win Conditions

1. **Last Solvent** — last player with a positive net worth / balance
2. **Property Monopoly** — own all properties in any three groups
3. **Total Domination** — own all properties on the same lane
