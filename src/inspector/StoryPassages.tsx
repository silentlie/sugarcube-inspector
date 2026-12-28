import { Select } from "antd";
import { Highlight } from "prism-react-renderer";
import { type ComponentRef, Fragment, useEffect, useRef, useState } from "react";
import { getState } from "../sugarcube/state";
import { prismTheme } from "../theme/prism";

type PassageOption = { label: string; value: string; tags: string; source: string };

function sourceMatch(source: string, query: string) {
  const text = query.trim();
  return text ? new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "iu").exec(source) : null;
}

function readPassages(): PassageOption[] {
  return [...document.querySelectorAll('tw-storydata[format="SugarCube"] > tw-passagedata[name]')]
    .map((element) => {
      const name = element.getAttribute("name") ?? "";
      return { label: name, value: name, tags: element.getAttribute("tags") ?? "", source: element.textContent ?? "" };
    });
}

/* eslint-disable @eslint-react/no-array-index-key -- Prism tokens are stateless presentation. */
function PassageSource({ source, query }: { source: string; query: string }) {
  const text = query.trim();
  const matches = text ? [...source.matchAll(new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu"))] : [];
  const lineEndings = source.match(/\r\n|\r|\n/g) ?? [];
  return <Highlight code={source} language="javascript" theme={prismTheme}>
    {({ tokens, getTokenProps }) => {
      let offset = 0;
      let matchIndex = 0;
      return tokens.map((line, lineIndex) => {
        const lineEnding = lineIndex > 0 ? lineEndings[lineIndex - 1] ?? "" : "";
        offset += lineEnding.length;
        return <Fragment key={lineIndex}>{lineEnding}{line.map((token, tokenIndex) => {
          // Prism's empty-line token is a sentinel, not source text.
          if (token.empty) return null;
          const parts = [];
          let cursor = 0;
          while (cursor < token.content.length) {
            let match = matches[matchIndex];
            while (match && match.index + match[0].length <= offset + cursor) match = matches[++matchIndex];
            const marked = match && match.index <= offset + cursor;
            const end = Math.min(token.content.length, match
              ? (marked ? match.index + match[0].length : match.index) - offset : token.content.length);
            const part = token.content.slice(cursor, end);
            parts.push(marked ? <mark key={cursor} className="rounded bg-yellow-200 text-black">{part}</mark> : part);
            cursor = end;
          }
          offset += token.content.length;
          return <span key={tokenIndex} {...getTokenProps({ token })}>{parts}</span>;
        })}</Fragment>;
      });
    }}
  </Highlight>;
}

export default function StoryPassages({ selected, onSelect, focusRequest, initialQuery = "" }: {
  selected?: string;
  onSelect: (name: string) => void;
  focusRequest: number;
  initialQuery?: string;
}) {
  const [passages] = useState(readPassages);
  const [query, setQuery] = useState(initialQuery);
  const [sourceQuery, setSourceQuery] = useState(initialQuery);
  const pickerRef = useRef<ComponentRef<typeof Select>>(null);
  const selectedName = selected ?? (initialQuery ? undefined : getState().passage);
  const passage = passages.find(({ value }) => value === selectedName);

  useEffect(() => {
    if (focusRequest <= 0) return;
    // Ant resets search during mount; seed the requested query after tab layout.
    const frame = requestAnimationFrame(() => {
      setQuery(initialQuery);
      pickerRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [focusRequest, initialQuery]);

  return <section aria-label="Passage browser" className="flex min-h-0 flex-1 flex-col gap-2 px-1 py-2">
    <Select<string, PassageOption> ref={pickerRef} aria-label="Find passage" className="w-full min-w-0"
      defaultOpen={Boolean(initialQuery)} autoFocus={Boolean(initialQuery)} placeholder="Search passage titles, tags, or source" value={selectedName} options={passages}
      onChange={onSelect} onSelect={() => { setSourceQuery(query); setQuery(""); }} onBlur={() => setQuery("")}
      getPopupContainer={(trigger) => trigger.closest("aside") ?? trigger}
      showSearch={{ searchValue: query, onSearch: setQuery, filterOption: (input, option) => {
        const query = input.trim().toLowerCase();
        return !!option && (option.label.toLowerCase().includes(query) || option.tags.toLowerCase().includes(query) ||
          !!sourceMatch(option.source, input));
      } }} optionRender={({ data }) => {
        const match = sourceMatch(data.source, query);
        const excerpt = !match ? "" : data.source.slice(Math.max(0, match.index - 24), match.index + match[0].length + 60).replace(/\s+/g, " ");
        return <span className="block truncate" title={excerpt || data.label}>
          <span>{data.label}</span>{excerpt && <span className="text-xs opacity-70"> · {excerpt.split(new RegExp(`(${query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "giu"))
            .map((part, index) => index % 2 ? <mark key={part + index} className="rounded bg-yellow-200 text-black">{part}</mark> : part)}</span>}
        </span>;
      }} />
    {passage ? <>
      <h3 className="font-semibold wrap-anywhere">{passage.label}</h3>
      {passage.tags && <p className="text-xs wrap-anywhere">Tags · {passage.tags}</p>}
      <pre key={passage.value} aria-label="Passage source"
        className="min-h-0 flex-1 overflow-auto rounded border border-current p-2 text-sm wrap-anywhere whitespace-pre-wrap">
        <PassageSource source={passage.source} query={sourceQuery} />
      </pre>
    </> : <p>{selectedName ? "This passage has no source in the export." : "Choose a passage to view its source."}</p>}
  </section>;
}

/* eslint-enable @eslint-react/no-array-index-key */
