// Core types for BNR Adventure Booking

export enum UserRole {
  USER = 'USER',
  COORDINATOR = 'COORDINATOR',
  ADMIN = 'ADMIN'
}

export interface User {
  id: string;
  email: string;
  name: string;
  password?: string; // Only set after registration
  role: UserRole;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Adventure {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  category: string;
  price: number;
  duration: number; // in minutes
  maxParticipants: number;
  difficulty: 'Easy' | 'Moderate' | 'Hard';
  coordinates: {
    latitude: number;
    longitude: number;
  };
  location: string;
  includes: string[];
  requirements: string[];
  featured: boolean;
  active: boolean;
  coordinatorId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  userId: string;
  adventureId: string;
  adventureTitle: string;
  participantNames: string[];
  participantCount: number;
  date: string; // ISO date string
  status: 'confirmed' | 'pending' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  coordinatorId: string;
  targetRole: 'all' | 'users' | 'coordinators' | 'admins';
  priority: 'low' | 'medium' | 'high';
  startDate: string;
  endDate: string;
  createdAt: string;
  isRead: boolean;
}

export interface UserStats {
  userId: string;
  totalBookings: number;
  totalRevenue: number;
  completedTrips: number;
  rating: number;
  monthsActive: number;
}

export interface CoordinatorStats {
  coordinatorId: string;
  totalAdventures: number;
  totalBookings: number;
  totalRevenue: number;
  activeBookings: number;
  completedTrips: number;
  rating: 0;
}