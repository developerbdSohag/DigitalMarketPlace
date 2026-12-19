"use client";

import React, { useEffect, useState, useCallback } from "react";
import { ShieldBan, ShieldCheck, Search } from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/ui/Badge";
import { apiRequest } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { UserProfile, UserRole } from "@/types";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter !== "all") params.set("role", roleFilter);
      if (q.trim()) params.set("q", q.trim());
      const res = await apiRequest<{ data: UserProfile[] }>(
        `/api/v1/users/admin/all?${params.toString()}`
      );
      setUsers(res.data || []);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [roleFilter, q]);

  useEffect(() => {
    const t = setTimeout(loadUsers, 200);
    return () => clearTimeout(t);
  }, [loadUsers]);

  const handleRoleChange = async (userId: string, role: UserRole) => {
    try {
      await apiRequest(`/api/v1/users/admin/${userId}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      toast.success(`Role updated to ${role}.`);
      loadUsers();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleToggleStatus = async (u: UserProfile) => {
    const nextStatus = u.status === "blocked" ? "active" : "blocked";
    const confirm = await Swal.fire({
      title: nextStatus === "blocked" ? `Block ${u.name}?` : `Unblock ${u.name}?`,
      text:
        nextStatus === "blocked"
          ? "Blocked users immediately lose access to purchasing, selling, and dashboard routes."
          : "This restores account access immediately.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: nextStatus === "blocked" ? "#b91c1c" : "#047857",
      confirmButtonText: nextStatus === "blocked" ? "Block User" : "Unblock",
    });
    if (!confirm.isConfirmed) return;
    try {
      await apiRequest(`/api/v1/users/admin/${u.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      toast.success(nextStatus === "blocked" ? "User blocked." : "User unblocked.");
      loadUsers();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      role="admin"
      title="User Management"
      subtitle="Manage roles, suspend violating accounts, and safeguard active admins."
    >
      <div className="mb-5 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-subtle" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name or email..."
            className="h-10 w-full rounded-xl border border-line-strong bg-surface pr-3 pl-9 text-xs focus:border-accent focus:outline-none"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-10 rounded-xl border border-line-strong bg-surface px-3 text-xs font-medium text-ink"
        >
          <option value="all">All Roles</option>
          <option value="buyer">Buyers</option>
          <option value="seller">Sellers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-b border-line bg-surface-subtle/60 text-ink-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">User</th>
                <th className="px-5 py-3.5 font-semibold">Email</th>
                <th className="px-5 py-3.5 font-semibold">Role</th>
                <th className="px-5 py-3.5 font-semibold">Account Status</th>
                <th className="px-5 py-3.5 font-semibold">Joined</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-ink-muted">
                    Loading users...
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-canvas/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={
                            u.photoURL ||
                            u.image ||
                            `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=0F172A&color=fff`
                          }
                          alt={u.name}
                          className="h-8 w-8 rounded-full object-cover"
                        />
                        <span className="font-semibold text-ink">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-ink-muted">{u.email}</td>
                    <td className="px-5 py-3.5">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                        className="h-8 rounded-lg border border-line-strong bg-canvas px-2 text-xs font-medium capitalize text-ink"
                      >
                        <option value="buyer">buyer</option>
                        <option value="seller">seller</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="px-5 py-3.5 text-ink-muted">{formatDate(u.createdAt)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(u)}
                        className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                          u.status === "blocked"
                            ? "border-emerald-200 bg-success-soft text-success hover:bg-emerald-100"
                            : "border-red-200 bg-danger-soft text-danger hover:bg-red-100"
                        }`}
                      >
                        {u.status === "blocked" ? (
                          <>
                            <ShieldCheck size={13} /> Unblock
                          </>
                        ) : (
                          <>
                            <ShieldBan size={13} /> Block
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
