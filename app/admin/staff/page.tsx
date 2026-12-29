"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2, UserCheck, UserX } from "lucide-react";
import { DataTable, RowButton, type Column } from "@/src/components/admin/DataTable";
import { Avatar, ErrorMessage, Field, PageTitle, Segmented, SidePanel, day, inputClass, pillSelect } from "@/src/components/admin/operations/shared";
import { Stats } from "@/src/components/admin/StatsCard";
import { StatusBadge } from "@/src/components/admin/StatusBadge";
import { Button } from "@/src/components/ui/Button";
import { useConfirm } from "@/src/components/admin/ConfirmDialog";
import { useToast } from "@/src/providers/ToastProvider";
import {
  createStaff,
  deleteStaff,
  fetchAllStaff,
  updateStaff,
  type StaffMember,
  type StaffPayload,
  type StaffStatus,
} from "@/src/lib/admin-api";

const DEFAULT_DEPARTMENTS = [
  "Management",
  "Sales",
  "Operations",
  "Inventory",
  "Customer Support",
  "Finance",
];

type StaffForm = {
  name: string;
  email: string;
  phone: string;
  job_title: string;
  department: string;
  status: StaffStatus;
  avatar_url: string;
  joined_at: string;
};

function emptyForm(): StaffForm {
  return {
    name: "",
    email: "",
    phone: "",
    job_title: "",
    department: "Sales",
    status: "active",
    avatar_url: "",
    joined_at: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }),
  };
}

export default function AdminStaffPage() {
  const { addToast } = useToast();
  const { confirm, dialog } = useConfirm();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState<"all" | StaffStatus>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [form, setForm] = useState<StaffForm>(emptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  // State is only set after the request settles, so this is safe to start
  // from an effect. Callers that want a spinner set `loading` first.
  const loadStaff = useCallback(async () => {
    try {
      const result = await fetchAllStaff();
      setStaff(result);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The staff list could not be loaded");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const first = window.setTimeout(() => void loadStaff(), 0);
    const poll = window.setInterval(() => void loadStaff(), 30_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(poll);
    };
  }, [loadStaff]);

  const departments = useMemo(
    () =>
      Array.from(
        new Set([
          ...DEFAULT_DEPARTMENTS,
          ...staff.map((member) => member.department),
        ]),
      ).sort(),
    [staff],
  );

  const filteredStaff = useMemo(() => {
    const query = search.trim().toLowerCase();
    return staff.filter((member) => {
      const matchesSearch =
        !query ||
        [
          member.name,
          member.email,
          member.job_title,
          member.department,
          member.phone || "",
        ].some((value) => value.toLowerCase().includes(query));
      return (
        matchesSearch &&
        (department === "all" || member.department === department) &&
        (status === "all" || member.status === status)
      );
    });
  }, [department, search, staff, status]);

  const totalPages = Math.max(1, Math.ceil(filteredStaff.length / 10));
  const currentPage = Math.min(page, totalPages);
  const visibleStaff = filteredStaff.slice(
    (currentPage - 1) * 10,
    currentPage * 10,
  );

  const summary = useMemo(
    () => ({
      total: staff.length,
      active: staff.filter((member) => member.status === "active").length,
      onLeave: staff.filter((member) => member.status === "on_leave").length,
      departments: new Set(staff.map((member) => member.department)).size,
    }),
    [staff],
  );

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (member: StaffMember) => {
    setEditing(member);
    setForm({
      name: member.name,
      email: member.email,
      phone: member.phone || "",
      job_title: member.job_title,
      department: member.department,
      status: member.status,
      avatar_url: member.avatar_url || "",
      joined_at: member.joined_at,
    });
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setFormError("");
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    const payload: StaffPayload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim() || null,
      job_title: form.job_title.trim(),
      department: form.department.trim(),
      status: form.status,
      avatar_url: form.avatar_url.trim() || null,
      joined_at: form.joined_at,
    };

    try {
      if (editing) {
        await updateStaff(editing.id, payload);
        addToast("Changes saved", "success");
      } else {
        await createStaff(payload);
        addToast(`${payload.name} added`, "success");
      }
      setModalOpen(false);
      await loadStaff();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "This was not saved. Try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (member: StaffMember) => {
    const accepted = await confirm(
      `Remove ${member.name}?`,
      "Their details leave the staff list. This cannot be undone.",
      { confirmLabel: "Remove", danger: true },
    );
    if (!accepted) return;
    setActionId(member.id);
    try {
      await deleteStaff(member.id);
      setStaff((current) => current.filter((item) => item.id !== member.id));
      addToast(`${member.name} removed`, "success");
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "This person was not removed",
        "error",
      );
    } finally {
      setActionId(null);
    }
  };

  const handleStatusToggle = async (member: StaffMember) => {
    const nextStatus: StaffStatus =
      member.status === "active" ? "inactive" : "active";
    setActionId(member.id);
    try {
      const updated = await updateStaff(member.id, { status: nextStatus });
      setStaff((current) =>
        current.map((item) => (item.id === member.id ? updated : item)),
      );
      addToast(`${member.name} is ${nextStatus} now`, "success");
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "The status was not changed",
        "error",
      );
    } finally {
      setActionId(null);
    }
  };

  const person = (member: StaffMember) => (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={member.name} src={member.avatar_url} muted={member.status !== "active"} />
      <div className="min-w-0">
        <p className="truncate font-semibold text-fg">{member.name}</p>
        <p className="truncate text-[13px] text-muted">{member.email}</p>
      </div>
    </div>
  );
  const actions = (member: StaffMember) => {
    const active = member.status === "active";
    const Icon = active ? UserX : UserCheck;
    return (
      <span className="inline-flex shrink-0">
        <RowButton aria-label={`Edit ${member.name}`} disabled={actionId === member.id} onClick={() => openEdit(member)}><Pencil className="h-4 w-4" /></RowButton>
        <RowButton aria-label={`Mark ${member.name} ${active ? "inactive" : "active"}`} disabled={actionId === member.id} onClick={() => void handleStatusToggle(member)}><Icon className="h-4 w-4" /></RowButton>
        <RowButton danger aria-label={`Remove ${member.name}`} disabled={actionId === member.id} onClick={() => void handleDelete(member)}><Trash2 className="h-4 w-4" /></RowButton>
      </span>
    );
  };
  const columns: Column<StaffMember>[] = [
    { key: "name", label: "Person", render: person },
    { key: "role", label: "Job", render: (member) => <><p className="font-medium text-fg">{member.job_title}</p><p className="text-[13px] text-muted">{member.department}</p></> },
    { key: "phone", label: "Phone", render: (member) => member.phone ? <a href={`tel:${member.phone}`} className="tabular whitespace-nowrap text-link hover:underline">{member.phone}</a> : <span className="text-muted">None</span> },
    { key: "joined_at", label: "Joined", render: (member) => <span className="whitespace-nowrap text-muted">{day(member.joined_at)}</span> },
    { key: "status", label: "Status", render: (member) => <StatusBadge status={member.status} /> },
    { key: "actions", label: "", end: true, render: actions },
  ];
  // Don't present 0 as a real count while nothing has loaded.
  const count = (value: number) => (loading || (error && staff.length === 0) ? null : value);
  const set = (field: keyof StaffForm) => (event: { target: { value: string } }) => setForm({ ...form, [field]: event.target.value });

  return (
    <div>
      {dialog}
      <PageTitle title="Staff" description="Who works here and how to reach them. Admin logins are set in Staff Access.">
        <Button onClick={openCreate} className="sheen"><Plus className="h-4 w-4" />Add staff member</Button>
      </PageTitle>

      <Stats
        className="mb-6"
        items={[
          { label: "Total staff", value: count(summary.total) },
          { label: "Active", value: count(summary.active) },
          { label: "On leave", value: count(summary.onLeave), tone: "waiting" },
          { label: "Departments", value: count(summary.departments) },
        ]}
      />

      <DataTable<StaffMember>
        columns={columns}
        data={visibleStaff}
        keyExtractor={(member) => member.id}
        onRowClick={openEdit}
        searchable
        searchValue={search}
        searchPlaceholder="Search staff"
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        tools={
          <div className="flex min-w-0 flex-wrap gap-2 max-sm:w-full max-sm:*:flex-1">
            <select value={department} onChange={(event) => { setDepartment(event.target.value); setPage(1); }} aria-label="Filter by department" className={pillSelect}>
              <option value="all">All departments</option>
              {departments.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <select value={status} onChange={(event) => { setStatus(event.target.value as "all" | StaffStatus); setPage(1); }} aria-label="Filter by status" className={pillSelect}>
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="on_leave">On leave</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        }
        pagination={{ page: currentPage, totalPages, onPageChange: setPage }}
        loading={loading}
        error={error}
        onRetry={loadStaff}
        emptyTitle={staff.length === 0 ? "No staff yet" : "No match"}
        emptyText={staff.length === 0 ? "Add the first person with the button above." : "Try another department or status."}
        mobileCard={(member) => (
          <div>
            <div className="flex items-start justify-between gap-2">{person(member)}<StatusBadge status={member.status} className="mt-1" /></div>
            <p className="mt-2.5 text-sm text-fg">{member.job_title}<span className="text-muted">, {member.department}</span></p>
            <div className="mt-1 flex items-center justify-between gap-2">
              {member.phone ? <a href={`tel:${member.phone}`} onClick={(event) => event.stopPropagation()} className="tabular text-sm text-link">{member.phone}</a> : <span className="text-sm text-muted">No phone</span>}
              {actions(member)}
            </div>
          </div>
        )}
      />

      <SidePanel open={modalOpen} onClose={closeModal} title={editing ? editing.name : "Add staff member"} description={editing ? "Change their details here." : "This adds them to the list. It does not create a login."}>
        <form onSubmit={handleSubmit} className="space-y-5">
          <Field label="Full name">
            <input required maxLength={100} value={form.name} onChange={set("name")} className={inputClass} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Email">
              <input required type="email" maxLength={254} value={form.email} onChange={set("email")} className={inputClass} />
            </Field>
            <Field label="Phone, optional">
              <input type="tel" maxLength={30} value={form.phone} onChange={set("phone")} placeholder="01XXXXXXXXX" className={inputClass} />
            </Field>
            <Field label="Job title">
              <input required maxLength={100} value={form.job_title} onChange={set("job_title")} placeholder="Sales Manager" className={inputClass} />
            </Field>
            <Field label="Department">
              <input required list="staff-departments" maxLength={100} value={form.department} onChange={set("department")} className={inputClass} />
            </Field>
            <Field label="Start date">
              <input required type="date" value={form.joined_at} onChange={set("joined_at")} className={inputClass} />
            </Field>
          </div>
          <datalist id="staff-departments">{departments.map((item) => <option key={item} value={item} />)}</datalist>
          <div className="space-y-1.5">
            <p className="text-[13px] font-semibold text-fg">Status</p>
            <Segmented label="Status" value={form.status} onChange={(value: StaffStatus) => setForm({ ...form, status: value })} options={[{ value: "active", label: "Active" }, { value: "on_leave", label: "On leave" }, { value: "inactive", label: "Inactive" }]} className="w-fit" />
          </div>
          <Field label="Link to a photo, optional">
            <input type="url" maxLength={2048} value={form.avatar_url} onChange={set("avatar_url")} placeholder="https://" className={inputClass} />
          </Field>
          <ErrorMessage message={formError} />
          <div className="flex justify-end gap-3 border-t border-line pt-5">
            <Button type="button" variant="outline" onClick={closeModal} disabled={saving}>Cancel</Button>
            <Button type="submit" loading={saving}>{saving ? "Saving" : editing ? "Save changes" : "Add to staff"}</Button>
          </div>
        </form>
      </SidePanel>
    </div>
  );
}
