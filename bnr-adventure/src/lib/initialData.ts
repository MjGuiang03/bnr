import { getAllAdventures, getAllUsers, createAdventure, createUser } from './db';
import { UserRole } from '@/types';

export async function initializeSampleData() {
  // Initialize users if they don't exist
  const users = await getAllUsers();
  if (users.length === 0) {
    await createUser('Admin User', 'admin@bnr.ph', 'admin123');
    await createUser('Maria Santos', 'maria@bnr.ph', 'maria123');
    await createUser('John Doe', 'john@example.com', 'john123');
  }

  // Initialize adventures if they don't exist
  const adventures = await getAllAdventures(true);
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

    await createAdventure({
      title: 'Beach Cleanup',
      description: 'Join our organized beach cleanup drive with a twist. Bring your own shades and help us protect coastal areas.',
      imageUrl: 'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=800&h=600&fit=crop',
      category: 'Community',
      price: 500,
      duration: 180,
      maxParticipants: 30,
      difficulty: 'Easy',
      location: 'Manila Bay, Philippines',
      includes: ['Snacks', 'Cleaning tools', 'Certificate'],
      requirements: ['Swimwear', 'Sun protection', 'Enthusiasm'],
      featured: true,
      active: true,
      coordinatorId: 'user-1',
    }, 'user-1');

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