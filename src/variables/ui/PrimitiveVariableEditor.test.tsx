// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PrimitiveVariableEditor } from "./PrimitiveVariableEditor";
import { variableEdits } from "../edits";

afterEach(() => {
  cleanup();
  variableEdits.clear();
  vi.unstubAllGlobals();
});

it("retains the full path and associates numeric errors without changing the live value", () => {
  const owner = { score: 7 };
  vi.stubGlobal("SugarCube", { State: { variables: owner, temporary: {} } });
  const close = vi.fn();
  render(<PrimitiveVariableEditor name="score" path={{ root: "variables", path: ["score"] }}
    location={{ kind: "property", owner, key: "score" }} original={7} close={close} />);
  const input = screen.getByRole("textbox", { name: "New value for score" });
  fireEvent.change(input, { target: { value: "abc" } });
  fireEvent.click(screen.getByRole("button", { name: "Save value" }));
  expect(owner.score).toBe(7);
  expect(close).not.toHaveBeenCalled();
  expect(screen.getByText("$score")).toBeTruthy();
  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(input.getAttribute("aria-describedby")?.split(" ")).toContain(screen.getByRole("alert").id);
  expect(screen.getByRole("button", { name: "Cancel editing" }).textContent).toContain("Cancel");
});
