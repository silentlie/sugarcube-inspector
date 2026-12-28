import { Check, X } from "lucide-react";
import { useId, useState } from "react";
import { formatFavoritePath, type FavoritePath, type Primitive, type VariableLocation } from "../location";
import { variableEdits } from "../edits";
import { variableLocks } from "../locks";

export function PrimitiveVariableEditor({ name, path, location, original, close, lockId, expanded = false }: {
  name: string;
  path: FavoritePath;
  location: Extract<VariableLocation, { kind: "property" }>;
  original: Primitive;
  close: () => void;
  lockId?: number;
  expanded?: boolean;
}) {
  const [draft, setDraft] = useState(() => Object.is(original, -0) ? "-0" : String(original));
  const [error, setError] = useState("");
  const id = useId();
  const fieldProps = { "aria-invalid": Boolean(error), "aria-describedby": `${id}-help${error ? ` ${id}-error` : ""}` };

  function save() {
    const next = typeof original === "number" ? Number(draft)
      : typeof original === "boolean" ? draft === "true" : draft;
    if (typeof next === "number" && (!draft.trim() || !Number.isFinite(next))) {
      setError("Enter a finite number.");
      return;
    }

    const failure = lockId === undefined ? variableEdits.save(path, location, original, next)
      : variableLocks.update(lockId, location, original, next);
    if (failure) setError(failure);
    else close();
  }

  const inputLabel = `New value for ${name}`;
  const inputClass = "col-span-2 w-full min-w-0 rounded border border-current px-2 py-1";
  const buttonClass = "flex min-h-7 cursor-pointer items-center justify-center gap-1 rounded border border-current px-2 py-1";
  return <form className="order-last my-1 grid min-w-0 basis-full grid-cols-2 gap-2 rounded border border-current p-2"
    onClick={(event) => event.stopPropagation()}
    onKeyDown={(event) => {
      event.stopPropagation();
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    }} onSubmit={(event) => {
      event.preventDefault();
      save();
    }}>
      <p className="col-span-2 font-mono text-sm wrap-anywhere">{formatFavoritePath(path)}</p>
      {typeof original === "boolean" ? <select autoFocus aria-label={inputLabel} {...fieldProps} className={inputClass}
        value={draft} onChange={(event) => setDraft(event.target.value)}>
        <option value="false">false</option>
        <option value="true">true</option>
      </select> : typeof original === "string" ? <textarea autoFocus aria-label={inputLabel} {...fieldProps}
        className={`${inputClass} ${expanded ? "min-h-40 resize-y" : "resize-none"}`} rows={expanded ? 8 : 1} value={draft} onChange={(event) => setDraft(event.target.value)} />
        : <input autoFocus aria-label={inputLabel} {...fieldProps} className={inputClass}
        value={draft} onChange={(event) => setDraft(event.target.value)} />}
      <button type="submit" className={buttonClass} aria-label="Save value" title="Save value">
        <Check size={14} aria-hidden="true" />Save
      </button>
      <button type="button" className={buttonClass} aria-label="Cancel editing" title="Cancel editing" onClick={close}>
        <X size={14} aria-hidden="true" />Cancel
      </button>
      {error && <p id={`${id}-error`} role="alert" className="col-span-2 text-sm wrap-anywhere">{error}</p>}
      <p id={`${id}-help`} className="col-span-2 text-xs wrap-anywhere">{lockId === undefined
        ? "Live edit only; a save in this passage may reload the earlier value."
        : "Updates the locked value for this page session. Locked edits are outside Undo/Redo."}</p>
  </form>;
}
