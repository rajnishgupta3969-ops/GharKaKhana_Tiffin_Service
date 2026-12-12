import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Ghar Ka Khana database...');

  // 1. Admin & Demo Customer
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@gharkakhana.in').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@GharKaKhana2026';
  const adminHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: 'ADMIN', passwordHash: adminHash },
    create: {
      name: 'Ghar Ka Khana Admin',
      email: adminEmail,
      phone: '9955303969',
      passwordHash: adminHash,
      role: 'ADMIN',
      dietaryPreference: 'Regular Home-style',
      referralCode: 'GKKADMIN',
    },
  });

  const customerHash = await bcrypt.hash('Customer@123', 12);
  const demoCustomer = await prisma.user.upsert({
    where: { email: 'ananya@example.com' },
    update: {},
    create: {
      name: 'Ananya Sharma',
      email: 'ananya@example.com',
      phone: '9876543210',
      passwordHash: customerHash,
      role: 'CUSTOMER',
      dietaryPreference: 'Less Oil & Light',
      referralCode: 'ANAN2026',
    },
  });

  const demoCustomer2 = await prisma.user.upsert({
    where: { email: 'rohit@example.com' },
    update: {},
    create: {
      name: 'Rohit Verma',
      email: 'rohit@example.com',
      phone: '9811223344',
      passwordHash: customerHash,
      role: 'CUSTOMER',
      dietaryPreference: 'Regular Home-style',
      referralCode: 'ROHI2026',
    },
  });

  // 2. Categories (All 9 required categories)
  const categoryData = [
    { name: 'Breakfast', slug: 'breakfast', description: 'Warm homely mornings with fresh parathas, poha & chai', displayOrder: 1 },
    { name: 'Lunch', slug: 'lunch', description: 'Balanced midday meals crafted for students & offices', displayOrder: 2 },
    { name: 'Dinner', slug: 'dinner', description: 'Light, comforting home-style dinner boxes', displayOrder: 3 },
    { name: 'Veg Thali', slug: 'veg-thali', description: 'Complete North Indian thalis with rotis, dal, sabzi & rice', displayOrder: 4 },
    { name: 'Paneer Specials', slug: 'paneer-specials', description: 'Fresh malai paneer curries in mild homemade gravies', displayOrder: 5 },
    { name: 'Rice and Dal', slug: 'rice-and-dal', description: 'Soulful dal tadka, rajma chawal & kadhi bowls', displayOrder: 6 },
    { name: 'Paratha', slug: 'paratha', description: 'Tawa-roasted stuffed parathas with curd & homemade pickle', displayOrder: 7 },
    { name: 'Snacks', slug: 'snacks', description: 'Evening tiffin bites prepared in small fresh batches', displayOrder: 8 },
    { name: 'Weekly Specials', slug: 'weekly-specials', description: 'Chef’s rotating regional specials made every week', displayOrder: 9 },
  ];

  const categories = {};
  for (const cat of categoryData) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
    categories[cat.slug] = record;
  }

  // 3. Menu Items (20 rich homemade items across all 9 categories)
  const menuItemsData = [
    {
      categoryId: categories['veg-thali'].id,
      name: 'Everyday Veg Thali',
      slug: 'everyday-veg-thali',
      description: '4 soft phulka rotis, yellow dal tadka, seasonal dry sabzi, steamed jeera rice, salad & pickle.',
      price: 129,
      imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=80',
      isFeatured: true,
      isTodaysSpecial: true,
      isBestseller: true,
      customizable: true,
      defaultRotiCount: 4,
      tags: 'Homestyle,Balanced,Daily Meal',
    },
    {
      categoryId: categories['veg-thali'].id,
      name: 'Maharaja Ghar Thali',
      slug: 'maharaja-ghar-thali',
      description: '4 butter rotis, Shahi Paneer, Dal Makhani, seasonal sabzi, pulao, boondi raita & homemade gulab jamun.',
      price: 189,
      imageUrl: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80',
      isFeatured: true,
      isTodaysSpecial: false,
      isBestseller: true,
      customizable: true,
      defaultRotiCount: 4,
      tags: 'Festive,Complete Meal',
    },
    {
      categoryId: categories['paneer-specials'].id,
      name: 'Paneer Comfort Combo',
      slug: 'paneer-comfort-combo',
      description: 'Homestyle Matar Paneer in slow-simmered tomato gravy served with 4 tawa rotis, jeera rice & fresh kachumber.',
      price: 159,
      imageUrl: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=900&q=80',
      isFeatured: true,
      isTodaysSpecial: true,
      isBestseller: true,
      customizable: true,
      defaultRotiCount: 4,
      tags: 'House Favourite,Protein Rich',
    },
    {
      categoryId: categories['paneer-specials'].id,
      name: 'Kadhai Paneer & Roti Box',
      slug: 'kadhai-paneer-roti-box',
      description: 'Fresh paneer tossed with capsicum, onions and roasted coriander masala, paired with 4 phulkas & mint chutney.',
      price: 165,
      imageUrl: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=900&q=80',
      isFeatured: false,
      isTodaysSpecial: false,
      isBestseller: false,
      customizable: true,
      defaultRotiCount: 4,
      tags: 'Rich Gravy',
    },
    {
      categoryId: categories['breakfast'].id,
      name: 'Desi Breakfast Box',
      slug: 'desi-breakfast-box',
      description: '2 hot aloo-pyaz parathas, fresh homemade dahi, mango achar & ginger cardamom chai flask.',
      price: 95,
      imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=80',
      isFeatured: true,
      isTodaysSpecial: false,
      isBestseller: true,
      customizable: true,
      defaultRotiCount: 2,
      tags: 'Morning Fresh',
    },
    {
      categoryId: categories['breakfast'].id,
      name: 'Indori Poha & Sprouts Bowl',
      slug: 'indori-poha-sprouts-bowl',
      description: 'Light flattened rice tempered with mustard seeds, curry leaves, peanuts, lemon & fresh steamed moong sprouts.',
      price: 79,
      imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80',
      isFeatured: false,
      isTodaysSpecial: true,
      isBestseller: false,
      customizable: false,
      defaultRotiCount: 0,
      tags: 'Light,Healthy',
    },
    {
      categoryId: categories['lunch'].id,
      name: 'Executive Office Lunch Box',
      slug: 'executive-office-lunch-box',
      description: 'Arhar dal tadka, aloo gobhi dry, 4 ghee-brushed phulkas, jeera rice & cucumber salad in spill-proof box.',
      price: 139,
      imageUrl: 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=900&q=80',
      isFeatured: false,
      isTodaysSpecial: false,
      isBestseller: true,
      customizable: true,
      defaultRotiCount: 4,
      tags: 'Office Tiffin',
    },
    {
      categoryId: categories['lunch'].id,
      name: 'Student Saver Mini Lunch',
      slug: 'student-saver-mini-lunch',
      description: 'Hearty dal fry, seasonal sabzi, 3 soft rotis & steamed rice — crafted for Knowledge Park & hostel students.',
      price: 99,
      imageUrl: 'https://images.unsplash.com/photo-1567337710282-00832b415979?auto=format&fit=crop&w=900&q=80',
      isFeatured: false,
      isTodaysSpecial: false,
      isBestseller: false,
      customizable: true,
      defaultRotiCount: 3,
      tags: 'Budget Friendly',
    },
    {
      categoryId: categories['dinner'].id,
      name: 'Light & Fresh Dinner Bowl',
      slug: 'light-fresh-dinner-bowl',
      description: 'Easy-to-digest moong dal khichdi or phulka meal with bottle gourd sabzi, fresh curd & roasted papad.',
      price: 119,
      imageUrl: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80',
      isFeatured: true,
      isTodaysSpecial: false,
      isBestseller: false,
      customizable: true,
      defaultRotiCount: 4,
      tags: 'Light Dinner,Low Oil',
    },
    {
      categoryId: categories['dinner'].id,
      name: 'Homely Chana Masala & Rotis',
      slug: 'homely-chana-masala-rotis',
      description: 'Slow-cooked Pindi Chana tempered with ginger juliennes, served with 4 phulkas, onion salad & green chutney.',
      price: 135,
      imageUrl: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=900&q=80',
      isFeatured: false,
      isTodaysSpecial: false,
      isBestseller: false,
      customizable: true,
      defaultRotiCount: 4,
      tags: 'Dinner',
    },
    {
      categoryId: categories['rice-and-dal'].id,
      name: 'Maa Ke Haath Ka Rajma Chawal',
      slug: 'maa-ke-haath-rajma-chawal',
      description: 'Creamy red kidney beans simmered with whole spices over aromatic basmati rice, topped with onion rings & mint chutney.',
      price: 115,
      imageUrl: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80',
      isFeatured: true,
      isTodaysSpecial: true,
      isBestseller: true,
      customizable: true,
      defaultRotiCount: 0,
      tags: 'Comfort Bowl,Bestseller',
    },
    {
      categoryId: categories['rice-and-dal'].id,
      name: 'Punjabi Kadhi Pakora & Rice',
      slug: 'punjabi-kadhi-pakora-rice',
      description: 'Tangy besan-yogurt kadhi with soft onion pakoras, red chilli tadka & steamed rice.',
      price: 109,
      imageUrl: 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=900&q=80',
      isFeatured: false,
      isTodaysSpecial: false,
      isBestseller: false,
      customizable: true,
      defaultRotiCount: 0,
      tags: 'Homestyle',
    },
    {
      categoryId: categories['paratha'].id,
      name: 'Aloo Gobhi Stuffed Paratha Platter',
      slug: 'aloo-gobhi-paratha-platter',
      description: '2 crisp golden tawa parathas stuffed with spiced potato & cauliflower, white butter, curd & pickle.',
      price: 99,
      imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=80',
      isFeatured: false,
      isTodaysSpecial: false,
      isBestseller: false,
      customizable: true,
      defaultRotiCount: 2,
      tags: 'Tawa Fresh',
    },
    {
      categoryId: categories['paratha'].id,
      name: 'Paneer Methi Paratha Combo',
      slug: 'paneer-methi-paratha-combo',
      description: '2 protein-rich grated paneer & fresh fenugreek parathas with cooling raita & tomato-coriander chutney.',
      price: 125,
      imageUrl: 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=900&q=80',
      isFeatured: false,
      isTodaysSpecial: false,
      isBestseller: false,
      customizable: true,
      defaultRotiCount: 2,
      tags: 'Protein Rich',
    },
    {
      categoryId: categories['snacks'].id,
      name: 'Moong Dal Chilla & Mint Chutney',
      slug: 'moong-dal-chilla-chutney',
      description: '2 golden lentil crepes stuffed with spiced paneer & coriander, served with homemade green chutney.',
      price: 89,
      imageUrl: 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=900&q=80',
      isFeatured: false,
      isTodaysSpecial: false,
      isBestseller: false,
      customizable: false,
      defaultRotiCount: 0,
      tags: 'Evening Snack,High Protein',
    },
    {
      categoryId: categories['snacks'].id,
      name: 'Crispy Aloo Poha Cutlets (4 pcs)',
      slug: 'crispy-aloo-poha-cutlets',
      description: 'Pan-tossed vegetable & poha cutlets with minimal oil, served with tamarind & mint dips.',
      price: 79,
      imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=80',
      isFeatured: false,
      isTodaysSpecial: false,
      isBestseller: false,
      customizable: false,
      defaultRotiCount: 0,
      tags: 'Tea Time',
    },
    {
      categoryId: categories['weekly-specials'].id,
      name: 'Wednesday Special: Baati Chokha & Dal',
      slug: 'wednesday-baati-chokha',
      description: 'Authentic sattu-stuffed whole wheat baatis dipped in pure desi ghee with roasted brinjal-tomato chokha & dal.',
      price: 169,
      imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=80',
      isFeatured: false,
      isTodaysSpecial: true,
      isBestseller: false,
      customizable: true,
      defaultRotiCount: 0,
      tags: 'Weekly Special',
    },
    {
      categoryId: categories['weekly-specials'].id,
      name: 'Sunday Special: Chole Bhature & Lassi',
      slug: 'sunday-chole-bhature-lassi',
      description: 'Homemade non-greasy bhature with slow-simmered Amritsari chole, pickled onions & sweet kulhad lassi.',
      price: 155,
      imageUrl: 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=900&q=80',
      isFeatured: true,
      isTodaysSpecial: false,
      isBestseller: true,
      customizable: false,
      defaultRotiCount: 0,
      tags: 'Weekend Feast',
    },
  ];

  const menuMap = {};
  for (const item of menuItemsData) {
    const record = await prisma.menuItem.upsert({
      where: { slug: item.slug },
      update: item,
      create: item,
    });
    menuMap[item.slug] = record;
  }

  // 4. Tiffin Subscription Plans (Daily, Weekly, Monthly x Lunch, Dinner, Lunch + Dinner)
  const plansData = [
    {
      name: 'Daily Lunch Tiffin',
      slug: 'daily-lunch-tiffin',
      frequency: 'DAILY',
      mealType: 'LUNCH',
      durationDays: 1,
      price: 125,
      description: 'Single-day fresh homemade lunch box with 4 rotis, dal, seasonal sabzi, rice & salad.',
      featuresJson: JSON.stringify(['4 Soft Phulkas + Dal + Sabzi + Rice', 'Delivered hot between 12:00 – 2:30 PM', 'Customizable spice & oil levels']),
      isFeatured: false,
    },
    {
      name: 'Daily Dinner Tiffin',
      slug: 'daily-dinner-tiffin',
      frequency: 'DAILY',
      mealType: 'DINNER',
      durationDays: 1,
      price: 125,
      description: 'Light, comforting home-style dinner prepared fresh for after-work or after-class comfort.',
      featuresJson: JSON.stringify(['4 Rotis + Light Dal + Sabzi + Salad', 'Delivered between 7:30 – 9:30 PM', 'Zero artificial preservatives']),
      isFeatured: false,
    },
    {
      name: 'Daily Lunch + Dinner Tiffin',
      slug: 'daily-lunch-dinner-tiffin',
      frequency: 'DAILY',
      mealType: 'LUNCH_DINNER',
      durationDays: 1,
      price: 235,
      description: 'Full-day nourishing homemade meals covering both lunch and dinner with rotating menus.',
      featuresJson: JSON.stringify(['Both Lunch & Dinner boxes', 'Save ₹15 vs single meals', 'No-repeat daily sabzi rotation']),
      isFeatured: false,
    },
    {
      name: 'Weekly Lunch Plan',
      slug: 'weekly-lunch-plan',
      frequency: 'WEEKLY',
      mealType: 'LUNCH',
      durationDays: 6,
      price: 699,
      description: '6 days of reliable office or college lunch tiffins with pause flexibility.',
      featuresJson: JSON.stringify(['6 Lunch Tiffins (Mon–Sat)', 'Only ₹116/meal', 'Pause or reschedule anytime']),
      isFeatured: false,
    },
    {
      name: 'Weekly Dinner Plan',
      slug: 'weekly-dinner-plan',
      frequency: 'WEEKLY',
      mealType: 'DINNER',
      durationDays: 6,
      price: 699,
      description: '6 evenings of warm home-cooked dinners delivered cleanly to your hostel, PG or flat.',
      featuresJson: JSON.stringify(['6 Dinner Tiffins (Mon–Sat)', 'Light homestyle recipes', 'Free cutlery on request']),
      isFeatured: false,
    },
    {
      name: 'Weekly Lunch + Dinner Plan',
      slug: 'weekly-lunch-dinner-plan',
      frequency: 'WEEKLY',
      mealType: 'LUNCH_DINNER',
      durationDays: 6,
      price: 1320,
      description: 'Complete Monday–Saturday meal peace of mind with both lunch and dinner delivered daily.',
      featuresJson: JSON.stringify(['12 Meals across 6 days', 'Only ₹110/meal', 'Includes Wednesday & Saturday specials']),
      isFeatured: true,
    },
    {
      name: 'Monthly Lunch Plan',
      slug: 'monthly-lunch-plan',
      frequency: 'MONTHLY',
      mealType: 'LUNCH',
      durationDays: 26,
      price: 2899,
      description: 'Our most economical monthly lunch routine for professionals & students across Noida & Greater Noida.',
      featuresJson: JSON.stringify(['26 Fresh Lunch Tiffins', 'Only ₹111/meal', 'Pause up to 5 days & carry forward']),
      isFeatured: false,
    },
    {
      name: 'Monthly Dinner Plan',
      slug: 'monthly-dinner-plan',
      frequency: 'MONTHLY',
      mealType: 'DINNER',
      durationDays: 26,
      price: 2899,
      description: '26 wholesome homemade dinners every month with flexible pause & dietary preferences.',
      featuresJson: JSON.stringify(['26 Fresh Dinner Tiffins', 'Jain / Less-oil option available', 'Priority doorstep delivery']),
      isFeatured: false,
    },
    {
      name: 'Monthly Lunch + Dinner Plan',
      slug: 'monthly-lunch-dinner-plan',
      frequency: 'MONTHLY',
      mealType: 'LUNCH_DINNER',
      durationDays: 26,
      price: 5499,
      description: 'Complete 26-day homemade nutrition — 52 freshly prepared meals with weekend specials included.',
      featuresJson: JSON.stringify(['52 Full Meals (Lunch + Dinner)', 'Best Value: ₹105/meal', 'Free sweet dish every Sunday']),
      isFeatured: true,
    },
  ];

  for (const plan of plansData) {
    await prisma.tiffinPlan.upsert({
      where: { slug: plan.slug },
      update: plan,
      create: plan,
    });
  }

  // 5. Delivery Sectors (Greater Noida & Noida)
  // Notice: Some sectors are seeded with isEnabled: false so the admin explicitly enables them!
  const sectorsData = [
    // Greater Noida
    { city: 'Greater Noida', name: 'Alpha 1 & Alpha 2', deliveryCharge: 15, minOrderAmount: 99, estimatedTime: '30-40 mins', isEnabled: true, deliveryStatus: 'ACTIVE', defaultPersonnelName: 'Ramesh Kumar', defaultPersonnelPhone: '9810011223' },
    { city: 'Greater Noida', name: 'Beta 1 & Beta 2', deliveryCharge: 15, minOrderAmount: 99, estimatedTime: '30-40 mins', isEnabled: true, deliveryStatus: 'ACTIVE', defaultPersonnelName: 'Ramesh Kumar', defaultPersonnelPhone: '9810011223' },
    { city: 'Greater Noida', name: 'Gamma 1 & Gamma 2', deliveryCharge: 20, minOrderAmount: 99, estimatedTime: '35-45 mins', isEnabled: true, deliveryStatus: 'ACTIVE', defaultPersonnelName: 'Suresh Yadav', defaultPersonnelPhone: '9810044556' },
    { city: 'Greater Noida', name: 'Delta 1, 2 & 3', deliveryCharge: 20, minOrderAmount: 99, estimatedTime: '35-45 mins', isEnabled: true, deliveryStatus: 'ACTIVE', defaultPersonnelName: 'Suresh Yadav', defaultPersonnelPhone: '9810044556' },
    { city: 'Greater Noida', name: 'Pari Chowk', deliveryCharge: 15, minOrderAmount: 99, estimatedTime: '25-35 mins', isEnabled: true, deliveryStatus: 'ACTIVE', defaultPersonnelName: 'Amit Singh', defaultPersonnelPhone: '9810077889' },
    { city: 'Greater Noida', name: 'Knowledge Park I, II & III', deliveryCharge: 15, minOrderAmount: 89, estimatedTime: '25-35 mins', isEnabled: true, deliveryStatus: 'ACTIVE', defaultPersonnelName: 'Amit Singh', defaultPersonnelPhone: '9810077889' },
    { city: 'Greater Noida', name: 'Knowledge Park V (Techzone IV)', deliveryCharge: 30, minOrderAmount: 149, estimatedTime: '45-55 mins', isEnabled: false, deliveryStatus: 'PAUSED' },

    // Noida
    { city: 'Noida', name: 'Sector 18', deliveryCharge: 25, minOrderAmount: 129, estimatedTime: '40-50 mins', isEnabled: true, deliveryStatus: 'ACTIVE', defaultPersonnelName: 'Vikas Tiwari', defaultPersonnelPhone: '9810099001' },
    { city: 'Noida', name: 'Sector 62', deliveryCharge: 20, minOrderAmount: 119, estimatedTime: '35-45 mins', isEnabled: true, deliveryStatus: 'ACTIVE', defaultPersonnelName: 'Manoj Chauhan', defaultPersonnelPhone: '9810099002' },
    { city: 'Noida', name: 'Sector 63', deliveryCharge: 20, minOrderAmount: 119, estimatedTime: '35-45 mins', isEnabled: true, deliveryStatus: 'ACTIVE', defaultPersonnelName: 'Manoj Chauhan', defaultPersonnelPhone: '9810099002' },
    { city: 'Noida', name: 'Sector 75', deliveryCharge: 25, minOrderAmount: 129, estimatedTime: '40-50 mins', isEnabled: true, deliveryStatus: 'ACTIVE', defaultPersonnelName: 'Deepak Verma', defaultPersonnelPhone: '9810099003' },
    { city: 'Noida', name: 'Sector 76', deliveryCharge: 25, minOrderAmount: 129, estimatedTime: '40-50 mins', isEnabled: true, deliveryStatus: 'ACTIVE', defaultPersonnelName: 'Deepak Verma', defaultPersonnelPhone: '9810099003' },
    { city: 'Noida', name: 'Sector 137', deliveryCharge: 20, minOrderAmount: 119, estimatedTime: '30-45 mins', isEnabled: true, deliveryStatus: 'ACTIVE', defaultPersonnelName: 'Rahul Mishra', defaultPersonnelPhone: '9810099004' },
    { city: 'Noida', name: 'Sector 142', deliveryCharge: 20, minOrderAmount: 119, estimatedTime: '30-40 mins', isEnabled: true, deliveryStatus: 'ACTIVE', defaultPersonnelName: 'Rahul Mishra', defaultPersonnelPhone: '9810099004' },
    { city: 'Noida', name: 'Sector 150', deliveryCharge: 35, minOrderAmount: 149, estimatedTime: '45-60 mins', isEnabled: false, deliveryStatus: 'PAUSED' },
  ];

  const sectorMap = {};
  for (const sec of sectorsData) {
    const record = await prisma.deliverySector.upsert({
      where: { city_name: { city: sec.city, name: sec.name } },
      update: {},
      create: sec,
    });
    sectorMap[sec.name] = record;
  }

  // Default saved address for demo customer
  const existingAddrCount = await prisma.address.count({ where: { userId: demoCustomer.id } });
  if (existingAddrCount === 0 && sectorMap['Alpha 1 & Alpha 2']) {
    await prisma.address.create({
      data: {
        userId: demoCustomer.id,
        label: 'Home',
        fullAddress: 'B-204, Rosewood Residency, Alpha 1',
        landmark: 'Near Alpha Commercial Belt',
        sectorId: sectorMap['Alpha 1 & Alpha 2'].id,
        sectorName: sectorMap['Alpha 1 & Alpha 2'].name,
        city: 'Greater Noida',
        pincode: '201310',
        isDefault: true,
      },
    });
  }

  // 6. Delivery Slots
  const slotsData = [
    { label: 'Breakfast: 8:00 AM - 9:30 AM', mealType: 'BREAKFAST', startTime: '08:00', endTime: '09:30', cutoffTime: '07:15', isActive: true },
    { label: 'Lunch Slot 1: 12:00 PM - 1:15 PM', mealType: 'LUNCH', startTime: '12:00', endTime: '13:15', cutoffTime: '10:45', isActive: true },
    { label: 'Lunch Slot 2: 1:15 PM - 2:30 PM', mealType: 'LUNCH', startTime: '13:15', endTime: '14:30', cutoffTime: '12:00', isActive: true },
    { label: 'Dinner Slot 1: 7:30 PM - 8:45 PM', mealType: 'DINNER', startTime: '19:30', endTime: '20:45', cutoffTime: '18:15', isActive: true },
    { label: 'Dinner Slot 2: 8:45 PM - 10:00 PM', mealType: 'DINNER', startTime: '20:45', endTime: '22:00', cutoffTime: '19:30', isActive: true },
  ];

  for (const slot of slotsData) {
    await prisma.deliverySlot.upsert({
      where: { label: slot.label },
      update: slot,
      create: slot,
    });
  }

  // 7. Coupons & Retention Offers
  const validUntil = new Date('2027-12-31T23:59:59Z');
  const couponsData = [
    {
      code: 'WELCOME15',
      title: 'First-Order Welcome Treat',
      description: '15% off up to ₹75 on your very first Ghar Ka Khana order.',
      offerType: 'FIRST_ORDER',
      discountType: 'PERCENT',
      discountValue: 15,
      minOrderAmount: 99,
      maxDiscount: 75,
      isActive: true,
      validUntil,
    },
    {
      code: 'GHAR50',
      title: 'Flat ₹50 Home Feast',
      description: 'Flat ₹50 off on orders above ₹299 across Noida & Greater Noida.',
      offerType: 'COUPON',
      discountType: 'FLAT',
      discountValue: 50,
      minOrderAmount: 299,
      maxDiscount: 50,
      isActive: true,
      validUntil,
    },
    {
      code: 'REPEAT10',
      title: 'Repeat Customer Gratitude',
      description: '10% off up to ₹60 for returning Ghar Ka Khana family members.',
      offerType: 'REPEAT_CUSTOMER',
      discountType: 'PERCENT',
      discountValue: 10,
      minOrderAmount: 149,
      maxDiscount: 60,
      isActive: true,
      validUntil,
    },
    {
      code: 'FESTIVE75',
      title: 'Festive Family Special',
      description: 'Flat ₹75 off on family thali orders of ₹449 or more.',
      offerType: 'FESTIVAL',
      discountType: 'FLAT',
      discountValue: 75,
      minOrderAmount: 449,
      maxDiscount: 75,
      isActive: true,
      validUntil,
    },
  ];

  for (const coupon of couponsData) {
    await prisma.coupon.upsert({
      where: { code: coupon.code },
      update: coupon,
      create: coupon,
    });
  }

  // 8. Customer Reviews
  const reviewCount = await prisma.review.count();
  if (reviewCount === 0) {
    await prisma.review.createMany({
      data: [
        {
          userId: demoCustomer.id,
          menuItemId: menuMap['everyday-veg-thali']?.id || null,
          rating: 5,
          comment: 'Finally found food in Alpha 1 that tastes genuinely like home! The rotis stay soft and the dal is never overly oily.',
          isApproved: true,
        },
        {
          userId: demoCustomer2.id,
          menuItemId: menuMap['paneer-comfort-combo']?.id || null,
          rating: 5,
          comment: 'Ordered the Weekly Lunch Plan for my Sector 62 office. Always on time and super hygienic packaging.',
          isApproved: true,
        },
        {
          userId: demoCustomer.id,
          menuItemId: menuMap['maa-ke-haath-rajma-chawal']?.id || null,
          rating: 5,
          comment: 'The Rajma Chawal reminds me of Sunday lunches back home. Portion size is very generous for the price.',
          isApproved: true,
        },
      ],
    });
  }

  // 9. Kitchen Workers (Home Chefs & Local Cooks - Ladies & Home Kitchen Team)
  const workerCount = await prisma.kitchenWorker.count();
  if (workerCount === 0) {
    const workersData = [
      {
        name: 'Sunita Devi (Mata Ji)',
        role: 'Head Home Chef / Thali Specialist',
        phone: '9876543210',
        whatsapp: '919876543210',
        address: 'House 42, Pocket B, Alpha 1, Greater Noida',
        locality: 'Alpha 1 & Alpha 2',
        city: 'Greater Noida',
        latitude: 28.4744,
        longitude: 77.5040,
        specialty: 'Authentic Desi Dal Tadka, Seasonal Sabzi & Phulka',
        experienceYrs: 18,
        dailyCapacity: 45,
        shift: 'Morning & Evening',
        isAvailable: true,
        rating: 4.95,
        bio: 'Cooking homely food for students and families in Greater Noida for over 18 years. Famous for pure ghee phulkas and zero-soda kitchen prep.',
        photoUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
      },
      {
        name: 'Kavita Sharma',
        role: 'Home Chef / Paneer & North Indian Specialist',
        phone: '9876543211',
        whatsapp: '919876543211',
        address: 'Flat 103, Tower 4, Sector 62, Noida',
        locality: 'Sector 62',
        city: 'Noida',
        latitude: 28.6280,
        longitude: 77.3649,
        specialty: 'Paneer Bhurji, Shahi Paneer, Jeera Rice & Parathas',
        experienceYrs: 12,
        dailyCapacity: 40,
        shift: 'Morning & Evening',
        isAvailable: true,
        rating: 4.90,
        bio: 'Specialist in mild-spice, hygienic corporate lunch boxes and nutritious dinner tiffins for IT professionals in Sector 62.',
        photoUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
      },
      {
        name: 'Rekha Verma',
        role: 'Home Chef / Roti & Paratha Specialist',
        phone: '9876543212',
        whatsapp: '919876543212',
        address: 'B-12, Knowledge Park III, Greater Noida',
        locality: 'Knowledge Park I, II & III',
        city: 'Greater Noida',
        latitude: 28.4630,
        longitude: 77.4930,
        specialty: 'Stuffed Aloo-Pyaz Paratha, Methi Paratha & Curd',
        experienceYrs: 9,
        dailyCapacity: 35,
        shift: 'Morning & Evening',
        isAvailable: true,
        rating: 4.88,
        bio: 'Beloved by college students in Knowledge Park for piping hot stuffed parathas and comforting homely khichdi.',
        photoUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
      },
      {
        name: 'Manju Yadav',
        role: 'Home Chef / Dal-Chawal & Khichdi Specialist',
        phone: '9876543213',
        whatsapp: '919876543213',
        address: 'C-88, Sector 137, Expressway, Noida',
        locality: 'Sector 137',
        city: 'Noida',
        latitude: 28.5110,
        longitude: 77.4080,
        specialty: 'Maa Ke Haath Ka Rajma Chawal, Kadhi Pakoda & Pulao',
        experienceYrs: 14,
        dailyCapacity: 35,
        shift: 'Morning & Evening',
        isAvailable: true,
        rating: 4.92,
        bio: 'Passionate about traditional slow-cooked comfort recipes with minimal oil and fresh whole spices.',
        photoUrl: 'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?auto=format&fit=crop&w=400&q=80',
      },
      {
        name: 'Pooja Devi',
        role: 'Kitchen Associate & Quality Packaging Lead',
        phone: '9876543214',
        whatsapp: '919876543214',
        address: 'Sector Gamma 1, Greater Noida',
        locality: 'Gamma 1 & Gamma 2',
        city: 'Greater Noida',
        latitude: 28.4800,
        longitude: 77.5120,
        specialty: 'Hygienic Tiffin Sealing, Portion Quality & Warm Pack',
        experienceYrs: 5,
        dailyCapacity: 60,
        shift: 'Both',
        isAvailable: true,
        rating: 4.85,
        bio: 'Ensures each tiffin is sealed hot, completely leak-proof, and tagged with personalized customer notes.',
        photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      },
    ];

    for (const w of workersData) {
      await prisma.kitchenWorker.create({ data: w });
    }
  }

  // 10. Website Control Singleton Setting
  await prisma.websiteSetting.upsert({
    where: { id: 'singleton' },
    update: {},
    create: {
      id: 'singleton',
      kitchenName: 'Ghar Ka Khana Central Kitchen & Chef Hub',
      kitchenAddress: 'Plot 14, Commercial Complex, Alpha 1, Greater Noida, UP 201310',
      kitchenCity: 'Greater Noida',
      kitchenLat: 28.4744,
      kitchenLng: 77.5040,
      kitchenStatus: 'OPEN',
      bannerNotice: 'Fresh homely lunch & dinner prepared by local home chefs. Order online or on WhatsApp.',
      isBannerActive: true,
      minDeliveryTime: '30-40 mins',
      emergencyNotice: null,
    },
  });

  console.log('✅ Seeding completed cleanly!');
  console.log(`   Admin Login -> ${adminEmail} / ${adminPassword}`);
  console.log(`   Customer Demo -> ananya@example.com / Customer@123`);
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
