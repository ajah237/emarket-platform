'use strict';

const User = require('../models/User');
const Product = require('../models/Product');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Transaction = require('../models/Transaction');
const { computeTotals } = require('../services/pricing');

const DEMO_PASSWORD = 'Password123';

const USERS = [
  { key: 'admin', name: 'Site Admin', email: 'admin@emarket.test', role: 'admin' },
  {
    key: 'seller1',
    name: 'Grace Tech',
    email: 'seller@emarket.test',
    role: 'seller',
    storeName: 'Grace Gadgets & Solar Tech',
    storeDescription: 'Quality electronics, mobile connectivity, solar backup solutions and athletic gear for Cameroon.',
  },
  {
    key: 'seller2',
    name: 'Paul Style',
    email: 'seller2@emarket.test',
    role: 'seller',
    storeName: 'Kamer Heritage & Lifestyle',
    storeDescription: 'Authentic Cameroonian fashion, terroir spices, organic skincare, literature and artisanal craft.',
  },
  {
    key: 'buyer',
    name: 'Brenda Buyer',
    email: 'buyer@emarket.test',
    role: 'buyer',
    phone: '+237 670 000 000',
    address: {
      fullName: 'Brenda Buyer',
      line1: '12 Commercial Avenue',
      city: 'Buea',
      state: 'South West Region',
      postalCode: '00237',
      country: 'Cameroon',
      phone: '+237 670 000 000',
    },
  },
];

// [seller, name, category, brand, price, stock, description, images]
const PRODUCTS = [
  // --- Fashion (Cameroonian & African Apparel) ---
  [
    'seller2',
    'Bamenda Royal Toghu Traditional Regalia',
    'Fashion',
    'Grassfields Heritage',
    45000,
    15,
    'Authentic hand-embroidered Bamenda Toghu royal tunic crafted with rich black velvet and intricate gold, yellow, and red traditional geometric motifs. Perfect for cultural ceremonies, weddings, and traditional Cameroonian celebrations.',
    [
      'https://upload.wikimedia.org/wikipedia/commons/c/c9/Tissus_Camerounais_Toghu_et_Ndop.jpg',
      'https://commons.wikimedia.org/wiki/Special:FilePath/Tissus_Camerounais_Toghu_et_Ndop.jpg?width=800',
    ],
  ],
  [
    'seller2',
    'Kaba Ngondo African Wax Print Maxi Dress',
    'Fashion',
    'Sawa Elegance',
    22000,
    25,
    'Graceful Douala-inspired Kaba Ngondo flowing maxi dress tailored from authentic premium African wax print cotton. Elegant, breathable, and designed with loose-fit comfort for warm Cameroonian weather and Sunday ceremonies.',
    [
      'https://upload.wikimedia.org/wikipedia/commons/4/48/HRKaba.JPG',
      'https://commons.wikimedia.org/wiki/Special:FilePath/HRKaba.JPG?width=800',
    ],
  ],
  [
    'seller2',
    "Handcrafted Men's African Leather Sandals",
    'Fashion',
    'Maroua Leatherworks',
    12500,
    30,
    'Durable hand-tooled genuine cowhide leather sandals handcrafted by master tanners in Maroua, Far North Cameroon. Features reinforced rubber sole and classic African cross-strap design for all-day comfort.',
    [
      'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1603808033192-082d6919d3e1?w=800&auto=format&fit=crop&q=80',
    ],
  ],
  [
    'seller2',
    'Bamiléké Ndop Heritage Scarf & Shawl',
    'Fashion',
    'West Cam Heritage',
    15000,
    20,
    'Hand-dyed indigo Ndop cloth woven from pure cotton with symbolic Bamileke royal iconography and geometric signs. Worn as a ceremonial stole, sash, or chic contemporary fashion accessory.',
    [
      'https://upload.wikimedia.org/wikipedia/commons/c/c9/Tissus_Camerounais_Toghu_et_Ndop.jpg',
      'https://commons.wikimedia.org/wiki/Special:FilePath/Tissus_Camerounais_Toghu_et_Ndop.jpg?width=800',
    ],
  ],

  // --- Groceries (Cameroonian Specialties & Terroir) ---
  [
    'seller2',
    'Penja White Pepper IGP (Grand Cru 500g)',
    'Groceries',
    'Penja Terroir',
    12000,
    60,
    "Cameroon's world-famous volcanic soil Penja white pepper with Protected Geographical Indication (PGI). Prized globally by gourmet chefs for its intense aroma, refined pungency, and distinctive woody musk.",
    [
      'https://upload.wikimedia.org/wikipedia/commons/4/4b/White_pepper_whole.JPG',
      'https://upload.wikimedia.org/wikipedia/commons/6/63/Four_colors_of_peppercorn.jpg',
    ],
  ],
  [
    'seller2',
    'Mount Cameroon Highland Arabica Coffee Beans (1kg)',
    'Groceries',
    'Boyo Coffee',
    8500,
    45,
    'Single-origin 100% Arabica whole coffee beans shade-grown on the volcanic slopes of the Cameroon Western Highlands. Medium-dark roast featuring chocolatey aroma, rich crema, and smooth citrus undertones.',
    [
      'https://upload.wikimedia.org/wikipedia/commons/c/c5/Medium_roasted_Arabica_coffee_beans.jpg',
      'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&auto=format&fit=crop&q=80',
    ],
  ],
  [
    'seller2',
    'Traditional Pure Red Palm Oil (5 Litres)',
    'Groceries',
    'Manyu Gold',
    7500,
    50,
    'Unrefined, 100% natural virgin red palm oil traditionally pressed from fresh oil palm fruit in the South West Region of Cameroon. Rich in natural beta-carotene and essential for preparing authentic Eru, Ndole, and Koki.',
    [
      'https://upload.wikimedia.org/wikipedia/commons/4/4b/Palm_oil.jpg',
      'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=800&auto=format&fit=crop&q=80',
    ],
  ],
  [
    'seller2',
    'Sun-Dried Ndole Bitterleaf & Smoked Crayfish Bundle',
    'Groceries',
    'Littoral Pantry',
    6500,
    40,
    'Washed, squeezed and sun-dried bitterleaf (Vernonia) paired with aromatic wood-smoked wild Cameroon crayfish (Mbeba). Essential authentic bundle for preparing traditional Cameroonian Ndole dish.',
    [
      'https://upload.wikimedia.org/wikipedia/commons/c/c4/Ndole_royal.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/f/fc/PLAT_DE_NDOLE.png',
    ],
  ],

  // --- Electronics (Adapted for Cameroon Mobile & Power) ---
  [
    'seller1',
    'Tecno Camon 30 Pro 5G Dual-SIM (256GB / 12GB RAM)',
    'Electronics',
    'Tecno',
    185000,
    18,
    'High-performance 5G smartphone tailored for African networks. Dual-SIM fully compatible with MTN Cameroon and Orange Cameroon 4G/5G, 50MP Sony IMX890 OIS camera, 70W ultra charge, and 5000mAh battery.',
    [
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=800&auto=format&fit=crop&q=80',
    ],
  ],
  [
    'seller1',
    'Portable Solar Power Station 300W with Inverter',
    'Electronics',
    'SunPower Africa',
    145000,
    12,
    'Portable solar power station with 300W pure sine wave inverter, USB-C fast charging, and DC 12V outputs. Ideal backup power solution during Eneo load-shedding and power cuts for lighting, TV, WiFi router, and laptops.',
    [
      'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1508873696983-2df5293cb32f?w=800&auto=format&fit=crop&q=80',
    ],
  ],
  [
    'seller1',
    'Orange & MTN 4G LTE Pocket WiFi MiFi Router',
    'Electronics',
    'AfriNet Connect',
    24000,
    35,
    'Unlocked universal 4G LTE mobile hotspot supporting all Cameroonian telecom SIM cards (MTN, Orange, Camtel). Connects up to 10 WiFi devices simultaneously with 8-hour continuous battery life.',
    [
      'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1606904825846-647eb07f5be2?w=800&auto=format&fit=crop&q=80',
    ],
  ],
  [
    'seller1',
    'Solar Fast-Charging Power Bank 30,000mAh',
    'Electronics',
    'Oraimo',
    19500,
    50,
    'Rugged high-capacity power bank equipped with built-in solar charging panel, dual bright LED torches, 22.5W fast charging, and multi-port USB-A/C outputs. Charges standard smartphones up to 7 times.',
    [
      'https://images.unsplash.com/photo-1609592426507-062e787fb3bc?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1609081219090-a6d8173087ec?w=800&auto=format&fit=crop&q=80',
    ],
  ],

  // --- Home & Kitchen (Traditional & Modern Living) ---
  [
    'seller2',
    'Heavy Cast Iron African Cooking Pot (Marmite No. 4)',
    'Home & Kitchen',
    'Cameroon Fonderie',
    18000,
    25,
    'Traditional heavy-duty 3-legged cast aluminium African cooking pot (Marmite Africaine No. 4). Ideal for slow cooking Achu soup, Ndole, Pepper Soup, and hearty family dishes on open firewood fire or gas burner.',
    [
      'https://upload.wikimedia.org/wikipedia/commons/e/ec/Art_Bamoun_-_Marmite_MHNT_ETH_AC_1206_Labouret.jpg',
      'https://commons.wikimedia.org/wiki/Special:FilePath/Art_Bamoun_-_Marmite_MHNT_ETH_AC_1206_Labouret.jpg?width=800',
    ],
  ],
  [
    'seller2',
    'Hand-Carved Bamiléké Royal Wooden Stool',
    'Home & Kitchen',
    'Foumban Artisans',
    55000,
    8,
    'Exquisite hand-carved solid iroko wood royal stool featuring the iconic openwork spider lattice pattern symbolizing wisdom and peace. Authentic artisanal heritage piece from Western Cameroon.',
    [
      'https://images.unsplash.com/photo-1503602642458-232111445657?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&auto=format&fit=crop&q=80',
    ],
  ],
  [
    'seller2',
    'Hardwood Mortar and Pestle (Pilon & Mortier)',
    'Home & Kitchen',
    'Village Crafts',
    14000,
    30,
    'Solid dense hardwood mortar and pestle designed for crushing fresh Cameroonian spices, garlic, ginger, egusi, and pounding plantains or cocoyams into smooth authentic fufu and achu.',
    [
      'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1516211697506-8360dbcfe9a4?w=800&auto=format&fit=crop&q=80',
    ],
  ],
  [
    'seller2',
    'Bafut Handwoven Raffia Basket & Wall Plate',
    'Home & Kitchen',
    'Grassfields Woven',
    11000,
    22,
    "Natural dyed raffia fiber decorative basket and wall plate woven by women's artisans in Bafut, North West Cameroon. Perfect fruit basket or African bohemian interior wall decor.",
    [
      'https://images.unsplash.com/photo-1595855759920-86582396756a?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1544816155-12df9643f363?w=800&auto=format&fit=crop&q=80',
    ],
  ],

  // --- Beauty (African Skincare & Hair Care) ---
  [
    'seller2',
    'Pure Organic African Shea Butter (Beurre de Karité 500g)',
    'Beauty',
    'Sahel Nature',
    4500,
    55,
    '100% raw, unrefined yellow shea butter traditionally cold-extracted from karité nuts in Northern Cameroon. Deeply hydrates dry skin, protects against the Harmattan dry season, and softens afro hair.',
    [
      'https://upload.wikimedia.org/wikipedia/commons/1/1a/Naturally_Processed_Shea_Butter_1.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/f/f6/Shea_butter_4.jpg',
    ],
  ],
  [
    'seller2',
    'Authentic African Black Soap with Camwood (Savon Noir)',
    'Beauty',
    'AfriGlow Botanicals',
    3000,
    70,
    'Handmade traditional black soap crafted with cocoa pod ash, palm kernel oil, and natural camwood powder. Cleanses acne-prone skin, gently removes blemishes, and promotes radiant natural complexion.',
    [
      'https://upload.wikimedia.org/wikipedia/commons/2/23/African_Black_Soap.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/a/ae/Savon_noir.jpg',
    ],
  ],
  [
    'seller2',
    'Cameroon Cocoa Butter & Chebe Hair Growth Balm',
    'Beauty',
    'Nkwen Organics',
    6500,
    35,
    'Rich moisturizing hair balm formulated with pure Cameroonian cocoa butter and authentic African Chebe powder. Retains moisture in 4C hair textures, repairs split ends, and stimulates healthy hair growth.',
    [
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&auto=format&fit=crop&q=80',
    ],
  ],

  // --- Books (Cameroon & African Literature) ---
  [
    'seller2',
    'The Old Man and the Medal by Ferdinand Oyono',
    'Books',
    'African Writers Series',
    5000,
    40,
    'The celebrated satirical masterpiece by legendary Cameroonian author Ferdinand Oyono. A humorous and poignant critique of colonial bureaucracy set in rural Cameroon. Landmark African literature.',
    [
      'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800&auto=format&fit=crop&q=80',
    ],
  ],
  [
    'seller2',
    'Mission to Kala by Mongo Beti',
    'Books',
    'Heinemann African Literature',
    5500,
    30,
    'Classic Cameroonian satirical novel by Mongo Beti telling the comic and illuminating coming-of-age journey of Jean-Marie Medza back to an interior Southern Cameroonian village.',
    [
      'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800&auto=format&fit=crop&q=80',
    ],
  ],
  [
    'seller2',
    'Comprehensive History of Cameroon: Pre-Colonial to Present',
    'Books',
    'Yaoundé Academic Press',
    9000,
    25,
    "Detailed historical textbook tracing Cameroon's rich cultural kingdoms, German and Franco-British mandates, 1961 Foumban conference reunification, bilingualism, and contemporary institutions.",
    [
      'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1532012164546-f432f2e3777f?w=800&auto=format&fit=crop&q=80',
    ],
  ],

  // --- Sports (Cameroon Football & Fitness) ---
  [
    'seller1',
    'Cameroon Indomitable Lions Official Fan Football Jersey',
    'Sports',
    'FECAFOOT Lions',
    15000,
    50,
    'The iconic national football team jersey of the Cameroon Indomitable Lions. Made from breathable moisture-wicking dry-fit fabric with embroidered Lion crest, national star, and green-red-yellow colorway.',
    [
      'https://upload.wikimedia.org/wikipedia/commons/d/df/Puma_Cameroon_national_football_team_home_jersey.JPG',
      'https://commons.wikimedia.org/wiki/Special:FilePath/Puma_Cameroon_national_football_team_home_jersey.JPG?width=800',
    ],
  ],
  [
    'seller1',
    'CAF Championship Match Leather Football (Size 5)',
    'Sports',
    'Mitre Africa',
    12000,
    30,
    'Thermal-bonded match-grade synthetic leather soccer ball engineered for grass and hard African clay pitches. High abrasion resistance, excellent air retention, and true aerodynamic flight.',
    [
      'https://images.unsplash.com/photo-1511886929837-354d827aae26?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&auto=format&fit=crop&q=80',
    ],
  ],
  [
    'seller1',
    'Speed Agility Training Cones & Resistance Jump Rope',
    'Sports',
    'TotalFit Sports',
    8500,
    35,
    'Complete football and fitness agility training bundle with 20 high-visibility flexible disc markers, ball-bearing steel speed jump rope, and breathable mesh carrying bag.',
    [
      'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?w=800&auto=format&fit=crop&q=80',
    ],
  ],

  // --- Toys (African Cultural Games & Handcrafted Toys) ---
  [
    'seller2',
    'Traditional Cameroonian Songo (Mancala) Wooden Board Game',
    'Toys',
    'Ekang Heritage Games',
    14000,
    20,
    'Solid hand-carved iroko wood 14-hole Songo strategy board game with 70 polished natural nickernut / cowrie playing seeds. The classic ancestral game of mathematical calculation and tactics played across Cameroon.',
    [
      'https://upload.wikimedia.org/wikipedia/commons/f/f6/Wooden_Mancala_board.jpg',
      'https://commons.wikimedia.org/wiki/Special:FilePath/Wooden_Mancala_board.jpg?width=800',
    ],
  ],
  [
    'seller2',
    'African Wildlife Safari Wooden Animal Figurines (Set of 8)',
    'Toys',
    'Waza Woodcraft',
    9500,
    25,
    'Handcrafted smooth wooden safari animals carved from sustainably harvested wood by Cameroonian artisans. Features African elephant, lion, giraffe, gorilla, and rhinoceros from Waza and Korup National Parks.',
    [
      'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1560859251-d563a49c5e4a?w=800&auto=format&fit=crop&q=80',
    ],
  ],
  [
    'seller2',
    'Handmade African Cloth Rag Doll in Ankara Wax Print',
    'Toys',
    'Mama Africa Dolls',
    7500,
    30,
    'Charming handmade soft fabric doll with braided yarn hair, tailored in vibrant Cameroonian wax print dress and matching headwrap. Soft, safe, washable, and culturally representative for young children.',
    [
      'https://images.unsplash.com/photo-1558877385-81a1c7e67d72?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1563089145-599997674d42?w=800&auto=format&fit=crop&q=80',
    ],
  ],

  // --- Other (Cameroon Cultural Arts & Relics) ---
  [
    'seller2',
    'Handcrafted Cameroon Beaded Bamileke Elephant Mask',
    'Other',
    'Grassfields Arts',
    75000,
    6,
    'Spectacular traditional Bamileke ceremonial beaded elephant mask (Kuosi Society) embroidered with thousands of multicolored glass beads on indigo cloth. Masterpiece of African cultural heritage.',
    [
      'https://upload.wikimedia.org/wikipedia/commons/5/52/Bamileke_Elephant_Mask.jpg',
      'https://commons.wikimedia.org/wiki/Special:FilePath/Bamileke_Elephant_Mask.jpg?width=800',
    ],
  ],
  [
    'seller2',
    'Authentic Bamoun Bronze Cast Figurine (Foumban)',
    'Other',
    'Foumban Royal Foundry',
    38000,
    10,
    "Lost-wax cast bronze equestrian warrior figurine handcrafted in the historic artisan quarters of the Kingdom of Foumban, West Cameroon. Collector's piece featuring authentic aged patina finish.",
    [
      'https://upload.wikimedia.org/wikipedia/commons/e/ec/Art_Bamoun_-_Marmite_MHNT_ETH_AC_1206_Labouret.jpg',
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800&auto=format&fit=crop&q=80',
    ],
  ],
];

/** Wipes all collections and inserts demo users, products, orders, reviews and transactions. */
async function seed({ log = console.log } = {}) {
  await Promise.all([
    User.deleteMany({}),
    Product.deleteMany({}),
    Review.deleteMany({}),
    Order.deleteMany({}),
    Transaction.deleteMany({}),
  ]);

  const users = {};
  for (const u of USERS) {
    const { key, ...data } = u;
    users[key] = await User.create({ ...data, password: DEMO_PASSWORD });
  }

  const products = await Product.insertMany(
    PRODUCTS.map(([seller, name, category, brand, price, stock, description, images]) => ({
      seller: users[seller]._id,
      name,
      category,
      brand,
      price,
      stock,
      description,
      images: images || [],
    })),
  );

  // A few historical orders so the dashboards have data to show.
  const buyer = users.buyer;
  const address = buyer.address.toObject();
  const history = [
    { daysAgo: 14, picks: [[0, 1], [4, 2]], status: 'delivered', method: 'stripe' },
    { daysAgo: 10, picks: [[1, 1], [6, 2]], status: 'delivered', method: 'cod' },
    { daysAgo: 6, picks: [[8, 1], [11, 1]], status: 'delivered', method: 'paypal' },
    { daysAgo: 4, picks: [[12, 1]], status: 'shipped', method: 'razorpay' },
    { daysAgo: 2, picks: [[16, 2]], status: 'processing', method: 'stripe' },
    { daysAgo: 1, picks: [[22, 1], [5, 3]], status: 'pending', method: 'cod' },
  ];
  const flow = ['pending', 'processing', 'shipped', 'delivered'];
  for (const h of history) {
    const at = new Date(Date.now() - h.daysAgo * 24 * 60 * 60 * 1000);
    const items = h.picks.map(([idx, qty]) => ({
      product: products[idx]._id,
      seller: products[idx].seller,
      name: products[idx].name,
      price: products[idx].price,
      image: products[idx].images[0] || undefined,
      quantity: qty,
    }));
    const paid = ['stripe', 'paypal', 'razorpay'].includes(h.method) || h.status === 'delivered';
    const order = new Order({
      user: buyer._id,
      items,
      shippingAddress: address,
      paymentMethod: h.method,
      paymentStatus: paid ? 'paid' : 'pending',
      paidAt: paid ? at : undefined,
      status: h.status,
      statusHistory: flow.slice(0, flow.indexOf(h.status) + 1).map((status, i) => ({
        status,
        at: new Date(at.getTime() + i * 6 * 60 * 60 * 1000),
      })),
      trackingNumber: ['shipped', 'delivered'].includes(h.status) ? `TRK-CMR${h.daysAgo}00${items.length}` : undefined,
      currency: 'xaf',
      ...computeTotals(items),
      createdAt: at,
      updatedAt: at,
    });
    await order.save({ timestamps: false });
    for (const item of items) {
      await Product.updateOne({ _id: item.product }, { $inc: { sold: item.quantity } });
    }
    const provider = h.method === 'cod' ? 'cod' : `${h.method}-demo`;
    const reference =
      h.method === 'stripe'
        ? 'demo_card_4242'
        : h.method === 'cod'
          ? 'Cash on delivery (Mobile Money / Cash)'
          : `demo_${h.method}_tx_${h.daysAgo}`;
    await Transaction.create({
      order: order._id,
      user: buyer._id,
      provider,
      amount: order.total,
      currency: 'xaf',
      status: paid ? 'succeeded' : 'pending',
      reference,
    });
  }

  const reviews = [
    [0, 5, 'Superbe tissu Toghu, la broderie royale est magnifique et les finitions sont soignées.'],
    [4, 5, 'Authentic Penja white pepper, the aroma is unmistakable! Best gourmet spice in Cameroon.'],
    [8, 5, 'Fast and smooth smartphone, dual SIM works great with both MTN and Orange Cameroon.'],
    [12, 4, 'Very solid traditional marmite, cooked our Sunday Ndole perfectly.'],
    [16, 5, 'Pure unrefined shea butter, excellent protection for the skin against the dry Harmattan season.'],
    [22, 5, 'Allez les Lions! Great official quality jersey for the match. Very breathable fabric.'],
  ];
  for (const [idx, rating, comment] of reviews) {
    await Review.create({ product: products[idx]._id, user: buyer._id, rating, comment, verifiedPurchase: true });
    await Review.recalculate(products[idx]._id);
  }

  log(`[seed] inserted ${USERS.length} users, ${products.length} products, ${history.length} orders`);
  log(`[seed] demo logins (password "${DEMO_PASSWORD}"): ${USERS.map((u) => u.email).join(', ')}`);
}

async function seedIfEmpty() {
  const hasLegacyData = await Product.findOne({
    $or: [
      { name: 'Wireless Noise-Cancelling Headphones' },
      { 'images.0': { $regex: 'photo-1590736969955' } },
      { 'images.0': { $regex: 'photo-1509631179647' } },
    ],
  });
  const count = await User.estimatedDocumentCount();
  if (count > 0 && !hasLegacyData) return false;
  await seed();
  return true;
}

module.exports = { seed, seedIfEmpty, DEMO_PASSWORD };

if (require.main === module) {
  const { connectDb, disconnectDb } = require('../db');
  connectDb()
    .then(() => seed())
    .then(() => disconnectDb())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
