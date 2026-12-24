// Seeds a fresh database: the first admin, sample trips with upcoming departures, and settings.
// Safe to run again: existing rows are left as they are.
// Run: npx prisma db seed (uses tsx, see prisma.config.ts)
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@bnr.ph').toLowerCase();
let adminPassword = process.env.SEED_ADMIN_PASSWORD;
let generated = false;
if (!adminPassword) {
  adminPassword = crypto.randomBytes(9).toString('base64url');
  generated = true;
}

const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

const adventures = [
  {
    id: '1',
    title: 'Mountain Hiking Adventure',
    description:
      'Experience the thrill of trekking through mountain ranges with breathtaking views. Suitable for all skill levels with experienced guides.',
    imageUrl: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800&h=600&fit=crop',
    category: 'Hiking',
    price: 2500,
    duration: 480,
    maxParticipants: 15,
    difficulty: 'Moderate',
    location: 'Mount Pinatubo, Philippines',
    includes: ['Guide', 'Meals', 'Equipment', 'Transport'],
    requirements: ['Comfortable shoes', 'Water bottle', 'Sunscreen'],
    featured: true,
  },
  {
    id: '2',
    title: 'Kayapa Quadpeak',
    description:
      'Four summits in one traverse through the pine and mossy forests of Kayapa. A long, rewarding climb with wide ridge views of the Cordillera.',
    imageUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1200&h=900&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1200&h=900&fit=crop',
      'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=900&fit=crop',
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&h=900&fit=crop',
    ],
    videoUrl: 'https://videos.pexels.com/video-files/3571264/3571264-uhd_2560_1440_30fps.mp4',
    category: 'Hiking',
    price: 3500,
    duration: 1440,
    durationLabel: '2D/1N',
    maxParticipants: 15,
    difficulty: 'Hard',
    location: 'Kayapa, Nueva Vizcaya',
    includes: ['Guide', 'Permits', 'Environmental fees', 'Transport'],
    requirements: ['Trek shoes', '3L water', 'Rain gear', 'Headlamp'],
    featured: true,
  },
  {
    id: '3',
    title: 'Cave Exploring Underground',
    description:
      'Dive deep into limestone caves and discover hidden formations underground with certified guides.',
    imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&h=600&fit=crop',
    category: 'Caving',
    price: 1800,
    duration: 240,
    maxParticipants: 10,
    difficulty: 'Hard',
    location: 'Rio Tuba, Palawan',
    includes: ['Guide', 'Registration', 'Equipment', 'Park fees'],
    requirements: ['Physical fitness', 'Flashlight'],
    featured: false,
  },
  {
    id: 'mt-pulag',
    title: 'Mt. Pulag Sea of Clouds',
    description:
      'Climb Luzon’s highest peak via the Ambangeg trail and wake up above a sea of clouds. Cold nights, grassland summit, unforgettable sunrise.',
    imageUrl: 'https://images.unsplash.com/photo-1454496522488-7a8e488e8606?w=1200&h=900&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&h=900&fit=crop',
      'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=900&fit=crop',
    ],
    videoUrl: 'https://videos.pexels.com/video-files/3571264/3571264-uhd_2560_1440_30fps.mp4',
    category: 'Hiking',
    price: 4500,
    duration: 1440,
    durationLabel: '2D/1N',
    maxParticipants: 15,
    difficulty: 'Easy',
    location: 'Kabayan, Benguet',
    includes: ['Guide', 'DENR orientation', 'Permits', 'Transport', 'Meals'],
    requirements: ['Warm jacket', 'Gloves', 'Headlamp', 'Rain gear'],
    featured: true,
  },
  {
    id: 'mt-tapulao',
    title: 'Mt. Tapulao',
    description:
      'The highest peak in Zambales. A long trek up an old mining road into pine forest, with views of the West Philippine Sea on clear days.',
    imageUrl: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=1200&h=900&fit=crop',
    category: 'Hiking',
    price: 3800,
    duration: 1440,
    durationLabel: '2D/1N',
    maxParticipants: 15,
    difficulty: 'Hard',
    location: 'Palauig, Zambales',
    includes: ['Guide', 'Permits', 'Environmental fees', 'Transport'],
    requirements: ['Trek shoes', '3L water', 'Trail food', 'Headlamp'],
    featured: false,
  },
];

async function main() {
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  const admin =
    existingAdmin ??
    (await prisma.user.create({
      data: { name: 'Admin', email: adminEmail, password: await bcrypt.hash(adminPassword, 10), role: 'ADMIN' },
    }));

  for (const a of adventures) {
    await prisma.adventure.upsert({
      where: { id: a.id },
      create: { ...a, active: true, coordinatorId: admin.id },
      update: {},
    });
  }

  const batches = [
    { id: 'batch-1', adv: adventures[0], start: 21, end: 22 },
    { id: 'batch-2', adv: adventures[1], start: 28, end: 28 },
    { id: 'batch-3', adv: adventures[2], start: 35, end: 36 },
  ];
  for (const b of batches) {
    await prisma.departureBatch.upsert({
      where: { id: b.id },
      create: {
        id: b.id,
        adventureId: b.adv.id,
        adventureTitle: b.adv.title,
        departureDate: daysFromNow(b.start),
        returnDate: daysFromNow(b.end),
        coordinatorId: admin.id,
        coordinatorName: admin.name,
        maxCapacity: b.adv.maxParticipants,
        price: b.adv.price,
      },
      update: {},
    });
  }

  await prisma.systemConfig.upsert({
    where: { id: 'default' },
    create: {
      id: 'default',
      cancellationPolicy:
        'Downpayments are 100% refundable or rebookable in the event of PAGASA typhoon signals, DENR trail closures, or natural calamities. Voluntary cancellations within 72 hours of jump-off are transferable to another joiner.',
    },
    update: {},
  });

  console.log('Seed complete.');
  if (!existingAdmin) {
    console.log(`Admin account: ${adminEmail}`);
    if (generated) console.log(`Generated password (shown once, change it after logging in): ${adminPassword}`);
  } else {
    console.log(`Admin ${adminEmail} already exists; password unchanged.`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
