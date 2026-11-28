import {
  Adventure,
  UserRole,
  User,
} from '@/types';

// Simulated database
let adventures: Adventure[] = [
  {
    id: '1',
    title: 'Mountain Hiking Adventure',
    description: 'Experience the thrill of trekking through mountain ranges with breathtaking views. Suitable for all skill levels with experienced guides.',
    imageUrl: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800&h=600&fit=crop',
    category: 'Hiking',
    price: 2500,
    duration: 480,
    maxParticipants: 15,
    difficulty: 'Moderate',
    coordinates: { latitude: 6.9175, longitude: 122.7742 },
    location: 'Mount Pinatubo, Philippines',
    includes: ['Guide', 'Meals', 'Equipment', 'Transport'],
    requirements: ['Comfortable shoes', 'Water bottle', 'Sunscreen', 'Cash for tips'],
    featured: true,
    active: true,
    coordinatorId: 'coord-1',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '2',
    title: 'Beach Cleanup Nowhere In Particular',
    description: 'Join our organized beach cleanup drive with a twist. Bring your own shades and help us protect coastal areas.',
    imageUrl: 'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=800&h=600&fit=crop',
    category: 'Community',
    price: 500,
    duration: 180,
    maxParticipants: 30,
    difficulty: 'Easy',
    coordinates: { latitude: 14.5995, longitude: 120.9842 },
    location: 'Manila Bay, Philippines',
    includes: ['Snacks', 'Cleaning tools', 'Certificate'],
    requirements: ['Swimwear', 'Sun protection', 'Enthusiasm'],
    featured: true,
    active: true,
    coordinatorId: 'coord-1',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '3',
    title: 'Cave Exploring Underground',
    description: 'Dive deep into mysterious limestone caves and discover hidden formations underground.',
    imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&h=600&fit=crop',
    category: 'Caving',
    price: 1800,
    duration: 240,
    maxParticipants: 10,
    difficulty: 'Hard',
    coordinates: { latitude: 11.8478, longitude: 123.7601 },
    location: 'Rio Tuba, Palawan',
    includes: ['Guide', 'HALO registration', 'Equipment', 'Park fees'],
    requirements: ['Caving experience recommended', 'Physical fitness', 'Flashlight'],
    featured: false,
    active: true,
    coordinatorId: 'coord-2',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

let users: User[] = [
  {
    id: 'user-1',
    email: 'john@example.com',
    name: 'John Doe',
    role: UserRole.USER,
    createdAt: new Date(Date.now() - 86400000 * 30).toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

let coordinators: User[] = [
  {
    id: 'coord-1',
    email: 'maria@bnr.ph',
    name: 'Maria Santos',
    password: 'hashed:maria123', // Will be hashed on save
    role: UserRole.COORDINATOR,
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop',
    createdAt: new Date(Date.now() - 86400000 * 60).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'coord-2',
    email: 'juan@bnr.ph',
    name: 'Juan Rivera',
    password: 'hashed:juan123',
    role: UserRole.COORDINATOR,
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop',
    createdAt: new Date(Date.now() - 86400000 * 45).toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

let bookings: any[] = [];

export async function initializeDatabase() {
  // Remove the await to avoid blocking
  console.log('[DB] Database initialized');
}

export function getAdventures(activeOnly = true): Adventure[] {
  return activeOnly ? adventures.filter(a => a.active) : adventures;
}

export function getAdventureById(id: string): Adventure | undefined {
  return adventures.find(a => a.id === id);
}

export async function createAdventure(
  adventure: Adventure,
  userId: string
): Promise<Adventure> {
  adventure.id = Date.now().toString();
  adventure.createdAt = new Date().toISOString();
  adventure.updatedAt = new Date().toISOString();
  adventure.coordinatorId = userId;

  adventures.push(adventure);
  return adventure;
}

export async function updateAdventure(
  id: string,
  updates: Partial<Adventure>
): Promise<Adventure | null> {
  const index = adventures.findIndex(a => a.id === id);
  if (index === -1) return null;

  adventures[index] = {
    ...adventures[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  return adventures[index];
}

export async function deleteAdventure(id: string): Promise<boolean> {
  const index = adventures.findIndex(a => a.id === id);
  if (index === -1) return false;

  adventures.splice(index, 1);
  return true;
}

export function getUserByEmail(email: string): User | undefined {
  return users.find(u => u.email === email);
}

export async function createUser(user: User): Promise<User> {
  user.id = `user-${Date.now()}`;
  user.createdAt = new Date().toISOString();
  user.updatedAt = new Date().toISOString();
  users.push(user);
  return user;
}

export function getAllUsers(): User[] {
  return users;
}

export function getUserById(id: string): User | undefined {
  return users.find(u => u.id === id);
}

export function getAllCoordinators(): User[] {
  return users.filter(u => u.role === UserRole.COORDINATOR);
}

export function createUserCoordinator(
  name: string,
  email: string,
  password: string,
  avatar?: string
): User {
  const user: User = {
    id: `coord-${Date.now()}`,
    email,
    name,
    role: UserRole.COORDINATOR,
    avatar,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  return user;
}

export function getBookingsByUser(userId: string): any[] {
  return bookings.filter(b => b.userId === userId);
}

export function getBookingsByAdventure(adventureId: string): any[] {
  return bookings.filter(b => b.adventureId === adventureId);
}

// Dummy hash function - doesn't actually hash
async function hashPassword(password: string): Promise<string> {
  return `hashed:${password}`;
}