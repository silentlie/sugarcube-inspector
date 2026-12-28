import Trigger, { type TriggerRef } from "@rc-component/trigger";
import { theme } from "antd";
import { type ReactElement, useId, useRef, useState } from "react";
import { isEditablePrimitive, type FavoritePath, type VariableSnapshot } from "../location";
import VariableDetails from "./VariableDetails";
import { VariableTypePreview } from "./VariableValuePreview";

/** One hover/focus interaction for primitive details and type-only previews. */
export default function VariablePopup({ children, current, path, disabled = false }: {
  children: ReactElement;
  current: VariableSnapshot;
  path?: FavoritePath;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [inputMode, setInputMode] = useState<"mouse" | "keyboard">("keyboard");
  const triggerRef = useRef<TriggerRef>(null);
  const suppressedRef = useRef(false);
  const restoringFocusRef = useRef(false);
  const focusRequestedRef = useRef(false);
  const id = useId();
  const { token } = theme.useToken();
  const details = path && current.kind === "value" && isEditablePrimitive(current.value);

  function close() {
    suppressedRef.current = true;
    setOpen(false);
    restoringFocusRef.current = true;
    const reference = triggerRef.current?.nativeElement;
    (reference?.querySelector<HTMLElement>("[tabindex], button") ?? reference)?.focus();
    restoringFocusRef.current = false;
  }


  return <Trigger ref={triggerRef} action={["hover", "focus"]}
    hideAction={inputMode === "mouse" ? ["hover", "click"] : ["focus", "click"]}
    alignPoint mouseEnterDelay={0.3} mouseLeaveDelay={0.2} focusDelay={0.3} blurDelay={0.2}
    popupVisible={open && !disabled} autoDestroy prefixCls="inspector-variable-popup"
    getPopupContainer={(trigger) => trigger.closest("aside") ?? trigger.ownerDocument.body}
    popupAlign={{ points: ["tl", "tl"], offset: [12, 12], overflow: { adjustX: true, adjustY: true, shiftX: true, shiftY: true } }}
    popupStyle={{ zIndex: 1100, background: token.colorBgElevated, color: token.colorText,
      border: `1px solid ${token.colorBorder}`, borderRadius: token.borderRadius, boxShadow: token.boxShadowSecondary }}
    onOpenChange={(next) => {
      if (next) {
        if (!suppressedRef.current) setOpen(true);
      } else if (inputMode === "mouse") setOpen(false);
      else {
        const popup = triggerRef.current?.popupElement;
        const root = popup?.getRootNode() as Document | ShadowRoot | undefined;
        const focused = root?.activeElement ?? null;
        if (!popup?.contains(focused) && !triggerRef.current?.nativeElement.contains(focused)) setOpen(false);
      }
    }}
    afterOpenChange={(visible) => {
      if (visible && focusRequestedRef.current) {
        triggerRef.current?.popupElement.querySelector<HTMLElement>("[data-variable-popup]")?.focus();
        focusRequestedRef.current = false;
      }
    }}
    popup={<div id={id} data-variable-popup role={details ? "dialog" : "tooltip"}
      aria-label={details ? "Variable details popup" : "Variable type"} tabIndex={-1}
      className={`${details ? "w-[min(26rem,calc(100vw-24px))]" : "max-w-[calc(100vw-24px)]"} max-h-[70vh] overflow-auto p-3`}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
      onBlur={(event) => {
        if (inputMode === "keyboard" && !event.currentTarget.contains(event.relatedTarget) &&
            !triggerRef.current?.nativeElement.contains(event.relatedTarget)) {
          suppressedRef.current = true;
          setOpen(false);
        }
      }}>
      <p className="mb-2 font-mono text-xs">Type: <VariableTypePreview current={current} /></p>
      {details && <VariableDetails path={path} close={close} />}
    </div>}>
    <span className="flex min-w-0 flex-1" tabIndex={-1} aria-describedby={open && !disabled ? id : undefined}
      onMouseEnter={() => {
        suppressedRef.current = false;
        if (!open) setInputMode("mouse");
      }}
      onFocus={(event) => {
        if (!restoringFocusRef.current) {
          suppressedRef.current = false;
          if (!open && event.target.matches(":focus-visible")) setInputMode("keyboard");
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          close();
        } else if (event.key === "F2" && !disabled) {
          event.preventDefault();
          event.stopPropagation();
          suppressedRef.current = false;
          setInputMode("keyboard");
          focusRequestedRef.current = true;
          const popup = triggerRef.current?.popupElement.querySelector<HTMLElement>("[data-variable-popup]");
          if (open && popup) {
            popup.focus();
            focusRequestedRef.current = false;
          } else setOpen(true);
        }
      }}>
      {children}
    </span>
  </Trigger>;
}
