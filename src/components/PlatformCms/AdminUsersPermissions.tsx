import React, { useState } from 'react';
import { Check, CheckCircle2, UserPlus, X } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { AdminRole } from '../../types/topgo';

const ROLES: AdminRole[] = ['Super Admin', 'Campaign Reviewer', 'Merchant Ops', 'Analyst'];

const PERMISSION_MATRIX: {
  capability: string;
  superAdmin: boolean;
  reviewer: boolean;
  merchantOps: boolean;
  analyst: boolean;
}[] = [
  { capability: 'Approve, reject & publish campaigns', superAdmin: true, reviewer: true, merchantOps: false, analyst: false },
  { capability: 'Request campaign revisions', superAdmin: true, reviewer: true, merchantOps: true, analyst: false },
  { capability: 'Manage merchant applications & notes', superAdmin: true, reviewer: false, merchantOps: true, analyst: false },
  { capability: 'Create & link merchant accounts', superAdmin: true, reviewer: false, merchantOps: true, analyst: false },
  { capability: 'View campaign & reward analytics', superAdmin: true, reviewer: true, merchantOps: true, analyst: true },
  { capability: 'Edit global reward & score settings', superAdmin: true, reviewer: false, merchantOps: false, analyst: false },
  { capability: 'Invite & manage admin permissions', superAdmin: true, reviewer: false, merchantOps: false, analyst: false },
];

const formatDateShort = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const AdminUsersPermissions: React.FC = () => {
  const { adminUsers, inviteAdminUser, updateAdminRole, toggleAdminStatus } = useTopGo();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AdminRole>('Campaign Reviewer');
  const [region, setRegion] = useState('Phnom Penh HQ');
  const [notice, setNotice] = useState<string | null>(null);

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = inviteAdminUser({ name, email, role, region });
    if (res.ok) {
      setName('');
      setEmail('');
      setRole('Campaign Reviewer');
      setRegion('Phnom Penh HQ');
      setInviteOpen(false);
      setNotice(res.message);
      setTimeout(() => setNotice(null), 3500);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Admin Users & Permissions
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage TopGo Cambodia operations staff, role assignments, and CMS access controls.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setInviteOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap w-fit"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Invite Admin</span>
        </button>
      </div>

      {notice && (
        <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Team Directory */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">Admin Directory</h2>
          <p className="text-xs text-slate-500 mt-0.5">{adminUsers.length} platform staff members</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-5">Admin User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Region</th>
                <th className="py-3 px-4">Last Active</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {adminUsers.map((admin) => (
                <tr key={admin.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-5">
                    <div className="font-semibold text-slate-900">{admin.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{admin.email}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      aria-label={`Role for ${admin.name}`}
                      value={admin.role}
                      onChange={(e) => updateAdminRole(admin.id, e.target.value as AdminRole)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">{admin.region}</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {formatDateShort(admin.lastActive)}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`font-semibold ${
                        admin.status === 'active'
                          ? 'text-emerald-700'
                          : admin.status === 'invited'
                          ? 'text-orange-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {admin.status === 'active'
                        ? 'Active'
                        : admin.status === 'invited'
                        ? 'Invited'
                        : 'Disabled'}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleAdminStatus(admin.id)}
                      className="text-xs font-semibold text-slate-600 hover:text-orange-700"
                    >
                      {admin.status === 'disabled' ? 'Enable' : 'Disable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role Permissions Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">Role Permissions Matrix</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Default access rules enforced across Platform CMS modules
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-5">Capability</th>
                <th className="py-3 px-4 text-center">Super Admin</th>
                <th className="py-3 px-4 text-center">Campaign Reviewer</th>
                <th className="py-3 px-4 text-center">Merchant Ops</th>
                <th className="py-3 px-4 text-center">Analyst</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PERMISSION_MATRIX.map((row) => (
                <tr key={row.capability}>
                  <td className="py-3 px-5 font-medium text-slate-800">{row.capability}</td>
                  {[row.superAdmin, row.reviewer, row.merchantOps, row.analyst].map((allowed, i) => (
                    <td key={i} className="py-3 px-4 text-center">
                      {allowed ? (
                        <Check className="w-4 h-4 text-emerald-600 inline-block" />
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invite Admin Modal */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
          <form
            onSubmit={handleInviteSubmit}
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Invite Admin User</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Send a mock workspace invitation to a TopGo team member.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Dara Sok"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Work Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g., dara.sok@topgo.com.kh"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as AdminRole)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Region / Office</label>
                  <input
                    type="text"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg"
              >
                Send Invitation
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
