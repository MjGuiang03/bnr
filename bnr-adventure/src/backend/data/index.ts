// Server-side data functions for API routes. NEXT_PUBLIC_USE_DATABASE (src/shared/config/features.ts) picks:
//   true  → src/backend/data/prisma/ (Neon Postgres)
//   false → src/shared/localStore/index.ts running on the server (in-memory, resets on restart)
import { USE_DATABASE } from '@/shared/config/features';
import * as prismaImpl from '@/backend/data/prisma';
import * as local from '@/shared/localStore';
import { hashPassword } from '@/backend/auth/password';
import type { UserRole } from '@/shared/types';

// Adapters so the in-memory store offers the same functions as the database.
const localExtras = {
  /** Includes the password (hash, or plain text for the old built-in demo accounts). */
  async getUserForLogin(email: string) {
    const users = await local.getAllUsers();
    return (users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase()) as any) || null;
  },
  async getNotificationById(id: string) {
    return ((await local.getAllNotifications()).find((n) => n.id === id) as any) || null;
  },
  async createUser(name: string, email: string, password: string, phone?: string, emergencyContact?: string, role?: UserRole) {
    const user = await local.createUser(name, email, await hashPassword(password), phone, emergencyContact);
    if (role && role !== user.role) {
      await local.updateUserRole(user.id, role);
      user.role = role;
    }
    const { password: _pw, ...safe } = user;
    return safe as typeof user;
  },
};

const impl: typeof prismaImpl = USE_DATABASE
  ? prismaImpl
  : ({ ...(local as any), ...localExtras } as unknown as typeof prismaImpl);

export const { getUserForLogin, getNotificationById, createUser, getAllAdventures, getAdventureById, createAdventure, updateAdventure, deleteAdventure, getAllUsers, getUserById, getUserByEmail, updateUser, updateUserRole, createBooking, getBookingById, getAllBookings, getBookingsByUser, updateBookingStatus, createAnnouncement, getAllAnnouncements, deleteAnnouncement, getUserStats, getAllPaymentReceipts, getPaymentReceiptById, getPaymentReceiptsByBookingId, createPaymentReceipt, updatePaymentReceiptStatus, getAllDepartureBatches, getDepartureBatchById, getDepartureBatchesByAdventure, createDepartureBatch, updateDepartureBatch, deleteDepartureBatch, getAllNotifications, createNotification, markNotificationAsRead, markAllNotificationsAsRead, getUnreadNotificationCount, updateNotificationPrefs, createPushSubscription, deletePushSubscription, getAllWaivers, getWaiverByBookingId, submitWaiver, toggleBookingCheckIn, getSavedAdventureIds, toggleSavedAdventure, getAllReviews, createReview, getAllAuditLogs, createAuditLog, getSystemConfig, updateSystemConfig, getAllSupportTickets, createSupportTicket, resolveSupportTicket, getAllVideos, createVideo, updateVideo, deleteVideo } = impl;
