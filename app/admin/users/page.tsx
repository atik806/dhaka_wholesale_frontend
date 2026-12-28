"use client";

import Link from "next/link";
import { useState, useCallback, useEffect } from "react";
import { useToast } from "@/src/providers/ToastProvider";
import { KeyRound, Plus, Trash2 } from "lucide-react";
import { DataTable, RowButton, type Column } from "@/src/components/admin/DataTable";
import { Avatar, ErrorMessage, PageTitle, day } from "@/src/components/admin/operations/shared";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { Modal } from "@/src/components/ui/Modal";
import { PasswordInput } from "@/src/components/ui/PasswordInput";
import { StatusBadge } from "@/src/components/admin/StatusBadge";
import { useConfirm } from "@/src/components/admin/ConfirmDialog";
import { validateStrongPassword } from "@/src/lib/password";
import {
  fetchUsers,
  deleteUser,
  createUser,
  type UserProfile,
} from "@/src/lib/admin-api";

const PAGE_SIZE = 20;

export default function AdminUsersPage() {
  const { addToast } = useToast();
  const { confirm, dialog } = useConfirm();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  // Search runs on the server across every account, not just the loaded page.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    fetchUsers({ page, limit: PAGE_SIZE, search: query })
      .then(({ users: rows, meta }) => {
        if (!active) return;
        setUsers(rows);
        setTotal(meta.total);
        setTotalPages(Math.max(1, meta.totalPages));
        setError(null);
      })
      .catch((err) => {
        if (active)
          setError(err instanceof Error ? err.message : "The accounts could not be loaded");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, query, reloadKey]);

  /** Show the result of an action immediately instead of on the next poll. */
  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  const handleDelete = useCallback(
    async (user: UserProfile) => {
      const ok = await confirm(
        `Delete ${user.name}?`,
        `${user.email} will not be able to sign in any more. This cannot be undone.`,
        { confirmLabel: "Delete", danger: true },
      );
      if (!ok) return;
      setActionLoading(user.id);
      try {
        await deleteUser(user.id);
        addToast(`${user.name} deleted`, "success");
        reload();
      } catch (err) {
        addToast(
          err instanceof Error ? err.message : "The account was not deleted",
          "error",
        );
      } finally {
        setActionLoading(null);
      }
    },
    [confirm, addToast, reload],
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const passwordError = validateStrongPassword(form.password);
    if (passwordError) {
      setFormError(passwordError);
      return;
    }
    setFormError("");
    setFormLoading(true);
    try {
      // Without an explicit role the API creates a customer.
      await createUser({ ...form, role: "customer" });
      setShowModal(false);
      setForm({ name: "", email: "", password: "" });
      addToast(`${form.email} can sign in now`, "success");
      reload();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "The account was not created";
      setFormError(msg.includes("Internal server error") ? "The server had a problem. Try again in a minute." : msg);
    } finally {
      setFormLoading(false);
    }
  };

  const actions = (user: UserProfile) => (
    <span className="inline-flex shrink-0 items-center">
      <Link href="/admin/access" title={`Permissions for ${user.name}`} aria-label={`Permissions for ${user.name}`} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors duration-200 hover:bg-surface-3 hover:text-fg"><KeyRound className="h-4 w-4" /></Link>
      <RowButton danger aria-label={`Delete ${user.name}`} disabled={actionLoading === user.id} onClick={() => void handleDelete(user)}><Trash2 className="h-4 w-4" /></RowButton>
    </span>
  );
  const person = (user: UserProfile) => (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={user.name} src={user.avatar_url} muted={user.role === "customer"} />
      <div className="min-w-0">
        <p className="truncate font-semibold text-fg">{user.name}</p>
        <p className="truncate text-[13px] text-muted">{user.email}</p>
      </div>
    </div>
  );

  const columns: Column<UserProfile>[] = [
    { key: "name", label: "Person", render: person },
    { key: "role", label: "Role", render: (user) => <StatusBadge status={user.role} /> },
    { key: "created_at", label: "Joined", render: (user) => <span className="whitespace-nowrap text-muted">{day(user.created_at)}</span> },
    { key: "actions", label: "", end: true, render: actions },
  ];

  return (
    <div>
      {dialog}
      <PageTitle title="Users" description={loading || error ? "Everyone with an account." : `${total.toLocaleString("en-US")} ${total === 1 ? "person has" : "people have"} an account${query.trim() ? " that matches" : ""}.`}>
        <Button onClick={() => { setFormError(""); setShowModal(true); }} className="sheen"><Plus className="h-4 w-4" />Add account</Button>
      </PageTitle>

      <DataTable<UserProfile>
        columns={columns}
        data={users}
        keyExtractor={(u) => u.id}
        searchable
        searchValue={search}
        searchPlaceholder="Search by name or email"
        onSearchChange={setSearch}
        pagination={{ page, totalPages, onPageChange: setPage }}
        loading={loading}
        error={error}
        onRetry={() => { setLoading(true); reload(); }}
        emptyTitle="No accounts yet"
        mobileCard={(user) => (
          <div>
            <div className="flex items-center justify-between gap-2">{person(user)}{actions(user)}</div>
            <div className="mt-2.5 flex items-center gap-3 pl-14 text-[13px] text-muted"><StatusBadge status={user.role} />Joined {day(user.created_at)}</div>
          </div>
        )}
      />

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Add account"
        description="A normal customer login. To let them into the admin, open Staff Access afterwards."
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" form="new-account" loading={formLoading}>{formLoading ? "Creating" : "Create account"}</Button>
          </div>
        }
      >
        <form id="new-account" onSubmit={handleCreate} className="space-y-4">
          <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required autoComplete="off" />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoComplete="off" />
          <PasswordInput label="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} maxLength={100} autoComplete="new-password" hint="8 or more characters, with a capital letter, a small letter, a number and a symbol." />
          <ErrorMessage message={formError} />
        </form>
      </Modal>
    </div>
  );
}
