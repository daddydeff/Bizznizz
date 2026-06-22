// Board tiles in order (positions 0–31, wraps back to 0)
// type: 'corner' | 'street' | 'chance' | 'tax'
const TILES = [
  // Lane 1
  { pos: 0, type: "corner", name: "Start", effect: "start" },
  { pos: 1, type: "street", name: "Red 1",    rent: 20, cost: 100, group: 1 },
  { pos: 2, type: "street", name: "Red 2",    rent: 25, cost: 125, group: 1 },
  { pos: 3, type: "street", name: "Red 3",    rent: 40, cost: 200, group: 1 },
  { pos: 4, type: "street", name: "Gray 1",   rent:  20, cost:  100, group: 0 },
  { pos: 5, type: "street", name: "Orange 1", rent:  30, cost:  150, group: 2 },
  { pos: 6, type: "street", name: "Orange 2", rent:  35, cost:  175, group: 2 },
  { pos: 7, type: "street", name: "Orange 3", rent:  50, cost:  250, group: 2 },
  // Lane 2
  { pos: 8, type: "corner", name: "Lost Island", effect: "prison" },
  { pos: 9,  type: "street", name: "Yellow 1", rent:  45, cost:  225, group: 3 },
  { pos: 10, type: "street", name: "Yellow 2", rent:  50, cost:  250, group: 3 },
  { pos: 11, type: "street", name: "Yellow 3", rent:  65, cost:  325, group: 3 },
  { pos: 12, type: "chance", name: "Chance" },
  { pos: 13, type: "street", name: "Green 1",  rent:  60, cost:  300, group: 4 },
  { pos: 14, type: "street", name: "Gray 2",   rent:  55, cost:  275, group: 0 },
  { pos: 15, type: "street", name: "Green 2",  rent:  80, cost:  400, group: 4 },
  // Lane 3
  {
    pos: 16,
    type: "corner",
    name: "World Championship",
    effect: "championship",
  },
  { pos: 17, type: "street", name: "Teal 1",   rent:  90, cost:  450, group: 5 },
  { pos: 18, type: "street", name: "Gray 3",   rent:  70, cost:  350, group: 0 },
  { pos: 19, type: "street", name: "Teal 2",   rent: 110, cost:  550, group: 5 },
  { pos: 20, type: "chance", name: "Chance" },
  { pos: 21, type: "street", name: "Blue 1",   rent: 120, cost:  600, group: 6 },
  { pos: 22, type: "street", name: "Blue 2",   rent: 135, cost:  675, group: 6 },
  { pos: 23, type: "street", name: "Blue 3",   rent: 150, cost:  750, group: 6 },
  // Lane 4
  { pos: 24, type: "corner", name: "World Tour", effect: "worldtour" },
  { pos: 25, type: "street", name: "Gray 4",   rent: 100, cost:  500, group: 0 },
  { pos: 26, type: "street", name: "Purple 1", rent: 165, cost:  825, group: 7 },
  { pos: 27, type: "street", name: "Purple 2", rent: 190, cost:  950, group: 7 },
  { pos: 28, type: "chance", name: "Chance" },
  { pos: 29, type: "street", name: "Pink 1",   rent: 210, cost: 1050, group: 8 },
  { pos: 30, type: "tax",    name: "Tax" },
  { pos: 31, type: "street", name: "Pink 2",   rent: 240, cost: 1200, group: 8 },
];

const BOARD_SIZE = TILES.length; // 32

// Upgrade rent multipliers (index = upgrade level 1–4)
const UPGRADE_MULTIPLIERS = [1.0, 1.4, 2.0, 3.0, 5.0];

// Upgrade costs as multiplier of purchaseCost
const UPGRADE_COST_FACTORS = [1.5, 2.0, 2.5, 4.0];

// Group colors for the board
const GROUP_COLORS = {
  0: "#888888", // neutral / unownable groups
  1: "#c0392b",
  2: "#e67e22",
  3: "#f1c40f",
  4: "#2ecc71",
  5: "#1abc9c",
  6: "#3498db",
  7: "#9b59b6",
  8: "#e91e63",
};

const CHANCE_CARDS = {
  beneficial: [
    {
      id: "double_rent",
      name: "Double Rent",
      desc: "Doubles rent on one of your properties for 3 turns.",
    },
    {
      id: "protection",
      name: "Protection",
      desc: "Shields one property from being stolen or destroyed.",
    },
    { id: "escape", name: "Escape", desc: "Leave Prison immediately." },
    {
      id: "world_champ",
      name: "World Championship",
      desc: "Choose which street hosts the championship, boosting its rent.",
    },
    { id: "beach", name: "Beach", desc: "Receive a cash bonus of $150." },
    {
      id: "collect_all",
      name: "Collect Rent from All Players",
      desc: "Everyone pays you $50 rent regardless of position.",
    },
    {
      id: "extra_turn",
      name: "Extra Turn",
      desc: "Grants an additional dice roll.",
    },
    {
      id: "move_unowned",
      name: "Move to Any Unowned Property",
      desc: "Teleport to claim a free street.",
    },
    {
      id: "teleport_own",
      name: "Teleport to Your Own Property",
      desc: "Move to one of your own streets.",
    },
    {
      id: "insider_trading",
      name: "Insider Trading",
      desc: "Collect 20% of the next rent any opponent pays.",
    },
    {
      id: "hostile_takeover",
      name: "Hostile Takeover",
      desc: "Steal any property with no buildings on it.",
    },
    {
      id: "golden",
      name: "Golden",
      desc: "If you go bankrupt, pay nothing — opponent is sent to Prison instead.",
    },
    {
      id: "bailout",
      name: "Bailout",
      desc: "The bank covers your next rent payment.",
    },
    {
      id: "tax_return",
      name: "Tax Return",
      desc: "The next time you land on Tax, receive the amount instead.",
    },
    {
      id: "dice_reroll",
      name: "Dice Reroll",
      desc: "Reroll your current dice result.",
    },
  ],
  harmful: [
    {
      id: "destroy_building",
      name: "Destroy Building",
      desc: "Demolishes one upgrade on any property.",
    },
    {
      id: "blackout",
      name: "Blackout",
      desc: "Disables a street's income for 3 turns.",
    },
    {
      id: "lost_island",
      name: "Lost Island",
      desc: "Send yourself or an opponent to Prison for 3 rounds.",
    },
    {
      id: "fraud",
      name: "Fraud",
      desc: "Send an opponent to Prison for 3 rounds.",
    },
    {
      id: "pay_all",
      name: "Pay All Players",
      desc: "You owe $50 rent to every other player.",
    },
    { id: "tax_card", name: "Tax", desc: "Pay 10% of your total assets." },
    {
      id: "move_champ",
      name: "Move to Championship Tile",
      desc: "Sends you to the World Championship square.",
    },
    {
      id: "recession",
      name: "Recession",
      desc: "All players' rents are halved for 2 rounds.",
    },
    {
      id: "audit",
      name: "Audit",
      desc: "The richest player pays 15% of their total assets to the bank.",
    },
    {
      id: "antitrust",
      name: "Antitrust",
      desc: "The player with the most properties must sell one back at base price.",
    },
    {
      id: "smear_campaign",
      name: "Smear Campaign",
      desc: "Choose an opponent; their next property purchase costs double.",
    },
    {
      id: "pyramid_scheme",
      name: "Pyramid Scheme",
      desc: "Collect $100 from each player, but your next Prison visit costs +50%.",
    },
  ],
  neutral: [
    {
      id: "steal_property",
      name: "Steal Property",
      desc: "Take an opponent's unclaimed or low-level street.",
    },
    {
      id: "swap_properties",
      name: "Swap Properties",
      desc: "Exchange one of your streets with an opponent's.",
    },
    {
      id: "underground_party",
      name: "Underground Party",
      desc: "A random street becomes a festival street.",
    },
    {
      id: "leveraged_buyout",
      name: "Leveraged Buyout",
      desc: "Pay double the value of any property to acquire it immediately.",
    },
  ],
};

// Flatten into a single drawable deck
const CHANCE_DECK = [
  ...CHANCE_CARDS.beneficial,
  ...CHANCE_CARDS.harmful,
  ...CHANCE_CARDS.neutral,
];
