import { Button } from "@/src/components/ui/Button";
import { DrawnCheck } from "@/src/components/motion/DrawnCheck";

/** Save button with what is going on beside it: unsaved, saving or saved. */
export function SaveBar({ label, type = "button", dirty, saving, saved, disabled, onDiscard, onSave }: {
  label: string;
  type?: "button" | "submit";
  dirty: boolean;
  saving: boolean;
  saved?: boolean;
  disabled: boolean;
  onDiscard: () => void;
  onSave?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line pt-5">
      <Button type={type} onClick={onSave} loading={saving} disabled={disabled}>{saving ? "Saving" : label}</Button>
      {dirty && !saving && (
        <>
          <span className="enter flex items-center gap-2 text-sm font-medium text-accent-text"><span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent" />Not saved yet</span>
          <button type="button" onClick={onDiscard} className="link-draw text-sm font-semibold text-muted hover:text-fg">Undo my changes</button>
        </>
      )}
      {saved && !dirty && <span role="status" className="enter flex items-center gap-2 text-sm font-semibold text-success"><DrawnCheck className="h-5 w-5" />Saved</span>}
    </div>
  );
}
