/**
 * Made-up products, delivery areas and orders for the demo shop. The names are
 * invented, not real brands. Photos: product-photos/CREDITS.md.
 */
type DemoVariant = {
  label: string;
  price: string; // cedis
  compareAt?: string;
  stock: number;
};

export type DemoProduct = {
  slug: string;
  name: string;
  category:
    "perfumes" | "body-splash" | "shower-gels" | "ladies-bags" | "sneakers";
  gender: "Men" | "Women" | "Unisex";
  description: string;
  isNew?: boolean;
  onSale?: boolean;
  variants: DemoVariant[];
};

/** One variant per EU size, starting at `from`. */
const sizes = (
  from: number,
  stock: number[],
  price: string,
  compareAt?: string,
): DemoVariant[] =>
  stock.map((count, i) => ({
    label: `EU ${from + i}`,
    price,
    compareAt,
    stock: count,
  }));

export const products: DemoProduct[] = [
  // Perfumes
  {
    slug: "golden-harmattan-eau-de-parfum",
    name: "Golden Harmattan Eau de Parfum",
    category: "perfumes",
    gender: "Unisex",
    description:
      "Warm amber, dry woods and a touch of honey. A calm scent that stays on your clothes all day.",
    isNew: true,
    variants: [
      { label: "50ml", price: "190", stock: 9 },
      { label: "100ml", price: "320", stock: 6 },
    ],
  },
  {
    slug: "midnight-in-osu-eau-de-parfum",
    name: "Midnight in Osu Eau de Parfum",
    category: "perfumes",
    gender: "Men",
    description:
      "Dark spice, leather and smooth vanilla. Made for evenings out.",
    variants: [
      { label: "50ml", price: "210", stock: 7 },
      { label: "100ml", price: "350", stock: 2 },
    ],
  },
  {
    slug: "scarlet-hibiscus-eau-de-parfum",
    name: "Scarlet Hibiscus Eau de Parfum",
    category: "perfumes",
    gender: "Women",
    description:
      "Bright hibiscus and red berries over soft musk. Sweet, but not too heavy.",
    onSale: true,
    variants: [
      { label: "50ml", price: "160", compareAt: "200", stock: 8 },
      { label: "100ml", price: "270", compareAt: "330", stock: 5 },
    ],
  },
  {
    slug: "peach-horizon-eau-de-parfum",
    name: "Peach Horizon Eau de Parfum",
    category: "perfumes",
    gender: "Women",
    description:
      "Juicy peach and jasmine with a creamy finish. Lovely as a gift.",
    variants: [{ label: "75ml", price: "230", stock: 10 }],
  },
  {
    slug: "clear-morning-cologne",
    name: "Clear Morning Cologne",
    category: "perfumes",
    gender: "Men",
    description:
      "Clean lemon, mint and light woods. Fresh for work, church or school.",
    variants: [
      { label: "50ml", price: "130", stock: 12 },
      { label: "100ml", price: "220", stock: 7 },
    ],
  },

  // Body splash
  {
    slug: "citrus-wave-body-splash",
    name: "Citrus Wave Body Splash",
    category: "body-splash",
    gender: "Unisex",
    description: "Sweet orange and lime. Cools you down on a hot afternoon.",
    isNew: true,
    variants: [{ label: "250ml", price: "75", stock: 16 }],
  },
  {
    slug: "cotton-breeze-body-splash",
    name: "Cotton Breeze Body Splash",
    category: "body-splash",
    gender: "Unisex",
    description:
      "Smells like freshly washed clothes. The small bottle fits in any handbag.",
    variants: [
      { label: "100ml", price: "40", stock: 20 },
      { label: "250ml", price: "70", stock: 11 },
    ],
  },
  {
    slug: "evening-bloom-body-splash",
    name: "Evening Bloom Body Splash",
    category: "body-splash",
    gender: "Women",
    description:
      "Soft flowers with a little vanilla. Light enough for every day.",
    variants: [{ label: "200ml", price: "80", stock: 3 }],
  },
  {
    slug: "vanilla-sands-body-splash",
    name: "Vanilla Sands Body Splash",
    category: "body-splash",
    gender: "Women",
    description: "Warm vanilla and coconut. Pairs well with any sweet perfume.",
    onSale: true,
    variants: [{ label: "250ml", price: "65", compareAt: "85", stock: 14 }],
  },
  {
    slug: "honey-amber-body-splash",
    name: "Honey Amber Body Splash",
    category: "body-splash",
    gender: "Unisex",
    description: "Golden honey and amber in a big bottle the family can share.",
    variants: [{ label: "500ml", price: "110", stock: 8 }],
  },

  // Shower gels
  {
    slug: "coconut-milk-shower-gel",
    name: "Coconut Milk Shower Gel",
    category: "shower-gels",
    gender: "Unisex",
    description: "Creamy coconut gel that leaves dry skin feeling soft.",
    variants: [
      { label: "500ml", price: "50", stock: 18 },
      { label: "1L", price: "85", stock: 9 },
    ],
  },
  {
    slug: "rose-petal-shower-gel",
    name: "Rose Petal Shower Gel",
    category: "shower-gels",
    gender: "Women",
    description: "Gentle rose scent and a rich lather.",
    isNew: true,
    variants: [{ label: "500ml", price: "55", stock: 13 }],
  },
  {
    slug: "fruit-burst-shower-gel",
    name: "Fruit Burst Shower Gel",
    category: "shower-gels",
    gender: "Unisex",
    description: "Pick your fruit: grape, red berry or pineapple. 500ml each.",
    variants: [
      { label: "Grape", price: "45", stock: 10 },
      { label: "Red Berry", price: "45", stock: 12 },
      { label: "Pineapple", price: "45", stock: 0 },
    ],
  },
  {
    slug: "mango-papaya-shower-gel",
    name: "Mango & Papaya Shower Gel",
    category: "shower-gels",
    gender: "Unisex",
    description: "Two sunny scents for the whole family. 500ml each.",
    onSale: true,
    variants: [
      { label: "Mango", price: "40", compareAt: "50", stock: 15 },
      { label: "Papaya", price: "40", compareAt: "50", stock: 6 },
    ],
  },
  {
    slug: "cool-mint-shower-gel",
    name: "Cool Mint Shower Gel",
    category: "shower-gels",
    gender: "Men",
    description: "Cooling mint and eucalyptus to wake you up in the morning.",
    variants: [{ label: "400ml", price: "48", stock: 11 }],
  },

  // Ladies' bags
  {
    slug: "chestnut-leather-tote",
    name: "Chestnut Leather Tote",
    category: "ladies-bags",
    gender: "Women",
    description:
      "Roomy tote with strong handles. Fits a laptop, a water bottle and more.",
    isNew: true,
    variants: [{ label: "Chestnut", price: "380", stock: 5 }],
  },
  {
    slug: "sunshine-top-handle-bag",
    name: "Sunshine Top-Handle Bag",
    category: "ladies-bags",
    gender: "Women",
    description:
      "A bright bag with a croc pattern and a neat metal clasp. Stands up on its own.",
    variants: [{ label: "Yellow", price: "320", stock: 4 }],
  },
  {
    slug: "city-zip-crossbody-bag",
    name: "City Zip Crossbody Bag",
    category: "ladies-bags",
    gender: "Women",
    description:
      "Small crossbody with a long strap that adjusts. Holds your phone, keys and cards.",
    variants: [{ label: "Black", price: "190", stock: 9 }],
  },
  {
    slug: "dusk-buckle-satchel",
    name: "Dusk Buckle Satchel",
    category: "ladies-bags",
    gender: "Women",
    description:
      "Soft grey-purple satchel with two gold buckles and a top handle.",
    onSale: true,
    variants: [
      { label: "Dusk Grey", price: "260", compareAt: "320", stock: 3 },
    ],
  },
  {
    slug: "weekend-barrel-bag",
    name: "Weekend Barrel Bag",
    category: "ladies-bags",
    gender: "Women",
    description: "Rounded black handbag with buckle straps and a wide zip.",
    variants: [{ label: "Black", price: "290", stock: 6 }],
  },
  {
    slug: "rose-croc-clutch",
    name: "Rose Croc Clutch",
    category: "ladies-bags",
    gender: "Women",
    description:
      "Shiny rose clutch with a croc pattern. For weddings, parties and church.",
    variants: [{ label: "Rose", price: "140", stock: 1 }],
  },

  // Sneakers
  {
    slug: "sunset-court-sneakers",
    name: "Sunset Court Sneakers",
    category: "sneakers",
    gender: "Unisex",
    description:
      "Grey canvas low-tops with a red and white heel. A cushioned sole for long days.",
    isNew: true,
    variants: sizes(38, [3, 4, 5, 6, 5, 4, 2, 0], "420"),
  },
  {
    slug: "gum-sole-classic-sneakers",
    name: "Gum Sole Classic Sneakers",
    category: "sneakers",
    gender: "Unisex",
    description:
      "Off-white suede look on a brown gum sole. Goes with anything.",
    variants: sizes(39, [4, 5, 6, 5, 4, 4], "380"),
  },
  {
    slug: "snow-white-lace-up-sneakers",
    name: "Snow White Lace-Up Sneakers",
    category: "sneakers",
    gender: "Unisex",
    description: "Plain white sneakers that wipe clean with a damp cloth.",
    onSale: true,
    variants: sizes(37, [4, 5, 5, 4, 6, 4, 4], "290", "350"),
  },
  {
    slug: "woven-tan-sneakers",
    name: "Woven Tan Sneakers",
    category: "sneakers",
    gender: "Men",
    description:
      "Hand-woven sides on a light, bouncy sole. Smart enough for work.",
    variants: sizes(40, [4, 5, 5, 4, 1], "450"),
  },
  {
    slug: "blush-heel-sneakers",
    name: "Blush Heel Sneakers",
    category: "sneakers",
    gender: "Women",
    description:
      "Cream sneakers with a soft pink heel and extra height in the sole.",
    variants: sizes(36, [4, 5, 6, 5, 4], "340"),
  },
];

/** Fees are estimates (cedis). Check them against what riders charge. */
export const zones = [
  { id: "demo-zone-kasoa-central", name: "Kasoa Central", fee: "15" },
  {
    id: "demo-zone-kasoa-estates",
    name: "Kasoa estates (Millennium City, Iron City, Opeikuma)",
    fee: "20",
  },
  {
    id: "demo-zone-awutu",
    name: "Buduburam, Awutu Bereku",
    fee: "25",
  },
  {
    id: "demo-zone-weija",
    name: "Weija, Mallam, McCarthy Hill",
    fee: "35",
  },
  {
    id: "demo-zone-accra-west",
    name: "Accra West (Dansoman, Odorkor, Kaneshie)",
    fee: "45",
  },
  {
    id: "demo-zone-accra-central",
    name: "Accra Central (Circle, Osu, Labone)",
    fee: "55",
  },
  {
    id: "demo-zone-accra-north",
    name: "East Legon, Madina, Adenta",
    fee: "65",
  },
  { id: "demo-zone-tema", name: "Spintex, Teshie, Tema", fee: "75" },
] as const;

type DemoOrder = {
  /** Also the order's id. Fixed, so loading again replaces the order. */
  checkoutId: string;
  /** Hours before now. Never earlier than today unless `daysAgo` is set. */
  hoursAgo: number;
  daysAgo?: number;
  name: string;
  /** 020 000 000x: made up, so a demo tap can't text a real customer. */
  phone: string;
  items: { slug: string; label: string; quantity: number }[];
  zoneId?: (typeof zones)[number]["id"];
  address?: string;
  notes?: string;
  paymentMethod: "PAYSTACK" | "CASH_ON_DELIVERY";
  endsAs: "PENDING" | "CONFIRMED" | "READY_FOR_PICKUP" | "COMPLETED";
};

export const orders: DemoOrder[] = [
  {
    checkoutId: "d0000000000000000000000000000001",
    daysAgo: 1,
    hoursAgo: 0,
    name: "Ama Demo",
    phone: "020 000 0001",
    items: [
      { slug: "snow-white-lace-up-sneakers", label: "EU 39", quantity: 1 },
      { slug: "vanilla-sands-body-splash", label: "250ml", quantity: 2 },
    ],
    zoneId: "demo-zone-weija",
    address: "Near the Weija junction filling station",
    paymentMethod: "CASH_ON_DELIVERY",
    endsAs: "COMPLETED",
  },
  {
    checkoutId: "d0000000000000000000000000000002",
    hoursAgo: 3,
    name: "Kojo Demo",
    phone: "020 000 0002",
    items: [
      { slug: "midnight-in-osu-eau-de-parfum", label: "50ml", quantity: 1 },
    ],
    paymentMethod: "CASH_ON_DELIVERY",
    endsAs: "READY_FOR_PICKUP",
  },
  {
    checkoutId: "d0000000000000000000000000000003",
    hoursAgo: 2,
    name: "Efua Demo",
    phone: "020 000 0003",
    items: [
      { slug: "chestnut-leather-tote", label: "Chestnut", quantity: 1 },
      { slug: "rose-petal-shower-gel", label: "500ml", quantity: 2 },
    ],
    zoneId: "demo-zone-accra-central",
    address: "Oxford Street, Osu, opposite the pharmacy",
    paymentMethod: "PAYSTACK",
    endsAs: "CONFIRMED",
  },
  {
    checkoutId: "d0000000000000000000000000000004",
    hoursAgo: 1,
    name: "Yaw Demo",
    phone: "020 000 0004",
    items: [
      { slug: "gum-sole-classic-sneakers", label: "EU 42", quantity: 1 },
      { slug: "citrus-wave-body-splash", label: "250ml", quantity: 1 },
    ],
    zoneId: "demo-zone-kasoa-central",
    address: "Behind Kasoa New Market",
    notes: "Please call before you come.",
    paymentMethod: "CASH_ON_DELIVERY",
    endsAs: "PENDING",
  },
];
