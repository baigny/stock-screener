"use client";

import { useState } from "react";

const INPUT = "min-w-0 rounded border border-slate-300 px-2 py-1";

function RangeNumberInput({
  label,
  bound,
  min,
  max,
  onCommit,
}: {
  label: string;
  bound: number;
  min: number;
  max: number;
  onCommit: (value: number) => number;
}) {
  const [draft, setDraft] = useState(String(bound));
  return (
    <input
      aria-label={label}
      className={INPUT}
      type="number"
      min={min}
      max={max}
      step="any"
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={({ currentTarget }) =>
        setDraft(String(onCommit(currentTarget.valueAsNumber)))
      }
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
    />
  );
}

export function RangeFilter({
  label,
  min,
  max,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  value?: [number, number];
  onChange: (range: [number, number] | undefined) => void;
}) {
  const [lower, upper] = value ?? [min, max];
  function update(index: number, next: number) {
    const current = index === 0 ? lower : upper;
    if (!Number.isFinite(next)) return current;
    const bound =
      index === 0
        ? Math.max(min, Math.min(next, upper))
        : Math.min(max, Math.max(next, lower));
    const range: [number, number] =
      index === 0 ? [bound, upper] : [lower, bound];
    if (bound !== current)
      onChange(range[0] === min && range[1] === max ? undefined : range);
    return bound;
  }

  const bounds = [lower, upper];
  const ends = ["minimum", "maximum"];
  const lowerPercent = ((lower - min) / (max - min)) * 100;
  const upperPercent = ((upper - min) / (max - min)) * 100;
  return (
    <fieldset className="space-y-2">
      <legend className="font-medium">{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        {ends.map((end, index) => (
          <RangeNumberInput
            key={end + bounds[index]}
            label={`${label} ${end}`}
            bound={bounds[index]}
            min={min}
            max={max}
            onCommit={(next) => update(index, next)}
          />
        ))}
      </div>
      <div className="relative flex h-6 items-center">
        <div
          className="absolute h-1 w-full rounded bg-slate-200"
          aria-hidden="true"
        >
          <div
            className="absolute h-1 rounded bg-blue-700"
            style={{
              left: `${lowerPercent}%`,
              width: `${upperPercent - lowerPercent}%`,
            }}
          />
        </div>
        {ends.map((end, index) => (
          <input
            key={end}
            aria-label={`${label} ${end} slider`}
            className="pointer-events-none absolute w-full appearance-none bg-transparent focus-within:z-10 [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-blue-700 [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-700"
            type="range"
            min={min}
            max={max}
            step="any"
            value={bounds[index]}
            onChange={(event) =>
              update(index, event.currentTarget.valueAsNumber)
            }
          />
        ))}
      </div>
    </fieldset>
  );
}
export function MultiSelectFilter<T extends string>({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: T[];
  selected: T[];
  onChange: (values: T[]) => void;
}) {
  const [query, setQuery] = useState("");
  const visible = options.filter((option) =>
    option.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <details className="rounded border border-slate-200 p-2">
      <summary className="cursor-pointer font-medium">
        {label}
        {selected.length ? ` (${selected.length})` : ""}
      </summary>
      <input
        aria-label={`Search ${label.toLowerCase()}`}
        className={`mt-2 w-full ${INPUT}`}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="mt-2 max-h-36 space-y-1 overflow-auto">
        {visible.map((option) => (
          <label className="flex items-center gap-2" key={option}>
            <input
              type="checkbox"
              checked={selected.includes(option)}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...selected, option]
                    : selected.filter((item) => item !== option),
                )
              }
            />
            {option}
          </label>
        ))}
        {!visible.length && <p>No matches</p>}
      </div>
    </details>
  );
}

export function SingleSelectFilter<T extends string>({
  label,
  name,
  options,
  value,
  onChange,
}: {
  label: string;
  name: string;
  options: readonly T[];
  value?: T;
  onChange: (value: T | undefined) => void;
}) {
  return (
    <fieldset>
      <legend className="font-medium">{label}</legend>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        <label>
          <input
            type="radio"
            name={name}
            checked={value === undefined}
            onChange={() => onChange(undefined)}
          />{" "}
          Any
        </label>
        {options.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name={name}
              checked={value === option}
              onChange={() => onChange(option)}
            />{" "}
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function BooleanFilter({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2">
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />{" "}
      {label}
    </label>
  );
}
