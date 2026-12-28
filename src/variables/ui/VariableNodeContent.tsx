import { isObject } from "@sindresorhus/is";
import { Tooltip, Typography } from "antd";
import { History, Lock, LockOpen, Star } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { favoriteStore, sameFavoritePath } from "../favorites";
import { isLeafNode } from "../isLeafNode";
import { getLocationName, isEditablePrimitive, readLocation, resolvePropertyPath, type Primitive, type VariableLocation } from "../location";
import { variableLocks } from "../locks";
import type { VariableNode } from "../nodes";
import { PrimitiveVariableEditor } from "./PrimitiveVariableEditor";
import { useVariable } from "./useVariableWatch";
import { MapKeyPreview, snapshotType, VariableValuePreview } from "./VariableValuePreview";

import VariablePopup from "./VariablePopup";

/** Virtualized rows own only visible-value subscriptions. */
export function VariableNodeContent({ node, refresh, expanded, onToggle, onShowHistory, historyOpen }: {
  node: VariableNode;
  refresh: (id: number, load?: boolean) => void;
  expanded: boolean;
  onToggle: () => void;
  onShowHistory?: (button: HTMLButtonElement) => void;
  historyOpen?: boolean;
}) {
  const current = useVariable(node.location);
  const favorites = useSyncExternalStore(favoriteStore.subscribe, favoriteStore.getSnapshot);
  const locks = useSyncExternalStore(variableLocks.subscribe, variableLocks.getSnapshot);
  const path = node.favoritePath;
  const pinned = path !== undefined && favorites.some(({ location }) => sameFavoritePath(path, location));
  const lock = path === undefined ? undefined : locks.find((item) => sameFavoritePath(path, item.path));
  const locked = lock !== undefined;
  const isMapEntry = node.location.kind === "map" && node.location.part === undefined;
  const isSetMember = node.location.kind === "set";
  const isLeaf = isLeafNode(node, current);
  const name = isMapEntry || isSetMember ? "" : getLocationName(node.location);
  const tileRef = useRef<HTMLSpanElement>(null);
  const [original, setOriginal] = useState<{ value: Primitive; lockId?: number; location: Extract<VariableLocation, { kind: "property" }> }>();
  if (original && original.lockId !== lock?.id) setOriginal(undefined);
  const location = node.location;
  const editableValue = isLeaf && path && (location.kind === "property" || location.kind === "favorite") &&
    current.kind === "value" && current.editable && isEditablePrimitive(current.value) &&
    path.path.length > 0 ? current.value : undefined;
  const activate = !isLeaf ? onToggle : editableValue !== undefined ? () => {
    if (original !== undefined || !path) return;
    const target = resolvePropertyPath(path);
    const live = target && readLocation(target);
    if (!target || live?.kind !== "value" || !live.editable || !isEditablePrimitive(live.value)) return;
    setOriginal({ value: lock?.value ?? live.value, lockId: lock?.id, location: target });
  } : undefined;
  const circular = !isMapEntry && current.kind === "value" &&
    isObject(current.value) && isLeaf;

  // A collapsed row can become expandable (or a leaf) while visible.
  useEffect(() => {
    if (node.isLeaf !== isLeaf) refresh(node.key);
  }, [isLeaf, node.isLeaf, node.key, refresh]);

  return <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
    <VariablePopup current={current} path={path} disabled={original !== undefined}>
    <span
      ref={tileRef}
      className={`flex min-w-0 flex-1 items-center gap-2 ${activate ? "cursor-pointer" : ""}`}
      role={activate ? "button" : undefined}
      tabIndex={0}
      aria-label={!isMapEntry && !isSetMember ? `${name}: ${snapshotType(current)} ${current.kind === "value" ? current.preview : ""}` : undefined}
      aria-description={editableValue !== undefined ? locked ? "Edit locked value" : "Edit value" : undefined}
      aria-expanded={isLeaf ? undefined : expanded}
      onClick={activate ? (event) => {
        event.stopPropagation();
        activate();
      } : undefined}
      onKeyDown={activate ? (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        activate();
      } : undefined}>
      {isMapEntry ? <>
        <span className="flex min-w-0 flex-1 items-baseline">
          <span className="min-w-0 truncate">
            <MapKeyPreview location={node.location as Extract<VariableLocation, {kind:"map"}>} />
          </span>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>&nbsp;→&nbsp;</Typography.Text>

        </span>
        <VariableValuePreview current={current} />
      </> : <>
        <span className="flex min-w-0 flex-1 items-baseline">
          {!isSetMember && <span className="min-w-0 truncate text-[14px]">
            {name}
          </span>}

        </span>
        <VariableValuePreview current={current} />
      </>}
    </span>
    </VariablePopup>
    {original !== undefined && path &&
      <PrimitiveVariableEditor name={name} path={path} location={original.location} original={original.value} lockId={original.lockId}
        close={() => {
          setOriginal(undefined);
          tileRef.current?.focus();
        }} />}
    {path && (editableValue !== undefined || locked) && <Tooltip title={locked ? "Unlock value" : "Lock value until unlocked"}
      trigger={["hover", "focus"]} getPopupContainer={(trigger) => trigger.closest("aside") ?? trigger}>
      <button type="button"
      className="inspector-action"
      aria-label={`Lock ${name}`} aria-pressed={locked}
      title={locked ? "Unlock value" : "Lock value until unlocked"}
      onClick={(event) => {
        event.stopPropagation();
        variableLocks.toggle(path);
      }}
      onKeyDown={(event) => event.stopPropagation()}>
      {locked ? <Lock size={14} aria-hidden="true" /> : <LockOpen size={14} aria-hidden="true" />}
    </button></Tooltip>}

    {onShowHistory && <Tooltip title="Show change history" trigger={["hover", "focus"]} getPopupContainer={(trigger) => trigger.closest("aside") ?? trigger}>
      <button type="button" className="inspector-action"
      aria-label={`Show change history for ${name}`} title="Show change history"
      aria-expanded={historyOpen} aria-controls={historyOpen ? "sugarcube-favorite-history" : undefined}
      onClick={(event) => {
        event.stopPropagation();
        onShowHistory(event.currentTarget);
      }}
      onKeyDown={(event) => event.stopPropagation()}>
      <History size={14} aria-hidden="true" />
    </button></Tooltip>}
    {path && path.path.length > 0 && <Tooltip title={pinned ? "Remove from favorites" : "Add to favorites"}
      trigger={["hover", "focus"]} getPopupContainer={(trigger) => trigger.closest("aside") ?? trigger}>
      <button
      type="button"
      className="inspector-action"
      aria-label={`${pinned ? "Remove" : "Add"} ${name} ${pinned ? "from" : "to"} favorites`}
      title={pinned ? "Remove from favorites" : "Add to favorites"}
      aria-pressed={pinned}
      onClick={(event) => {
        event.stopPropagation();
        favoriteStore.toggle(path);
      }}
      onKeyDown={(event) => event.stopPropagation()}
    ><Star size={14} fill={pinned ? "currentColor" : "none"} aria-hidden="true" /></button></Tooltip>}
    {circular &&
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        same reference
      </Typography.Text>}
  </div>;
}
