'use client';

import { TableSkeleton } from '@/frontend/components/skeletons/AdminSkeletons';

import { useState, useEffect } from 'react';
import {
  Users,
  Search,
  UserPlus,
  Shield,
  Compass,
  Mail,
  AlertCircle
} from 'lucide-react';
import Dialog from '@/frontend/components/ui/Dialog';
import { getAllUsers, updateUserRole } from '@/frontend/data/client';
import { User, UserRole } from '@/shared/types';
import { friendlyError, ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
import LoadError from '@/frontend/components/admin/LoadError';

import { adminCreateUserSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { nameChars } from '@/frontend/lib/inputFilters';
export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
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
  const v = useFormValidation(adminCreateUserSchema, { name, email, password, role });
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getAllUsers();
      setUsers(data);
    } catch (e) {
      setLoadError(friendlyError(e, 'We couldn’t load users.'));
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
    if (!v.submit()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json();
      if (!res.ok) throw Object.assign(new Error(data.error || 'Failed to create user'), { status: res.status });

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
      v.reset();
      await loadUsers();
    } catch (err: any) {
      // 400 = a rule the server checked; 409 = the email is taken. Both messages are written for people.
      setCreateError(err?.status === 409 ? err.message : ruleOrFriendlyError(err, 'We couldn’t add this user. Check the details and try again.'));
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
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:py-3 phone:space-y-4">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 phone:contents">
        <div className="phone:hidden">
          <h1 className="font-display text-2xl font-medium text-forest tracking-tight">
            Users & trail coordinators
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Assign coordinator credentials, promote administrators, and manage member accounts.
          </p>
        </div>

        <button
          onClick={() => setIsAddUserModalOpen(true)}
          className="inline-flex items-center fab gap-2 rounded-xl bg-forest px-5 py-2.5 text-xs font-medium text-white hover:bg-forest-light transition-colors self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add <span className="phone:lowercase">User</span><span className="phone:hidden"> or Coordinator</span></span>
        </button>
      </div>

      {loadError && <LoadError message={loadError} onRetry={loadUsers} retrying={loading} />}

      {/* ── ROLE STATS STRIP ── */}
      <div className="snap-row [--snap:44%] grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          onClick={() => setRoleFilter(UserRole.COORDINATOR)}
          className={`p-4 rounded-2xl border text-left transition-colors ${
            roleFilter === UserRole.COORDINATOR
              ? 'bg-forest text-white border-forest'
              : 'bg-white border-forest/10 text-forest'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium opacity-80">Coordinators</span>
            <Compass className="w-4 h-4" />
          </div>
          <div className="font-display text-2xl font-medium mt-2">{countCoords}</div>
          <div className="text-xs opacity-70 mt-0.5">Assigned to lead trail batches</div>
        </button>

        <button
          onClick={() => setRoleFilter(UserRole.USER)}
          className={`p-4 rounded-2xl border text-left transition-colors ${
            roleFilter === UserRole.USER
              ? 'bg-forest text-white border-forest'
              : 'bg-white border-forest/10 text-forest'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium opacity-80">Explorers (Members)</span>
            <Users className="w-4 h-4" />
          </div>
          <div className="font-display text-2xl font-medium mt-2">{countUsers}</div>
          <div className="text-xs opacity-70 mt-0.5">Registered joiners & climbers</div>
        </button>

        <button
          onClick={() => setRoleFilter(UserRole.ADMIN)}
          className={`p-4 rounded-2xl border text-left transition-colors ${
            roleFilter === UserRole.ADMIN
              ? 'bg-forest text-white border-forest'
              : 'bg-white border-forest/10 text-forest'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium opacity-80">Administrators</span>
            <Shield className="w-4 h-4 text-amber-400" />
          </div>
          <div className="font-display text-2xl font-medium mt-2">{countAdmins}</div>
          <div className="text-xs opacity-70 mt-0.5">Full platform access</div>
        </button>
      </div>

      {/* ── SEARCH & FILTER CONTROLS ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-forest/10 phone:flex-col phone:items-stretch phone:gap-3 phone:rounded-none phone:border-0 phone:bg-transparent phone:p-0">
        <div className="relative w-full md:w-80 phone:w-full">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name or email…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-sand/40 border border-forest/15 text-xs text-forest outline-none focus:border-forest"
          />
        </div>

        <div className="chip-row flex flex-wrap gap-1.5">
          {['All', UserRole.COORDINATOR, UserRole.USER, UserRole.ADMIN].map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                roleFilter === r
                  ? 'bg-forest text-white'
                  : 'bg-white text-muted border border-forest/15 hover:bg-gray-50'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* ── USERS TABLE ── */}
      <div className="rounded-2xl border border-forest/10 bg-white overflow-hidden">
        {loading ? (
          <TableSkeleton label="Loading users" columns={['w-32', 'w-40', 'w-20', 'w-24', 'w-24']} headClassName="bg-sand-light border-b border-forest/10" firstColumnAvatar />
        ) : filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="stack-table w-full text-left text-sm">
              <thead className="bg-sand-light border-b border-forest/10 text-sm font-medium text-muted">
                <tr>
                  <th className="py-2.5 px-6">User / Coordinator</th>
                  <th className="py-2.5 px-4">Contact email</th>
                  <th className="py-2.5 px-4">Current role</th>
                  <th className="py-2.5 px-4">Registered date</th>
                  <th className="py-2.5 px-6 text-right">Change role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-sand/30 transition-colors">
                    <td className="py-2.5 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-forest text-white flex items-center justify-center font-medium text-xs shrink-0">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium text-sm text-forest">{u.name}</div>
                          <div className="text-xs text-gray-400 font-mono">ID: {u.id}</div>
                        </div>
                      </div>
                    </td>
                    <td data-label="Email" className="py-2.5 px-4 text-forest">
                      <div className="flex items-center gap-1.5 font-medium">
                        <Mail className="w-3.5 h-3.5 text-muted" />
                        <span>{u.email}</span>
                      </div>
                    </td>
                    <td data-label="Role" className="py-2.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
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
                    <td data-label="Registered" className="py-2.5 px-4 text-muted">
                      {new Date(u.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td data-label="Change role" className="py-2.5 px-6 text-right">
                      <select
                        value={u.role}
                        disabled={updatingUserId === u.id}
                        onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                        className="rounded-lg border border-forest/20 bg-white px-2.5 py-1 text-xs font-medium text-forest outline-none hover:border-forest focus:ring-2 focus:ring-forest/10 transition-colors cursor-pointer"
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
          <div className="py-10 text-center text-xs text-muted">
            No users found matching your search.
          </div>
        )}
      </div>

      {/* ── ADD USER MODAL ── */}
      <Dialog
        open={isAddUserModalOpen}
        onClose={() => setIsAddUserModalOpen(false)}
        title="Add user or coordinator"
        dismissible={false}
      >
            {createError && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-600 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreateUser} noValidate className="space-y-4 text-xs font-manrope">
              <div>
                <label className="block font-medium text-forest mb-1">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Maria Santos"
                  value={name}
                  maxLength={80}
                  {...v.field('name')}
                  onChange={(e) => setName(nameChars(e.target.value))}
                  className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
                />
                <FieldError {...v.errorProps('name')} />
              </div>

              <div>
                <label className="block font-medium text-forest mb-1">
                  Email address
                </label>
                <input
                  type="email"
                  autoComplete="off"
                  autoCapitalize="none"
                  required
                  placeholder="coordinator@bnr.ph"
                  value={email}
                  maxLength={254}
                  {...v.field('email')}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
                />
                <FieldError {...v.errorProps('email')} />
              </div>

              <div>
                <label className="block font-medium text-forest mb-1">
                  Initial password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  maxLength={72}
                  {...v.field('password')}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
                />
                <FieldError {...v.errorProps('password')} />
              </div>

              <div>
                <label className="block font-medium text-forest mb-1">
                  Role assignment
                </label>
                <select
                  value={role}
                  {...v.field('role')}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
                >
                  <option value={UserRole.COORDINATOR}>Trail Coordinator (Leads Treks)</option>
                  <option value={UserRole.USER}>Explorer (Regular Joiner)</option>
                  <option value={UserRole.ADMIN}>Administrator (Full Access)</option>
                </select>
                <FieldError {...v.errorProps('role')} />
              </div>

              <div className="sheet-actions flex justify-end gap-3 pt-6 border-t border-forest/10">
                <button
                  type="button"
                  onClick={() => setIsAddUserModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-forest/20 text-forest font-medium hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-forest text-white font-medium hover:bg-forest-light disabled:opacity-50"
                >
                  {submitting ? 'Creating…' : 'Create account'}
                </button>
              </div>
            </form>
      </Dialog>
    </main>
  );
}
