// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import StoryPassages from "./StoryPassages";

afterEach(() => {
  cleanup();
  document.querySelector("tw-storydata")?.remove();
  vi.unstubAllGlobals();
});

it("opens the current passage without executing its source", () => {
  const variables = { score: 7 };
  vi.stubGlobal("SugarCube", { State: { passage: "Start", variables } });
  const story = document.createElement("tw-storydata");
  story.setAttribute("format", "SugarCube");
  const passage = document.createElement("tw-passagedata");
  passage.setAttribute("name", "Start");
  passage.textContent = '<<set $score = 12>>\n<script>throw new Error("never run")</script>';
  story.append(passage);
  document.body.append(story);
  render(<StoryPassages onSelect={vi.fn()} focusRequest={0} />);
  const source = screen.getByLabelText("Passage source");
  expect(source.textContent).toBe(passage.textContent);
  expect(source.querySelector("script")).toBeNull();
  expect(variables.score).toBe(7);
});

it("keeps literal case-insensitive search matches highlighted after selection", async () => {
  vi.stubGlobal("SugarCube", { State: { passage: "Start" } });
  const story = document.createElement("tw-storydata");
  story.setAttribute("format", "SugarCube");
  const passage = document.createElement("tw-passagedata");
  passage.setAttribute("name", "Start");
  passage.textContent = 'İ prefix <<set $player.hp = 12>>\r\n\r\n$PLAYER.HP = 12; $playerXhp = 12;\n';
  story.append(passage);
  document.body.append(story);
  function Browser() {
    const [selected, setSelected] = useState<string>();
    return <StoryPassages selected={selected} onSelect={setSelected} focusRequest={1} initialQuery="$player.hp = 12" />;
  }
  render(<Browser />);
  const picker = screen.getByRole("combobox", { name: "Find passage" });
  await waitFor(() => expect((picker as HTMLInputElement).value).toBe("$player.hp = 12"));
  fireEvent.click(screen.getByTitle("Start"));
  await waitFor(() => expect(screen.getByLabelText("Passage source").textContent).toBe(passage.textContent));
  const source = screen.getByLabelText("Passage source");
  expect([...source.querySelectorAll("mark")].map(mark => mark.textContent).join("")).toBe("$player.hp = 12$PLAYER.HP = 12");
  expect(source.querySelector(".token.number")).not.toBeNull();
});
