"use client";
import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { opsSave, type AccessRecord } from "@/src/lib/operations-api";
import { fetchAllStaff } from "@/src/lib/admin-api";
import { cn } from "@/src/lib/utils";
import { useConfirm } from "@/src/components/admin/ConfirmDialog";
import {
  useOpsList,
  PageTitle,
  Panel,
  SidePanel,
  SearchBox,
  CheckTile,
  Avatar,
  Row,
  Rows,
  Field,
  Pager,
  ListState,
  ErrorMessage,
  inputClass,
  buttonClass,
  secondaryClass,
  labelFor,
} from "./shared";
const groups = [
  ["owner", "Everything, including who gets access"],
  ["orders", "Reviews orders and books couriers"],
  ["inventory", "Products, stock and costs"],
  ["support", "Finds customers, writes notes, opens returns"],
  ["finance", "Refunds and business reports"],
];
export function AccessPage() {
  const [page, setPage] = useState(1),
    [search, setSearch] = useState(""),
    [selected, setSelected] = useState<AccessRecord | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const list = useOpsList<AccessRecord>("access", { page, search });
  const { data: staff } = useSWR("staff-directory-access", fetchAllStaff);
  const { confirm, dialog } = useConfirm();
  return (
    <>
      {dialog}
      <PageTitle
        title="Staff access"
        description="Who can sign in to this admin, and what they can touch."
      >
        <Link href="/admin/users" className={secondaryClass}>Create a login account</Link>
      </PageTitle>
      <Panel>
        <SearchBox
          label="Search accounts"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          className="max-w-md"
        />
        <ListState
          loading={list.loading}
          error={list.error}
          onRetry={list.refresh}
          empty={!list.data.length}
          drawing="search"
          emptyTitle="No accounts found"
        />
        {!list.loading && list.data.length > 0 && (
          <Rows>
            {list.data.map((u, i) => {
              const access = u.admin_access?.enabled ? u.admin_access.groups : [];
              return (
                <Row key={u.id} index={i}>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                    <Avatar name={u.name} muted={!access.length} />
                    <div className="min-w-0 flex-1 basis-40">
                      <p className="text-[15px] font-semibold text-fg">{u.name}</p>
                      <p className="truncate text-sm text-muted">{u.email}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {access.map((g) => <span key={g} className={cn("rounded-full px-3 py-1 text-[13px] font-semibold", g === "owner" ? "bg-accent-soft text-accent-text" : "bg-surface-3 text-fg")}>{labelFor(g)}</span>)}
                      {!access.length && <span className="text-sm text-muted">No admin access</span>}
                    </div>
                    <button
                      type="button"
                      className={secondaryClass}
                      onClick={() => {
                        setSelected(u);
                        setError("");
                      }}
                    >
                      Manage access
                    </button>
                  </div>
                </Row>
              );
            })}
          </Rows>
        )}
        <Pager meta={list.meta} onPage={setPage} />
      </Panel>
      <SidePanel open={selected !== null} title={selected?.name} description={selected?.email} onClose={() => !busy && setSelected(null)}>
        {selected && (
          <>
            <ErrorMessage message={error} />
            <form
              key={selected.id}
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const payload = {
                  version: selected.admin_access?.version ?? 0,
                  staff_id: f.get("staff_id") || null,
                  enabled: f.has("enabled"),
                  groups: f.getAll("groups"),
                };
                if (
                  !(await confirm(
                    "Change this access?",
payload.enabled ? `${selected.name} gets: ${payload.groups.map((g) => labelFor(String(g))).join(", ") || "nothing"}.` : `${selected.name} will not be able to open the admin.`,
                    {
                      confirmLabel: "Save access",
                      danger:
                        !payload.enabled || payload.groups.includes("owner"),
                    },
                  ))
                )
                  return;
                setBusy(true);
                setError("");
                try {
                  await opsSave("access/" + selected.id, payload, "PATCH");
                  list.refresh();
                  setSelected(null);
                  window.dispatchEvent(new Event("admin-access-changed"));
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <CheckTile name="enabled" label="Can open the admin" description="Turn this off to lock the account out at once." defaultChecked={selected.admin_access?.enabled ?? true} />
              <Field label="Linked staff directory record">
                <select
                  name="staff_id"
                  className={inputClass}
                  defaultValue={selected.admin_access?.staff_id ?? ""}
                >
                  <option value="">No staff record linked</option>
                  {staff?.map((s) => (
                    <option value={s.id} key={s.id}>
                      {s.name} · {s.job_title}
                    </option>
                  ))}
                </select>
              </Field>
              <fieldset className="space-y-2.5">
                <legend className="mb-3 text-sm font-semibold">
                  What this person can do
                </legend>
                {groups.map(([value, description]) => (
                  <CheckTile key={value} name="groups" value={value} label={labelFor(value)} description={description} defaultChecked={selected.admin_access?.groups.includes(value)} />
                ))}
              </fieldset>
              <p className="text-sm text-muted">The shop always keeps at least one owner.</p>
              <button className={buttonClass} disabled={busy}>
                Save access
              </button>
            </form>
          </>
        )}
      </SidePanel>
    </>
  );
}
