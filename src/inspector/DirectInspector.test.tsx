// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DirectInspector from "./DirectInspector";
import { favoriteStore } from "../variables/favorites";
import { variableLocks } from "../variables/locks";
import { polledChanges } from "../variables/comparison";

vi.mock("../variables/ui/VariableTree", () => ({
  default: ({ storeKey, active }: { storeKey: string; active: boolean }) =>
    <div data-testid={`tree-${storeKey}`} data-active={String(active)} />,
  FavoritesTree: ({ active }: { active: boolean }) =>
    <div data-testid="tree-favorites" data-active={String(active)} />,
}));

afterEach(() => {
  cleanup();
  favoriteStore.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("SugarCube startup gating", () => {
  it("keeps the header in Overview and updates counts when stores change", () => {
    vi.stubGlobal("SugarCube", {
      Save: { onSave: { add: vi.fn(), delete: vi.fn() } },
      State: { passage: "Start", turns: 1, variables: { day: 1 }, temporary: {} },
    });
    const view = render(<DirectInspector />);
    expect(screen.getByRole("region", { name: "Story overview" }).textContent).toContain("SugarCube Inspector");
    fireEvent.click(screen.getByRole("tab", { name: "Variables" }));
    for (const panel of screen.getAllByRole("tabpanel")) expect(panel.textContent).not.toContain("MAIN world");
    const path = { root: "variables", path: ["day"] } as const;
    act(() => {
      favoriteStore.add({ ...path, path: [...path.path] });
      variableLocks.toggle({ ...path, path: [...path.path] });
      polledChanges.observe([{ path: { ...path, path: [...path.path] }, value: { kind: "value", value: 1 } }],
        [{ path: { ...path, path: [...path.path] }, value: { kind: "value", value: 2 } }]);
    });
    expect(screen.getByRole("tab", { name: /Favorites/ }).textContent).toContain("(1)");
    expect(screen.getByRole("tab", { name: /Locked Variables/ }).textContent).toContain("(1)");
    expect(screen.getByRole("tab", { name: /Changes/ }).textContent).toContain("(1)");
    view.unmount();
    favoriteStore.clear();
  });

  it("shows loading until State becomes available, then renders the inspector", async () => {
    vi.useFakeTimers();
    const view = render(<DirectInspector />);
    expect(screen.getByRole("status").textContent).toContain("Waiting for SugarCube");
    expect(screen.queryByText("SugarCube Inspector")).toBeNull();

    vi.stubGlobal("SugarCube", {
      Save: { onSave: { add: vi.fn(), delete: vi.fn() } },
      State: { passage: "Start", variables: { day: 1 }, temporary: {} },
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });

    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByText("SugarCube Inspector")).toBeTruthy();
    view.unmount();
  });

  it("activates only the selected scope while the Variables tab is active", () => {
    vi.stubGlobal("SugarCube", {
      Save: { onSave: { add: vi.fn(), delete: vi.fn() } },
      State: { passage: "Start", variables: { day: 1 }, temporary: { choice: "north" } },
    });
    const view = render(<DirectInspector />);

    fireEvent.click(screen.getByRole("tab", { name: "Variables" }));
    expect(screen.getByTestId("tree-variables").dataset.active).toBe("true");

    fireEvent.click(screen.getByRole("tab", { name: "Temporary Variables" }));
    expect(screen.getByTestId("tree-variables").dataset.active).toBe("false");
    expect(screen.getByTestId("tree-temporary").dataset.active).toBe("true");

    fireEvent.click(screen.getByRole("tab", { name: "Overview" }));
    expect(screen.getByTestId("tree-variables").dataset.active).toBe("false");
    expect(screen.getByTestId("tree-temporary").dataset.active).toBe("false");

    fireEvent.click(screen.getByRole("tab", { name: "Variables" }));
    expect(screen.getByTestId("tree-temporary").dataset.active).toBe("true");

    fireEvent.click(screen.getByRole("tab", { name: /Favorites/ }));
    expect(screen.getByTestId("tree-variables").dataset.active).toBe("false");
    expect(screen.getByTestId("tree-temporary").dataset.active).toBe("false");
    expect(screen.getByTestId("tree-favorites").dataset.active).toBe("true");

    view.unmount();
  });
});
