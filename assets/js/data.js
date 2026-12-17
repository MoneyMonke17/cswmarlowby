/* ==========================================================================
   Marlowby — site content data
   One source of truth for city boxes, makers and plans. Pages render from
   this file, and the site search indexes it.
   Note: Marlowby is a fictional company made for the BPA 2026–27 Website
   Design & Development Team topic. Except for Fisher's Popcorn (see the
   Works Cited page), the makers below are invented for the project.
   ========================================================================== */

export const CITIES = [
  {
    id: "ocean-city",
    no: "01",
    city: "Ocean City",
    state: "MD",
    region: "Northeast",
    month: "June",
    theme: "Boardwalk Summer",
    short: "OC",
    colors: ["#3b2414", "#e0913a"],
    blurb:
      "Salt air, sticky fingers and caramel corn that you can smell three blocks down the boardwalk. Our launch box is a whole beach day, packed flat.",
    tags: ["Sweet", "Beach", "Launch box"],
    items: [
      { what: "Caramel Popcorn, 10 oz", who: "Fisher's Popcorn · Ocean City, MD", featured: true },
      { what: "Saltwater taffy, 12 flavors", who: "Boardwalk Pull Co. · Ocean City, MD" },
      { what: "Crab-shack seasoning blend", who: "Assateague Spice House · Berlin, MD" },
      { what: "Sea-glass tumbled coaster", who: "Tideline Studio · Ocean City, MD" },
      { what: "Illustrated boardwalk map & postcard set", who: "Marlowby city team" }
    ]
  },
  {
    id: "new-orleans",
    no: "02",
    city: "New Orleans",
    state: "LA",
    region: "South",
    month: "July",
    theme: "Second Line",
    short: "NOLA",
    colors: ["#1f1a2e", "#9b59d0"],
    blurb:
      "A brass-band parade in a box: chicory coffee for the morning after, pralines for the afternoon and hot sauce for everything else.",
    tags: ["Coffee", "Music", "Spicy"],
    items: [
      { what: "Dark-roast coffee with chicory", who: "Bywater Roasting · New Orleans, LA" },
      { what: "Creamy pecan pralines (4)", who: "Magazine St. Confections · New Orleans, LA" },
      { what: "Aged cayenne hot sauce", who: "Bayou Fire Works · Metairie, LA" },
      { what: "Screen-printed second line bandana", who: "Treme Print Shop · New Orleans, LA" },
      { what: "Playlist card: 12 local brass bands", who: "Marlowby city team" }
    ]
  },
  {
    id: "santa-fe",
    no: "03",
    city: "Santa Fe",
    state: "NM",
    region: "Southwest",
    month: "August",
    theme: "High Desert",
    short: "SF",
    colors: ["#2a1d16", "#2fa39a"],
    blurb:
      "Turquoise skies, adobe walls and roasting chile in the fall air. This box tastes like a road trip along the Turquoise Trail.",
    tags: ["Savory", "Handmade", "Spicy"],
    items: [
      { what: "Roasted green chile salsa", who: "Canyon Road Pantry · Santa Fe, NM" },
      { what: "Blue corn pancake mix", who: "Pueblo Mill Co. · Española, NM" },
      { what: "Piñon wood incense & clay burner", who: "Sangre Studio · Santa Fe, NM" },
      { what: "Hand-glazed espresso cup", who: "Cerrillos Clay · Madrid, NM" },
      { what: "Recipe card: weekend breakfast burritos", who: "Marlowby city team" }
    ]
  },
  {
    id: "portland-me",
    no: "04",
    city: "Portland",
    state: "ME",
    region: "Northeast",
    month: "September",
    theme: "Harbor Light",
    short: "PWM",
    colors: ["#14212b", "#4f7fae"],
    blurb:
      "Fog on the docks, lobster boats at dawn and the last wild blueberries of the summer. A cozy coastal box for sweater weather.",
    tags: ["Sweet", "Coastal", "Cozy"],
    items: [
      { what: "Wild blueberry jam", who: "Casco Bay Preserves · Portland, ME" },
      { what: "Hand-harvested flake sea salt", who: "Old Port Salt Works · Portland, ME" },
      { what: "Whoopie pie baking kit", who: "Munjoy Hill Bakehouse · Portland, ME" },
      { what: "Painted wooden buoy ornament", who: "Fore Street Woodshop · South Portland, ME" },
      { what: "Lighthouse walking-tour map", who: "Marlowby city team" }
    ]
  },
  {
    id: "nashville",
    no: "05",
    city: "Nashville",
    state: "TN",
    region: "South",
    month: "October",
    theme: "Encore",
    short: "NASH",
    colors: ["#2a1410", "#d1453b"],
    blurb:
      "Songwriters, neon and a dining scene with real heat. Turn up the volume (and the cayenne) with the Nashville box.",
    tags: ["Spicy", "Music", "Savory"],
    items: [
      { what: "Hot chicken spice rub", who: "Broadway Burn Co. · Nashville, TN" },
      { what: "Peanut-caramel candy clusters", who: "Germantown Sweets · Nashville, TN" },
      { what: "Pocket songwriter's notebook", who: "Music Row Paper · Nashville, TN" },
      { what: "Stoneground grits", who: "Cumberland Mill · Franklin, TN" },
      { what: "Guide: 10 venues where songwriters play", who: "Marlowby city team" }
    ]
  },
  {
    id: "chicago",
    no: "06",
    city: "Chicago",
    state: "IL",
    region: "Midwest",
    month: "November",
    theme: "Lakefront",
    short: "CHI",
    colors: ["#141a22", "#5aa0d8"],
    blurb:
      "Big shoulders, bigger flavor. Architecture you can hang on the wall and pantry staples for a giardiniera-on-everything kind of week.",
    tags: ["Savory", "Design", "Sweet"],
    items: [
      { what: "Hot giardiniera", who: "Taylor Street Pickle Co. · Chicago, IL" },
      { what: "Single-origin dark chocolate bar", who: "Pilsen Cacao · Chicago, IL" },
      { what: "Architecture riso print (8×10)", who: "Loop Line Press · Chicago, IL" },
      { what: "Lake Michigan beach-stone magnet", who: "North Shore Makers · Evanston, IL" },
      { what: "Neighborhood food crawl map", who: "Marlowby city team" }
    ]
  },
  {
    id: "san-antonio",
    no: "07",
    city: "San Antonio",
    state: "TX",
    region: "Southwest",
    month: "December",
    theme: "Riverwalk Lights",
    short: "SATX",
    colors: ["#2a1a10", "#f0a830"],
    blurb:
      "Strings of lights over the river, pan dulce in the morning and Hill Country honey. A warm, colorful box for the holidays.",
    tags: ["Sweet", "Holiday", "Handmade"],
    items: [
      { what: "Concha (pan dulce) baking mix", who: "La Villita Panadería · San Antonio, TX" },
      { what: "Raw mesquite honey", who: "Hill Country Apiary · Boerne, TX" },
      { what: "Hand-cut papel picado banner", who: "Southtown Paper Arts · San Antonio, TX" },
      { what: "Mexican hot chocolate tablets", who: "Mission Trail Chocolate · San Antonio, TX" },
      { what: "Holiday lights river-walk guide", who: "Marlowby city team" }
    ]
  },
  {
    id: "seattle",
    no: "08",
    city: "Seattle",
    state: "WA",
    region: "West",
    month: "January",
    theme: "Evergreen",
    short: "SEA",
    colors: ["#101c17", "#3f9c6b"],
    blurb:
      "Rainy-day rituals from the Emerald City: a slow pour-over, smoky salmon and something good to read while the windows fog up.",
    tags: ["Coffee", "Coastal", "Cozy"],
    items: [
      { what: "Small-batch pour-over coffee", who: "Ballard Bean Roasters · Seattle, WA" },
      { what: "Alder-smoked salmon", who: "Elliott Bay Smokehouse · Seattle, WA" },
      { what: "Rain-ready enamel pin", who: "Capitol Hill Pins · Seattle, WA" },
      { what: "Hand-poured cedar candle", who: "Fremont Wick Co. · Seattle, WA" },
      { what: "Rainy-day reading list from local bookshops", who: "Marlowby city team" }
    ]
  },
  {
    id: "savannah",
    no: "09",
    city: "Savannah",
    state: "GA",
    region: "South",
    month: "February",
    theme: "Live Oak",
    short: "SAV",
    colors: ["#1b1d12", "#a8b04a"],
    blurb:
      "Spanish moss, garden squares and a slow Southern afternoon. Benne wafers and peach preserves for a front-porch tea.",
    tags: ["Sweet", "Handmade", "Cozy"],
    items: [
      { what: "Toasted benne (sesame) wafers", who: "Forsyth Park Bakery · Savannah, GA" },
      { what: "Georgia peach preserves", who: "Low Country Larder · Savannah, GA" },
      { what: "Sweetgrass-inspired woven coaster", who: "Tybee Weavers · Tybee Island, GA" },
      { what: "Southern sweet tea blend", who: "Squares Tea Co. · Savannah, GA" },
      { what: "Self-guided garden squares map", who: "Marlowby city team" }
    ]
  },
  {
    id: "detroit",
    no: "10",
    city: "Detroit",
    state: "MI",
    region: "Midwest",
    month: "March",
    theme: "Motor & Soul",
    short: "DET",
    colors: ["#1a1412", "#c8572f"],
    blurb:
      "A city that builds things. Screen prints, Coney-style chili spice and a ginger soda syrup that bites back.",
    tags: ["Savory", "Design", "Music"],
    items: [
      { what: "Coney-style chili seasoning", who: "Corktown Spice Co. · Detroit, MI" },
      { what: "Ginger soda syrup", who: "Eastern Market Sodaworks · Detroit, MI" },
      { what: "Two-color screen-printed poster", who: "Motor City Ink · Detroit, MI" },
      { what: "Pączki-style jam filling", who: "Hamtramck Sweets · Hamtramck, MI" },
      { what: "Playlist card: Detroit soul & techno", who: "Marlowby city team" }
    ]
  },
  {
    id: "honolulu",
    no: "11",
    city: "Honolulu",
    state: "HI",
    region: "West",
    month: "April",
    theme: "Aloha Spring",
    short: "HNL",
    colors: ["#10202a", "#22b8c9"],
    blurb:
      "Trade winds, plate lunches and the smell of plumeria. This box is a warm-weather escape for the last chilly weeks of spring.",
    tags: ["Coffee", "Coastal", "Sweet"],
    items: [
      { what: "Medium-roast island coffee", who: "Mānoa Coffee Farm · Honolulu, HI" },
      { what: "Macadamia nut brittle", who: "Kaimukī Candy Co. · Honolulu, HI" },
      { what: "Lilikoʻi (passion fruit) butter", who: "Windward Pantry · Kailua, HI" },
      { what: "Hand-printed tea towel", who: "Chinatown Print Studio · Honolulu, HI" },
      { what: "Guide: plate lunch spots locals love", who: "Marlowby city team" }
    ]
  },
  {
    id: "minneapolis",
    no: "12",
    city: "Minneapolis",
    state: "MN",
    region: "Midwest",
    month: "May",
    theme: "North Loop",
    short: "MPLS",
    colors: ["#121722", "#7d8fd6"],
    blurb:
      "Ten thousand lakes, a hundred coffee shops and one very good wild rice soup. A box for long walks and longer conversations.",
    tags: ["Savory", "Cozy", "Handmade"],
    items: [
      { what: "Wild rice soup mix", who: "Mill City Pantry · Minneapolis, MN" },
      { what: "Lingonberry preserves", who: "Nordeast Kitchen · Minneapolis, MN" },
      { what: "Hand-knit wool mittens", who: "Lake Harriet Knits · Minneapolis, MN" },
      { what: "Cardamom bread spice blend", who: "Swede Hollow Spice · St. Paul, MN" },
      { what: "Chain of Lakes walking map", who: "Marlowby city team" }
    ]
  }
];

export const MAKERS = [
  {
    name: "Fisher's Popcorn",
    photo: "ocean-city",
    city: "Ocean City, MD",
    box: "01",
    craft: "Caramel popcorn",
    real: true,
    story:
      "A boardwalk landmark in Ocean City, known for caramel popcorn made in small batches. Featured in our launch box (product photo used with citation for this student project).",
    quote: "Our popcorn just tastes better."
  },
  {
    name: "Bywater Roasting",
    photo: "coffee",
    city: "New Orleans, LA",
    box: "02",
    craft: "Coffee & chicory",
    story:
      "A two-person roastery in a converted shotgun house. They blend roasted chicory root into a dark roast the way the city has drunk it for generations.",
    quote: "Coffee should taste like the neighborhood it came from."
  },
  {
    name: "Cerrillos Clay",
    photo: "pottery",
    city: "Madrid, NM",
    box: "03",
    craft: "Ceramics",
    story:
      "A potter who digs local clay and glazes every cup in shades of high-desert turquoise. No two cups in the Santa Fe box are the same.",
    quote: "The desert does the designing. I just fire it."
  },
  {
    name: "Casco Bay Preserves",
    photo: "jam",
    city: "Portland, ME",
    box: "04",
    craft: "Jams & preserves",
    story:
      "A family kitchen that buys wild blueberries straight from Down East growers and cooks them in copper pots, 40 jars at a time.",
    quote: "Small berries, big flavor."
  },
  {
    name: "Music Row Paper",
    photo: "letterpress",
    city: "Nashville, TN",
    box: "05",
    craft: "Stationery",
    story:
      "A letterpress shop that started by printing set lists for local bands and now makes notebooks for songwriters all over town.",
    quote: "Every hit song started on paper."
  },
  {
    name: "Pilsen Cacao",
    photo: "chocolate",
    city: "Chicago, IL",
    box: "06",
    craft: "Chocolate",
    story:
      "A bean-to-bar chocolate maker in the Pilsen neighborhood who works directly with cacao farmers and wraps each bar in art by local muralists.",
    quote: "Chocolate is a conversation between two places."
  },
  {
    name: "Southtown Paper Arts",
    photo: "papel",
    city: "San Antonio, TX",
    box: "07",
    craft: "Papel picado",
    story:
      "Three sisters who hand-cut tissue paper banners using patterns passed down from their grandmother, one stack of 50 sheets at a time.",
    quote: "Every banner is a celebration waiting to happen."
  },
  {
    name: "Elliott Bay Smokehouse",
    photo: "salmon",
    city: "Seattle, WA",
    box: "08",
    craft: "Smoked seafood",
    story:
      "A waterfront smokehouse using red alder wood and a slow, cold-smoke recipe developed over three generations of fishing families.",
    quote: "Patience is the main ingredient."
  },
  {
    name: "Tybee Weavers",
    photo: "weaving",
    city: "Tybee Island, GA",
    box: "09",
    craft: "Weaving",
    story:
      "A collective of coastal artists who teach traditional coil-weaving and make coasters and baskets inspired by Lowcountry sweetgrass work.",
    quote: "Our hands remember what the coast taught us."
  },
  {
    name: "Motor City Ink",
    photo: "screenprint",
    city: "Detroit, MI",
    box: "10",
    craft: "Screen printing",
    story:
      "A print shop in an old auto-parts warehouse that prints posters for Detroit venues, festivals and now, every Marlowby subscriber.",
    quote: "Built in Detroit. Pulled by hand."
  },
  {
    name: "Mānoa Coffee Farm",
    photo: "coffeefarm",
    city: "Honolulu, HI",
    box: "11",
    craft: "Coffee",
    story:
      "A small farm in the misty Mānoa Valley that hand-picks ripe coffee cherries and roasts them a few hundred pounds at a time.",
    quote: "Grown in the rain, roasted in the sun."
  },
  {
    name: "Lake Harriet Knits",
    photo: "knitting",
    city: "Minneapolis, MN",
    box: "12",
    craft: "Knitwear",
    story:
      "A knitting circle of retirees and college students who make mittens from Minnesota wool, built to survive a real Midwest winter.",
    quote: "Warm hands, warm hearts, every winter."
  }
];

export const PLANS = [
  {
    id: "day-trip",
    name: "Day Trip",
    monthly: 29,
    yearly: 24,
    stack: 1,
    desc: "A taste of a new city every month. The easiest way to try Marlowby.",
    specs: [
      ["Items per box", "3–4 local favorites"],
      ["City guide", "Fold-out map card"],
      ["Shipping", "Free in the U.S."],
      ["Best for", "Snack lovers and first timers"]
    ]
  },
  {
    id: "weekender",
    name: "Weekender",
    monthly: 49,
    yearly: 42,
    stack: 2,
    featured: true,
    desc: "Our most popular box. Food, goods and a story about everyone who made them.",
    specs: [
      ["Items per box", "6–8 local finds"],
      ["City guide", "Maker zine + map"],
      ["Shipping", "Free in the U.S."],
      ["Best for", "Curious cooks and gifting"]
    ]
  },
  {
    id: "local",
    name: "Local",
    monthly: 79,
    yearly: 68,
    stack: 3,
    desc: "The full city experience: premium goods and a live virtual tour with a maker.",
    specs: [
      ["Items per box", "10+ items incl. a premium piece"],
      ["City guide", "Zine, map & recipe cards"],
      ["Bonus", "Monthly live maker video tour"],
      ["Best for", "Families, classrooms and true explorers"]
    ]
  }
];

/* Pages and anchors for the site-wide search */
export const PAGES = [
  { title: "Home", url: "index.html", desc: "Explore your city, one box at a time." },
  { title: "How Marlowby works", url: "index.html#how", desc: "Pick a plan, get a city each month, meet the makers." },
  { title: "City boxes", url: "boxes.html", desc: "Every featured city and what is inside each box." },
  { title: "The makers", url: "makers.html", desc: "Small businesses and artists behind every box." },
  { title: "Plans & pricing", url: "plans.html", desc: "Day Trip, Weekender and Local subscriptions." },
  { title: "FAQ", url: "plans.html#faq", desc: "Shipping, skipping a month, gifting and allergies." },
  { title: "About & mission", url: "about.html", desc: "Why we support local communities." },
  { title: "Subscribe", url: "subscribe.html", desc: "Choose a plan and get your first box." },
  { title: "Works cited", url: "works-cited.html", desc: "Sources, credits and AI usage." }
];
