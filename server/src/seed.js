import bcrypt from 'bcryptjs';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { User } from './models/User.js';
import { Product } from './models/Product.js';

const PRODUCTS = [
  // Electronics (6)
  {
    name: 'SoundCraft Pro Wireless ANC Headphones',
    slug: 'soundcraft-pro-wireless-anc-headphones',
    category: 'Electronics',
    price: 4999,
    stock: 18,
    description:
      'Over-ear Bluetooth 5.3 headphones with hybrid active noise cancellation, 40-hour battery life, USB-C fast charging, and memory-foam ear cushions for all-day desk or travel use.',
  },
  {
    name: 'KeyForge 75% Mechanical Keyboard',
    slug: 'keyforge-75-mechanical-keyboard',
    category: 'Electronics',
    price: 3799,
    stock: 12,
    description:
      'Compact 84-key hot-swappable mechanical keyboard with tactile brown switches, double-shot PBT keycaps, aluminum top plate, and detachable braided USB-C cable.',
  },
  {
    name: 'LumenDock 7-in-1 USB-C Hub',
    slug: 'lumendock-7-in-1-usb-c-hub',
    category: 'Electronics',
    price: 1899,
    stock: 25,
    description:
      'Anodized aluminum USB-C adapter featuring 4K 60Hz HDMI output, 100W Power Delivery pass-through, two USB 3.0 ports, Gigabit Ethernet, and SD/microSD card readers.',
  },
  {
    name: 'VoltPulse 20000mAh 65W Power Bank',
    slug: 'voltpulse-20000mah-65w-power-bank',
    category: 'Electronics',
    price: 2999,
    stock: 15,
    description:
      'High-capacity portable charger capable of fast-charging laptops, tablets, and phones simultaneously via dual USB-C PD and single USB-A ports with a digital percentage display.',
  },
  {
    name: 'ClearView 1080p Autofocus Webcam',
    slug: 'clearview-1080p-autofocus-webcam',
    category: 'Electronics',
    price: 2299,
    stock: 4,
    description:
      'Full HD 30fps USB webcam with dual noise-reducing microphones, automatic low-light correction, built-in sliding privacy cover, and universal monitor clip.',
  },
  {
    name: 'GlidePoint Ergonomic Vertical Mouse',
    slug: 'glidepoint-ergonomic-vertical-mouse',
    category: 'Electronics',
    price: 1499,
    stock: 22,
    description:
      'Wireless 2.4GHz and Bluetooth ergonomic mouse angled at 57 degrees to reduce wrist strain, with quiet clicks, adjustable 800–2400 DPI, and rechargeable battery.',
  },

  // Home & Kitchen (5)
  {
    name: 'BrewMaster 1.5L Gooseneck Electric Kettle',
    slug: 'brewmaster-gooseneck-electric-kettle',
    category: 'Home & Kitchen',
    price: 2699,
    stock: 14,
    description:
      '304 stainless steel pour-over kettle with precision gooseneck spout, 1200W rapid boil, auto shut-off, boil-dry protection, and cool-touch handle.',
  },
  {
    name: 'CastCraft Pre-Seasoned Cast Iron Skillet 26cm',
    slug: 'castcraft-cast-iron-skillet-26cm',
    category: 'Home & Kitchen',
    price: 1699,
    stock: 20,
    description:
      'Heavy-gauge 26cm cast iron frying pan pre-seasoned with vegetable oil for even heat retention on gas, induction, or oven cooking.',
  },
  {
    name: 'PureAir HEPA-13 Desk Air Purifier',
    slug: 'pureair-hepa-13-desk-air-purifier',
    category: 'Home & Kitchen',
    price: 4499,
    stock: 9,
    description:
      'Compact bedroom and study air purifier with 3-stage True HEPA-13 filtration, activated carbon layer for odors, 24dB sleep mode, and filter replacement indicator.',
  },
  {
    name: 'NordicWeave Cotton Bath Towel Set (Pack of 4)',
    slug: 'nordicweave-cotton-bath-towel-set',
    category: 'Home & Kitchen',
    price: 1399,
    stock: 30,
    description:
      '550 GSM combed ring-spun cotton towels (2 bath towels, 2 hand towels) designed for quick absorption, soft texture, and durable double-stitched hems.',
  },
  {
    name: 'TaskBeam LED Architect Desk Lamp',
    slug: 'taskbeam-led-architect-desk-lamp',
    category: 'Home & Kitchen',
    price: 1999,
    stock: 0,
    description:
      'Clamp-mounted articulating LED desk lamp with 5 color temperatures, stepless dimming, flicker-free diffuser, and memory function for late-night reading.',
  },

  // Books (5)
  {
    name: 'Designing Data-Intensive Applications (Paperback)',
    slug: 'designing-data-intensive-applications',
    category: 'Books',
    price: 1250,
    stock: 28,
    description:
      'Comprehensive guide to the principles behind reliable, scalable, and maintainable distributed systems, covering replication, partitioning, consensus, and stream processing.',
  },
  {
    name: 'Clean Architecture: A Craftsman Guide',
    slug: 'clean-architecture-craftsman-guide',
    category: 'Books',
    price: 899,
    stock: 19,
    description:
      'Practical rules for structuring software systems so business logic remains independent of frameworks, databases, and UI layers over long product lifecycles.',
  },
  {
    name: 'The Pragmatic Programmer (20th Anniversary Edition)',
    slug: 'the-pragmatic-programmer-20th',
    category: 'Books',
    price: 1099,
    stock: 16,
    description:
      'Updated classic covering modern software craftsmanship, orthogonal design, automated testing, debugging discipline, and career-long learning habits.',
  },
  {
    name: 'Atomic Habits by James Clear',
    slug: 'atomic-habits-james-clear',
    category: 'Books',
    price: 499,
    stock: 40,
    description:
      'Actionable framework for building good habits and breaking bad ones through small daily compounding improvements and environment design.',
  },
  {
    name: 'Deep Work: Rules for Focused Success',
    slug: 'deep-work-cal-newport',
    category: 'Books',
    price: 449,
    stock: 32,
    description:
      'Strategies for cultivating distraction-free concentration in a hyper-connected workplace to master complex skills and produce meaningful output.',
  },

  // Fashion (5)
  {
    name: 'Everyday Crewneck Organic Cotton T-Shirt',
    slug: 'everyday-crewneck-organic-cotton-tshirt',
    category: 'Fashion',
    price: 699,
    stock: 45,
    description:
      '180 GSM breathable organic cotton crewneck tee with a relaxed regular fit, pre-shrunk fabric, and reinforced collar ribbing.',
  },
  {
    name: 'Commuter 28L Water-Resistant Laptop Backpack',
    slug: 'commuter-28l-laptop-backpack',
    category: 'Fashion',
    price: 2199,
    stock: 17,
    description:
      'Minimalist daily backpack with padded 16-inch laptop sleeve, hidden passport pocket, side bottle holders, luggage pass-through strap, and weather-resistant nylon shell.',
  },
  {
    name: 'TrailStride Canvas Low-Top Sneakers',
    slug: 'trailstride-canvas-low-top-sneakers',
    category: 'Fashion',
    price: 1799,
    stock: 20,
    description:
      'Lightweight vulcanized rubber-sole sneakers with cushioned EVA insole and durable breathable canvas upper suited for daily walking.',
  },
  {
    name: 'AllWeather Packable Windbreaker Jacket',
    slug: 'allweather-packable-windbreaker-jacket',
    category: 'Fashion',
    price: 2499,
    stock: 11,
    description:
      'Lightweight DWR-coated windbreaker that folds into its own zippered chest pocket, featuring adjustable hood, elastic cuffs, and reflective trim.',
  },
  {
    name: 'MerinoBlend Ribbed Knit Beanie',
    slug: 'merinoblend-ribbed-knit-beanie',
    category: 'Fashion',
    price: 599,
    stock: 26,
    description:
      'Soft merino-wool blend cuff beanie offering warm insulation without itchiness, sized for comfortable everyday wear in cool weather.',
  },

  // Sports & Fitness (5)
  {
    name: 'GripCore 6mm Non-Slip TPE Yoga Mat',
    slug: 'gripcore-6mm-non-slip-yoga-mat',
    category: 'Sports & Fitness',
    price: 1199,
    stock: 24,
    description:
      'Dual-texture 6mm high-density TPE exercise mat with alignment lines, sweat-resistant closed-cell surface, and included carry strap.',
  },
  {
    name: 'HydroFlask-Style 1L Insulated Steel Bottle',
    slug: 'insulated-steel-bottle-1l',
    category: 'Sports & Fitness',
    price: 899,
    stock: 35,
    description:
      'Double-wall vacuum-insulated 18/8 stainless steel water bottle that keeps drinks cold for 24 hours or hot for 12 hours, with leak-proof straw cap.',
  },
  {
    name: 'FlexBand 5-Level Resistance Loop Set',
    slug: 'flexband-5-level-resistance-set',
    category: 'Sports & Fitness',
    price: 649,
    stock: 29,
    description:
      'Five progressive latex-free fabric resistance bands ranging from extra-light to extra-heavy for home strength training, mobility, and warm-ups.',
  },
  {
    name: 'SpeedSkip Ball-Bearing Jump Rope',
    slug: 'speedskip-ball-bearing-jump-rope',
    category: 'Sports & Fitness',
    price: 499,
    stock: 31,
    description:
      'Adjustable 3-meter steel wire jump rope coated in PVC with smooth dual ball bearings and knurled non-slip aluminum handles.',
  },
  {
    name: 'IronGrip Adjustable Hand Grip Strengthener',
    slug: 'irongrip-adjustable-hand-strengthener',
    category: 'Sports & Fitness',
    price: 449,
    stock: 19,
    description:
      'Ergonomic forearm and grip trainer with dial-adjustable resistance from 10 kg to 60 kg and built-in mechanical rep counter.',
  },

  // Stationery (4)
  {
    name: 'GridNote A5 Hardcover Dotted Notebook (192 Pages)',
    slug: 'gridnote-a5-dotted-notebook',
    category: 'Stationery',
    price: 399,
    stock: 50,
    description:
      'Lay-flat thread-bound A5 notebook with 120 GSM acid-free ivory dotted paper, ribbon bookmark, elastic closure, and expandable back pocket.',
  },
  {
    name: 'FineLine 0.5mm Gel Pen Pack (Set of 10)',
    slug: 'fineline-0-5mm-gel-pen-pack',
    category: 'Stationery',
    price: 299,
    stock: 60,
    description:
      'Quick-drying archival black ink 0.5mm needle-tip gel pens with soft rubberized grip barrels that prevent smudging during fast note-taking.',
  },
  {
    name: 'DeskMate Felt Wool Desk Mat (90 x 40 cm)',
    slug: 'deskmate-felt-wool-desk-mat',
    category: 'Stationery',
    price: 899,
    stock: 15,
    description:
      'Large 90x40cm charcoal felt desk pad that protects wooden surfaces, dampens keyboard acoustics, and provides a clean workspace boundary.',
  },
  {
    name: 'AluStand Foldable Aluminum Laptop Riser',
    slug: 'alustand-foldable-laptop-riser',
    category: 'Stationery',
    price: 1149,
    stock: 21,
    description:
      'Six-angle adjustable aluminum laptop stand with silicone anti-slip pads, open-frame airflow design, and compact travel pouch.',
  },
];

// List prices for products that are on offer.
const DEALS = {
  'soundcraft-pro-wireless-anc-headphones': 7999,
  'keyforge-75-mechanical-keyboard': 4999,
  'voltpulse-20000mah-65w-power-bank': 3999,
  'brewmaster-gooseneck-electric-kettle': 3499,
  'pureair-hepa-13-desk-air-purifier': 5999,
  'atomic-habits-james-clear': 799,
  'commuter-28l-laptop-backpack': 2999,
  'trailstride-canvas-low-top-sneakers': 2499,
  'gripcore-6mm-non-slip-yoga-mat': 1699,
  'gridnote-a5-dotted-notebook': 549,
};

// A downloaded photo wins over the bundled illustration.
function imageFor(slug) {
  const photo = new URL(`../../client/public/products/${slug}.jpg`, import.meta.url);
  return `/products/${slug}.${existsSync(fileURLToPath(photo)) ? 'jpg' : 'svg'}`;
}

async function seed() {
  await connectDB(env.MONGODB_URI);

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@klopp.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';

  const passwordHash = await bcrypt.hash(adminPassword, 10);
  await User.findOneAndUpdate(
    { email: adminEmail.toLowerCase() },
    {
      name: 'KLOPP Admin',
      email: adminEmail.toLowerCase(),
      passwordHash,
      role: 'admin',
    },
    { upsert: true, new: true }
  );

  for (const item of PRODUCTS) {
    await Product.findOneAndUpdate({ slug: item.slug }, { ...item, mrp: DEALS[item.slug] ?? 0, imageUrl: imageFor(item.slug) }, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
  }

  const productCount = await Product.countDocuments();
  console.log(`Seed complete: admin=${adminEmail}, products=${productCount}`);
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
