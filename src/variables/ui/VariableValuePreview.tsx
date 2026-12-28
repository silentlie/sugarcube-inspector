import { useMemo } from "react";
import type { VariableLocation, VariableSnapshot } from "../location";
import { useVariable } from "./useVariableWatch";
import { TypeSyntax, ValueSyntax } from "./valueSyntax";

export function snapshotType(current: VariableSnapshot): string {
  return current.kind === "value" ? current.type :
    current.kind === "accessor" ? current.accessor : current.kind;
}

function snapshotPreview(current: VariableSnapshot): string {
  return current.kind === "value" ? current.preview :
    current.kind === "accessor" ? `[${current.accessor}]` : "[Missing]";
}

/** Reuse the same type presentation in every hover popup. */
export function VariableTypePreview({ current }: { current: VariableSnapshot }) {
  return <TypeSyntax type={snapshotType(current)} />;
}

/** Syntax-highlight the value; the type is available in its popup. */
export function VariableValuePreview({ current }: { current: VariableSnapshot }) {
  const type = snapshotType(current);
  const preview = snapshotPreview(current);
  return (
    <span title={preview} className="ml-auto max-w-[45%] min-w-0 truncate text-right font-mono text-[12px]">
      <ValueSyntax type={type} preview={preview} />
    </span>
  );
}

export function MapKeyPreview({ location }: {
  location: Extract<VariableLocation, {kind:"map"}>;
}) {
  const keyLocation = useMemo(() => ({ ...location, part: "key" as const }), [location]);
  const key = useVariable(keyLocation);
  const preview = snapshotPreview(key);
  return <span title={preview} className="block min-w-0 truncate font-mono text-[12px]">
    <ValueSyntax type={snapshotType(key)} preview={preview} />
  </span>;
}
