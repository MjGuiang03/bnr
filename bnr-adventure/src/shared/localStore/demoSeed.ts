// Browser-storage mode only: fills an empty store with demo data. Database mode is seeded by prisma/seed.mjs.
import { getAllAdventures, getAllUsers, createAdventure, createUser, updateAdventure, deleteAdventure } from '@/shared/localStore';
import { USE_DATABASE } from '@/shared/config/features';
import { Adventure } from '@/shared/types';

const U = (id: string) => `https://images.unsplash.com/${id}?w=1200&h=900&fit=crop`;

const KAYAPA_QUADPEAK = {
  title: 'Kayapa Quadpeak',
  description:
    'Four summits in one traverse through the pine and mossy forests of Kayapa. A long, rewarding climb with wide ridge views of the Cordillera.',
  imageUrl: U('photo-1464822759023-fed622ff2c3b'),
  images: [U('photo-1470770841072-f978cf4d019e'), U('photo-1506905925346-21bda4d32df4'), U('photo-1519681393784-d120267933ba')],
  // Placeholder clip from Pexels; replace with the organizer's drone footage.
  videoUrl: 'https://videos.pexels.com/video-files/3571264/3571264-uhd_2560_1440_30fps.mp4',
  category: 'Hiking',
  price: 3500,
  duration: 1440,
  durationLabel: '2D/1N',
  maxParticipants: 15,
  difficulty: 'Hard' as const,
  location: 'Kayapa, Nueva Vizcaya',
  includes: ['Guide', 'Permits', 'Environmental fees', 'Transport'],
  requirements: ['Trek shoes', '3L water', 'Rain gear', 'Headlamp'],
};

// Trips added on top of the starter data (gallery demo, Mt. Pulag with video, Mt. Tapulao).
export const EXTRA_ADVENTURES: Omit<Adventure, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'demo-gallery',
    title: 'Mt. Ulap Ridge Traverse',
    description: 'A beginner-friendly ridge hike through pine forest and open grassland, with sweeping views of the Cordillera from Gungal Rock.',
    imageUrl: U('photo-1464822759023-fed622ff2c3b'),
    images: [U('photo-1506905925346-21bda4d32df4'), U('photo-1501785888041-af3ef285b470'), U('photo-1470770841072-f978cf4d019e')],
    category: 'Hiking',
    price: 1800,
    duration: 480,
    durationLabel: '6–8 hrs',
    maxParticipants: 20,
    difficulty: 'Easy',
    location: 'Itogon, Benguet',
    includes: ['Guide', 'DENR permits', 'Environmental fees'],
    requirements: ['Trek shoes', '2L water'],
    featured: false,
    active: true,
    coordinatorId: 'demo',
  },
  {
    id: 'mt-pulag',
    title: 'Mt. Pulag Sea of Clouds',
    description: 'Climb Luzon’s highest peak via the Ambangeg trail and wake up above a sea of clouds. Cold nights, grassland summit, unforgettable sunrise.',
    imageUrl: U('photo-1454496522488-7a8e488e8606'),
    images: [U('photo-1519681393784-d120267933ba'), U('photo-1506905925346-21bda4d32df4')],
    // Placeholder clip from Pexels; replace with the organizer's drone footage.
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
    active: true,
    coordinatorId: 'user-1',
  },
  {
    id: 'mt-tapulao',
    title: 'Mt. Tapulao',
    description: 'The highest peak in Zambales. A long trek up an old mining road into pine forest, with views of the West Philippine Sea on clear days.',
    imageUrl: U('photo-1501785888041-af3ef285b470'),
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
    active: true,
    coordinatorId: 'user-1',
  },
  {
    id: 'mt-apo',
    title: 'Mt. Apo',
    description: 'The Philippines’ highest peak. Climb through mossy forest and sulfur vents to a crater summit above Davao, with a lake camp on the way.',
    imageUrl: U('photo-1464822759023-fed622ff2c3b'),
    category: 'Hiking',
    price: 6500,
    duration: 4320,
    durationLabel: '3D/2N',
    maxParticipants: 12,
    difficulty: 'Hard',
    location: 'Davao del Sur / Cotabato',
    includes: ['Guide', 'Permits', 'Environmental fees', 'Porter', 'Meals'],
    requirements: ['Trek shoes', '3L water', 'Rain gear', 'Warm layer', 'Headlamp'],
    featured: true,
    active: true,
    coordinatorId: 'user-1',
  },
];

// Pages call this on mount, and React mounts twice in development. Two overlapping runs each added
// the extra trips, leaving duplicates with the same id.
let seeding: Promise<void> | null = null;
export function initializeSampleData(): Promise<void> {
  seeding ??= seedSampleData().finally(() => { seeding = null; });
  return seeding;
}

async function seedSampleData() {
  if (USE_DATABASE) return;
  // Initialize users if they don't exist
  const users = await getAllUsers();
  if (users.length === 0) {
    await createUser('Admin User', 'admin@bnr.ph', 'admin123');
    await createUser('Maria Santos', 'maria@bnr.ph', 'maria123');
    await createUser('John Doe', 'john@example.com', 'john123');
  }

  // Initialize adventures if they don't exist
  const adventures = await getAllAdventures(true);

  // One-time data fixes for stores created before these changes.
  let all = await getAllAdventures(false);
  for (const a of all) {
    if (a.title.startsWith('Beach Cleanup')) await updateAdventure(a.id, KAYAPA_QUADPEAK); // keeps its id, batches and bookings
    // Kayapa saved before it had a gallery and video: add them.
    if (a.title === 'Kayapa Quadpeak' && !a.videoUrl && !a.images?.length)
      await updateAdventure(a.id, { images: KAYAPA_QUADPEAK.images, videoUrl: KAYAPA_QUADPEAK.videoUrl });
  }
  if (all.some((a) => a.id === 'demo-video')) await deleteAdventure('demo-video'); // replaced by mt-pulag
  // Strip leftover "(photo demo)" / "(video demo)" labels and placeholder descriptions, whatever the id.
  for (const a of all) {
    if (!/\((photo|video) demo\)/i.test(a.title)) continue;
    const real = EXTRA_ADVENTURES.find((x) => x.id === a.id);
    await updateAdventure(a.id, {
      title: a.title.replace(/\s*\((photo|video) demo\)/i, '').trim(),
      ...(a.description.startsWith('Placeholder trip') && real ? { description: real.description } : {}),
    });
  }
  all = await getAllAdventures(false);

  // Add the extra trips once, even when the store already has data.
  for (const demo of EXTRA_ADVENTURES) {
    if (!all.some((a) => a.id === demo.id)) await createAdventure(demo as Adventure, demo.coordinatorId);
  }
  if (adventures.length === 0) {
    await createAdventure({
      title: 'Mountain Hiking Adventure',
      description: 'Experience the thrill of trekking through mountain ranges with breathtaking views. Suitable for all skill levels with experienced guides.',
      imageUrl: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800&h=600&fit=crop',
      category: 'Hiking',
      price: 2500,
      duration: 480,
      maxParticipants: 15,
      difficulty: 'Moderate',
      location: 'Mount Pinatubo, Philippines',
      includes: ['Guide', 'Meals', 'Equipment', 'Transport'],
      requirements: ['Comfortable shoes', 'Water bottle', 'Sunscreen', 'Cash for tips'],
      featured: true,
      active: true,
      coordinatorId: 'user-1',
    }, 'user-1');

    await createAdventure({ ...KAYAPA_QUADPEAK, featured: true, active: true, coordinatorId: 'user-1' }, 'user-1');

    await createAdventure({
      title: 'Cave Exploring Underground',
      description: 'Dive deep into mysterious limestone caves and discover hidden formations underground.',
      imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&h=600&fit=crop',
      category: 'Caving',
      price: 1800,
      duration: 240,
      maxParticipants: 10,
      difficulty: 'Hard',
      location: 'Rio Tuba, Palawan',
      includes: ['Guide', 'HALO registration', 'Equipment', 'Park fees'],
      requirements: ['Caving experience recommended', 'Physical fitness', 'Flashlight'],
      featured: false,
      active: true,
      coordinatorId: 'user-2',
    }, 'user-2');
  }

  console.log('✅ Sample data initialized!');
}