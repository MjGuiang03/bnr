'use client';

import { useState, useEffect } from 'react';
import {
  Users,
  Search,
  UserPlus,
  Shield,
  Compass,
  X,
  Mail,
  AlertCircle
} from 'lucide-react';
import { getAllUsers, updateUserRole } from '@/lib/db';
import { User, UserRole } from '@/types';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  // New user form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.COORDINATOR);
  const [createError, setCreateError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await getAllUsers();
      setUsers(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    setUpdatingUserId(userId);
    try {
      await updateUserRole(userId, newRole);
      await loadUsers();
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create user');

      if (data.user && typeof window !== 'undefined') {
        const stored = localStorage.getItem('bnr-users');
        const currentUsers: User[] = stored ? JSON.parse(stored) : [];
        if (!currentUsers.some(u => u.id === data.user.id || u.email === data.user.email)) {
          currentUsers.push(data.user);
          localStorage.setItem('bnr-users', JSON.stringify(currentUsers));
        }
      }

      setIsAddUserModalOpen(false);
      setName('');
      setEmail('');
      setPassword('');
      setRole(UserRole.COORDINATOR);
      await loadUsers();
    } catch (err: any) {
      setCreateError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = users.filter((u) => {
    const matchRole = roleFilter === 'All' || u.role === roleFilter;
    const matchSearch =
      !searchTerm ||
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase());
    return matchRole && matchSearch;
  });

  const countAdmins = users.filter((u) => u.role === UserRole.ADMIN).length;
  const countCoords = users.filter((u) => u.role === UserRole.COORDINATOR).length;
  const countUsers = users.filter((u) => u.role === UserRole.USER).length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">User Directory</p>
          <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
            Users & Trail Coordinators
          </h1>
          <p className="text-xs text-[#667068] mt-1">
            Assign coordinator credentials, promote administrators, and manage member accounts.
          </p>
        </div>

        <button
          onClick={() => setIsAddUserModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#183a2b] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#285740] transition-all self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4 text-[#d7dfc8]" />
          <span>Add User or Coordinator</span>
        </button>
      </div>

      {/* ── ROLE STATS STRIP ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          onClick={() => setRoleFilter(UserRole.COORDINATOR)}
          className={`p-4 rounded-2xl border text-left transition-all ${
            roleFilter === UserRole.COORDINATOR
              ? 'bg-[#183a2b] text-white border-[#183a2b]'
              : 'bg-white border-[#183a2b]/10 text-[#183a2b]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold tracking-wider opacity-80">Coordinators</span>
            <Compass className="w-4 h-4 text-[#d7dfc8]" />
          </div>
          <div className="font-display text-2xl font-bold mt-2">{countCoords}</div>
          <div className="text-[11px] opacity-70 mt-0.5">Assigned to lead trail batches</div>
        </button>

        <button
          onClick={() => setRoleFilter(UserRole.USER)}
          className={`p-4 rounded-2xl border text-left transition-all ${
            roleFilter === UserRole.USER
              ? 'bg-[#183a2b] text-white border-[#183a2b]'
              : 'bg-white border-[#183a2b]/10 text-[#183a2b]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold tracking-wider opacity-80">Explorers (Members)</span>
            <Users className="w-4 h-4" />
          </div>
          <div className="font-display text-2xl font-bold mt-2">{countUsers}</div>
          <div className="text-[11px] opacity-70 mt-0.5">Registered joiners & climbers</div>
        </button>

        <button
          onClick={() => setRoleFilter(UserRole.ADMIN)}
          className={`p-4 rounded-2xl border text-left transition-all ${
            roleFilter === UserRole.ADMIN
              ? 'bg-[#183a2b] text-white border-[#183a2b]'
              : 'bg-white border-[#183a2b]/10 text-[#183a2b]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold tracking-wider opacity-80">Administrators</span>
            <Shield className="w-4 h-4 text-amber-400" />
          </div>
          <div className="font-display text-2xl font-bold mt-2">{countAdmins}</div>
          <div className="text-[11px] opacity-70 mt-0.5">Full platform access</div>
        </button>
      </div>

      {/* ── SEARCH & FILTER CONTROLS ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-[#183a2b]/10 shadow-sm">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#667068] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#f4f0e6]/40 border border-[#183a2b]/15 text-xs text-[#183a2b] outline-none focus:border-[#183a2b]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['All', UserRole.COORDINATOR, UserRole.USER, UserRole.ADMIN].map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider transition-all ${
                roleFilter === r
                  ? 'bg-[#183a2b] text-white'
                  : 'bg-white text-[#667068] border border-[#183a2b]/15 hover:bg-gray-50'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* ── USERS TABLE ── */}
      <div className="rounded-[28px] border border-[#183a2b]/10 bg-white overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-20 text-center text-xs text-[#667068]">Loading user directory...</div>
        ) : filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#faf8f5] border-b border-[#183a2b]/10 text-[10px] uppercase font-bold tracking-wider text-[#667068]">
                <tr>
                  <th className="py-4 px-6">User / Coordinator</th>
                  <th className="py-4 px-4">Contact Email</th>
                  <th className="py-4 px-4">Current Role</th>
                  <th className="py-4 px-4">Registered Date</th>
                  <th className="py-4 px-6 text-right">Change Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-[#f4f0e6]/30 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#183a2b] text-white flex items-center justify-center font-bold text-sm shrink-0">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-sm text-[#183a2b]">{u.name}</div>
                          <div className="text-[10px] text-gray-400 font-mono">ID: {u.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-[#183a2b]">
                      <div className="flex items-center gap-1.5 font-medium">
                        <Mail className="w-3.5 h-3.5 text-[#667068]" />
                        <span>{u.email}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          u.role === UserRole.ADMIN
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : u.role === UserRole.COORDINATOR
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role === UserRole.ADMIN && <Shield className="w-3 h-3 text-amber-600" />}
                        {u.role === UserRole.COORDINATOR && <Compass className="w-3 h-3 text-emerald-600" />}
                        <span>{u.role}</span>
                      </span>
                    </td>
                    <td className="py-4 px-4 text-[#667068]">
                      {new Date(u.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <select
                        value={u.role}
                        disabled={updatingUserId === u.id}
                        onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                        className="rounded-lg border border-[#183a2b]/20 bg-white px-2.5 py-1 text-xs font-bold text-[#183a2b] outline-none hover:border-[#183a2b] focus:ring-2 focus:ring-[#183a2b]/10 transition-all cursor-pointer"
                      >
                        <option value={UserRole.USER}>Explorer (USER)</option>
                        <option value={UserRole.COORDINATOR}>COORDINATOR</option>
                        <option value={UserRole.ADMIN}>ADMIN</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-16 text-center text-xs text-[#667068]">
            No users found matching your search.
          </div>
        )}
      </div>

      {/* ── ADD USER MODAL ── */}
      {isAddUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#faf8f5] rounded-[28px] border border-[#183a2b]/15 p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#183a2b]/10 mb-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#183a2b]">Add User / Coordinator</h2>
                <p className="text-xs text-[#667068] mt-0.5">Create a team coordinator or platform user</p>
              </div>
              <button
                onClick={() => setIsAddUserModalOpen(false)}
                className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-600 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-4 text-xs font-manrope">
              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Maria Santos"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="coordinator@bnr.ph"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Initial Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Role Assignment
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                >
                  <option value={UserRole.COORDINATOR}>Trail Coordinator (Leads Treks)</option>
                  <option value={UserRole.USER}>Explorer (Regular Joiner)</option>
                  <option value={UserRole.ADMIN}>Administrator (Full Access)</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-[#183a2b]/10">
                <button
                  type="button"
                  onClick={() => setIsAddUserModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#183a2b]/20 text-[#183a2b] font-bold hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-[#183a2b] text-white font-bold hover:bg-[#285740] shadow-md disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
