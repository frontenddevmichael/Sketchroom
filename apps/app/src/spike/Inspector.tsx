import { useState } from "react";
import type { Relation, SrData, SrStyle } from "@sketchroom/spec";
import { Button, Input, Select, Textarea } from "@sketchroom/ui";
import {
  ELEMENT_ALIGN,
  ELEMENT_BORDERS,
  ELEMENT_RADII,
  ELEMENT_TEXT_SIZES,
  ELEMENT_TEXT_WEIGHTS,
  RELATIONS,
} from "@sketchroom/spec";
import { readToken } from "./scene";
import styles from "./inspector.module.css";

export type Selection =
  | { kind: "block"; id: string; sr: SrData }
  | { kind: "note"; id: string; sr: SrData }
  | { kind: "engine"; count: number }
  | { kind: "none" };

export type PaintState = { stroke: string; fill: string; width: number };

/** Monochrome paint options. Hue is reserved for --danger, so these are ink steps. */
export const STROKES = [
  { name: "Ink", token: "--ink" },
  { name: "Graphite", token: "--ink-2" },
  { name: "Mist", token: "--ink-3" },
] as const;

export const FILLS = [
  { name: "None", token: "--transparent" },
  { name: "Paper", token: "--paper" },
  { name: "Tile", token: "--tile" },
  { name: "Surface", token: "--surface" },
  { name: "Ink", token: "--ink" },
] as const;

export const STICKY = [
  { name: "Butter", token: "--sticky-1" },
  { name: "Blush", token: "--sticky-2" },
  { name: "Sage", token: "--sticky-3" },
  { name: "Sky", token: "--sticky-4" },
  { name: "Lilac", token: "--sticky-5" },
  { name: "Paper", token: "--sticky-6" },
] as const;

export const WIDTHS = [
  { name: "Hairline", value: 1.25, bar: "--stroke-ghost" },
  { name: "Medium", value: 1.75, bar: "--stroke" },
  { name: "Bold", value: 2.5, bar: "--stroke-bold" },
] as const;

const RADIUS_LABELS: Record<(typeof ELEMENT_RADII)[number], string> = {
  square: "Square",
  soft: "Soft",
  card: "Card",
  round: "Round",
};

const BORDER_LABELS: Record<(typeof ELEMENT_BORDERS)[number], string> = {
  hairline: "Hairline",
  regular: "Regular",
  bold: "Bold",
};

const TEXT_SIZE_LABELS: Record<(typeof ELEMENT_TEXT_SIZES)[number], string> = {
  tag: "Tag",
  small: "Small",
  body: "Body",
  large: "Large",
};

const TEXT_WEIGHT_LABELS: Record<(typeof ELEMENT_TEXT_WEIGHTS)[number], string> = {
  regular: "Regular",
  medium: "Medium",
};

const ALIGN_LABELS: Record<(typeof ELEMENT_ALIGN)[number], string> = {
  left: "Left",
  center: "Center",
  right: "Right",
};

function Segmented<T extends string>({
  label,
  value,
  options,
  labels,
  onChange,
}: {
  label: string;
  value: T | undefined;
  options: readonly T[];
  labels: Record<T, string>;
  onChange: (next: T) => void;
}) {
  return (
    <div className={styles.field}>
      <span className={styles.label}>{label}</span>
      <div className={styles.segmented} role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option}
            type="button"
            className={styles.segment}
            aria-pressed={value === option}
            onClick={() => onChange(option)}
          >
            {labels[option]}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Right rail: content fields first, then presentation, then destructive acts. */
export function Inspector({
  selection,
  paint,
  custom,
  relation,
  targets,
  onPatch,
  onStyle,
  onPaint,
  onPaintCustom,
  onRelation,
  onDelete,
  onConnect,
  onReset,
  onSticky,
}: {
  selection: Selection;
  paint: PaintState;
  custom: { stroke: string; fill: string };
  relation: Relation;
  targets: { value: string; label: string }[];
  onPatch: (patch: Partial<SrData>) => void;
  onStyle: (patch: Partial<SrStyle>) => void;
  onPaint: (next: Partial<PaintState>) => void;
  onPaintCustom: (kind: "stroke" | "fill", value: string) => void;
  onRelation: (rel: Relation) => void;
  onDelete: () => void;
  onConnect: (toId: string, rel: Relation) => void;
  onReset: () => void;
  onSticky: (token: string) => void;
}) {
  const styled = selection.kind === "block" || selection.kind === "note";
  const sr = styled ? selection.sr : null;
  const style = sr?.style;
  const title =
    selection.kind === "block"
      ? (selection.sr.type ?? "block")
      : selection.kind === "note"
        ? "Sticky note"
        : selection.kind === "engine"
          ? `${selection.count} ${selection.count === 1 ? "element" : "elements"}`
          : "Canvas defaults";

  return (
    <aside className={styles.rail} aria-label="Element properties">
      <header className={styles.head}>
        <h2 className={styles.title}>{title}</h2>
        {sr ? (
          <span className={styles.state} data-flag={sr.status === "proposed"}>
            {sr.status}
          </span>
        ) : null}
      </header>

      {selection.kind === "block" ? (
        <BlockFields key={selection.id} sr={selection.sr} targets={targets} onPatch={onPatch} onConnect={onConnect} />
      ) : null}

      {selection.kind === "note" ? (
        <NoteFields key={selection.id} sr={selection.sr} onPatch={onPatch} />
      ) : null}

      <section className={styles.section} aria-label="Colour">
        <h3 className={styles.sectionTitle}>Colour</h3>
        {selection.kind === "note" ? (
          <div className={styles.swatchRow}>
            {STICKY.map((option) => (
              <button
                key={option.token}
                type="button"
                className={styles.swatch}
                aria-label={`Sticky ${option.name}`}
                aria-pressed={sr?.paint?.fill === readToken(option.token)}
                onClick={() => onSticky(option.token)}
              >
                <span
                  className={styles.chip}
                  style={{ background: readToken(option.token) }}
                />
                {option.name}
              </button>
            ))}
          </div>
        ) : (
          <div className={styles.swatchRow}>
            {FILLS.map((option) => (
              <button
                key={option.token}
                type="button"
                className={styles.swatch}
                aria-pressed={paint.fill === option.token}
                aria-label={`Fill ${option.name}`}
                onClick={() => onPaint({ fill: option.token })}
              >
                <span
                  className={styles.chip}
                  data-empty={option.token === "--transparent"}
                  style={{
                    background:
                      option.token === "--transparent" ? "transparent" : readToken(option.token),
                  }}
                />
                {option.name}
              </button>
            ))}
          </div>
        )}
        <div className={styles.swatchRow}>
          {STROKES.map((option) => (
            <button
              key={option.token}
              type="button"
              className={styles.swatch}
              aria-pressed={paint.stroke === option.token}
              aria-label={`Stroke ${option.name}`}
              onClick={() => onPaint({ stroke: option.token })}
            >
              <span className={styles.chip} style={{ background: readToken(option.token) }} />
              {option.name}
            </button>
          ))}
        </div>
        <div className={styles.colorRow}>
          <label className={styles.colorField}>
            <span>Stroke</span>
            <input
              type="color"
              value={custom.stroke}
              onChange={(event) => onPaintCustom("stroke", event.target.value)}
            />
          </label>
          <label className={styles.colorField}>
            <span>Fill</span>
            <input
              type="color"
              value={custom.fill}
              onChange={(event) => onPaintCustom("fill", event.target.value)}
            />
          </label>
        </div>
      </section>

      <section className={styles.section} aria-label="Geometry">
        <h3 className={styles.sectionTitle}>Geometry</h3>
        {styled ? (
          <>
            <Segmented
              label="Radius"
              value={style?.radius ?? "card"}
              options={ELEMENT_RADII}
              labels={RADIUS_LABELS}
              onChange={(radius) => onStyle({ radius })}
            />
            {selection.kind === "block" ? (
              <Segmented
                label="Border"
                value={style?.border ?? "hairline"}
                options={ELEMENT_BORDERS}
                labels={BORDER_LABELS}
                onChange={(border) => onStyle({ border })}
              />
            ) : null}
          </>
        ) : (
          <div className={styles.swatchRow}>
            {WIDTHS.map((option) => (
              <button
                key={option.name}
                type="button"
                className={styles.swatch}
                aria-pressed={paint.width === option.value}
                onClick={() => onPaint({ width: option.value })}
              >
                <span
                  className={styles.bar}
                  style={{ height: readToken(option.bar) }}
                  aria-hidden="true"
                />
                {option.name}
              </button>
            ))}
          </div>
        )}
      </section>

      {styled ? (
        <section className={styles.section} aria-label="Type">
          <h3 className={styles.sectionTitle}>Type</h3>
          <Segmented
            label="Size"
            value={style?.textSize ?? "body"}
            options={ELEMENT_TEXT_SIZES}
            labels={TEXT_SIZE_LABELS}
            onChange={(textSize) => onStyle({ textSize })}
          />
          {selection.kind === "block" ? (
            <Segmented
              label="Weight"
              value={style?.textWeight ?? "medium"}
              options={ELEMENT_TEXT_WEIGHTS}
              labels={TEXT_WEIGHT_LABELS}
              onChange={(textWeight) => onStyle({ textWeight })}
            />
          ) : null}
          <Segmented
            label="Align"
            value={style?.align ?? "left"}
            options={ELEMENT_ALIGN}
            labels={ALIGN_LABELS}
            onChange={(align) => onStyle({ align })}
          />
        </section>
      ) : null}

      <section className={styles.section} aria-label="Connector">
        <Select
          label="Connector relation"
          value={relation}
          onChange={(event) => onRelation(event.target.value as Relation)}
          options={RELATIONS.map((value) => ({ value, label: value }))}
          hint="For a new connection and any selected connector."
        />
      </section>

      <section className={styles.actions}>
        <Button size="sm" variant="secondary" onClick={onReset}>
          Reset style
        </Button>
        {selection.kind === "block" && selection.sr.status === "proposed" ? (
          <>
            <Button size="sm" onClick={() => onPatch({ status: "committed" })}>
              Accept
            </Button>
            <Button size="sm" variant="danger" onClick={onDelete}>
              Reject
            </Button>
          </>
        ) : null}
        {selection.kind === "block" && selection.sr.status !== "proposed" ? (
          <Button size="sm" variant="danger" onClick={onDelete}>
            Delete block
          </Button>
        ) : null}
        {selection.kind === "note" ? (
          <Button size="sm" variant="danger" onClick={onDelete}>
            Delete note
          </Button>
        ) : null}
        {selection.kind === "engine" ? (
          <Button size="sm" variant="danger" onClick={onDelete}>
            Delete selection
          </Button>
        ) : null}
      </section>
    </aside>
  );
}

function BlockFields({
  sr,
  targets,
  onPatch,
  onConnect,
}: {
  sr: SrData;
  targets: { value: string; label: string }[];
  onPatch: (patch: Partial<SrData>) => void;
  onConnect: (toId: string, rel: Relation) => void;
}) {
  const [name, setName] = useState(sr.name ?? "");
  const [responsibility, setResponsibility] = useState(sr.responsibility ?? "");
  const [target, setTarget] = useState(targets[0]?.value ?? "");
  const [rel, setRel] = useState<Relation>("calls");
  const targetValue = targets.some((option) => option.value === target)
    ? target
    : (targets[0]?.value ?? "");

  return (
    <section className={styles.section} aria-label="Content">
      <Input
        label="Name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        onBlur={() => onPatch({ name: name.trim() || (sr.type ?? "block") })}
      />
      <Input
        label="Responsibility"
        value={responsibility}
        onChange={(event) => setResponsibility(event.target.value)}
        onBlur={() => onPatch({ responsibility })}
      />
      <div className={styles.stack}>
        <span className={styles.label}>Connection</span>
        {targets.length === 0 ? (
          <p className={styles.hint}>Add another block to connect this one.</p>
        ) : (
          <>
            <Select
              label="To block"
              value={targetValue}
              onChange={(event) => setTarget(event.target.value)}
              options={targets}
            />
            <Select
              label="Relation"
              value={rel}
              onChange={(event) => setRel(event.target.value as Relation)}
              options={RELATIONS.map((relation) => ({ value: relation, label: relation }))}
            />
            <Button size="sm" variant="secondary" onClick={() => onConnect(targetValue, rel)}>
              Add connection
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

function NoteFields({
  sr,
  onPatch,
}: {
  sr: SrData;
  onPatch: (patch: Partial<SrData>) => void;
}) {
  const [text, setText] = useState(sr.name ?? "");

  return (
    <section className={styles.section} aria-label="Content">
      <Textarea
        label="Sticky text"
        rows={3}
        maxLength={120}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          onPatch({ name: event.target.value });
        }}
        onBlur={() => onPatch({ name: text.trim() })}
        hint="One spec line. Empty notes are reported as a warning."
      />
    </section>
  );
}
