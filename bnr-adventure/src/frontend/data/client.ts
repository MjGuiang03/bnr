// Data helpers for pages and components. Which storage they use is decided by
// NEXT_PUBLIC_USE_DATABASE (see src/shared/config/features.ts):
//   false → src/shared/localStore/index.ts  (browser storage, the original behaviour)
//   true  → src/frontend/data/rpc.ts (calls /api/rpc, which reads and writes Neon Postgres)
import { USE_DATABASE } from '@/shared/config/features';
import * as remote from '@/frontend/data/rpc';
import * as local from '@/shared/localStore';

export { USE_DATABASE };
export { RpcError, setCurrentUser, getCurrentUser, logout } from '@/frontend/data/rpc';

const impl: typeof remote = USE_DATABASE ? remote : (local as unknown as typeof remote);

export const { getAllAdventures, getAdventureById, createAdventure, updateAdventure, deleteAdventure, getAllUsers, getUserById, updateUser, updateUserRole, getBookingById, getAllBookings, getBookingsByUser, updateBookingStatus, upsertBookingLocal, createAnnouncement, getAllAnnouncements, deleteAnnouncement, getUserStats, getAllPaymentReceipts, getPaymentReceiptById, getPaymentReceiptsByBookingId, createPaymentReceipt, updatePaymentReceiptStatus, getAllDepartureBatches, getDepartureBatchById, getDepartureBatchesByAdventure, createDepartureBatch, updateDepartureBatch, deleteDepartureBatch, getAllNotifications, markNotificationAsRead, markAllNotificationsAsRead, getUnreadNotificationCount, updateNotificationPrefs, createPushSubscription, deletePushSubscription, getAllWaivers, getWaiverByBookingId, submitWaiver, toggleBookingCheckIn, getSavedAdventureIds, toggleSavedAdventure, getAllReviews, createReview, getAllAuditLogs, createAuditLog, getSystemConfig, updateSystemConfig, getAllSupportTickets, createSupportTicket, resolveSupportTicket, getAllVideos, createVideo, updateVideo, deleteVideo } = impl;
