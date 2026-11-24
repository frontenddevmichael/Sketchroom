import { useState } from "react";
import type { Relation, SrData, SrStyle } from "@sketchroom/spec";
import { Button, Input, Select, Textarea } from "@sketchroom/ui";
import { ELEMENT_ALIGN, RELATIONS } from "@sketchroom/spec";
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

const ALIGN_LABELS: Record<(typeof ELEMENT_ALIGN)[number], string> = {
  left: "Left",
  center: "Center",
  right: "Right",
};

/** A fluid control: drag it, or type the value in its field. */
function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (next: number) => void;
}) {
  // Older scenes may have stored a token name; never let that reach the field.
  const safe = typeof value === "number" && Number.isFinite(value) ? value : min;
  return (
    <div className={styles.slider}>
      <div className={styles.sliderHead}>
        <span className={styles.label}>{label}</span>
        <input
          className={styles.number}
          type="number"
          aria-label={`${label} value`}
          min={min}
          max={max}
          step={step}
          value={Number.isInteger(safe) ? safe : Number(safe.toFixed(2))}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (Number.isNaN(next)) return;
            onChange(Math.min(max, Math.max(min, next)));
          }}
        />
      </div>
      <div className={styles.sliderTrack}>
        <input
          className={styles.range}
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={safe}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        {unit ? <span className={styles.unit}>{unit}</span> : null}
      </div>
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className={styles.toggleRow}>
      <span className={styles.label}>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={styles.switch}
        onClick={() => onChange(!checked)}
      >
        <span className={styles.knob} />
      </button>
    </div>
  );
}

/** Right rail: content fields first, then appearance, then destructive acts. */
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
  onOpacity,
  engineOpacity = 100,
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
  onOpacity: (value: number) => void;
  /** Selected engine element's opacity, 0-100. */
  engineOpacity?: number;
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
        <BlockFields
          key={selection.id}
          sr={selection.sr}
          targets={targets}
          onPatch={onPatch}
          onConnect={onConnect}
        />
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
                <span className={styles.chip} style={{ background: readToken(option.token) }} />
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

      <section className={styles.section} aria-label="Shape">
        <h3 className={styles.sectionTitle}>Shape</h3>
        {styled ? (
          <>
            <Slider
              label="Radius"
              value={style?.radius ?? 12}
              min={0}
              max={32}
              unit="px"
              onChange={(radius) => onStyle({ radius })}
            />
            {selection.kind === "block" ? (
              <Slider
                label="Border"
                value={style?.border ?? 0}
                min={0}
                max={6}
                step={0.5}
                unit="px"
                onChange={(border) => onStyle({ border })}
              />
            ) : null}
            <Slider
              label="Opacity"
              value={Math.round((style?.opacity ?? 1) * 100)}
              min={20}
              max={100}
              unit="%"
              onChange={(value) => onStyle({ opacity: value / 100 })}
            />
            <Toggle
              label="Shadow"
              checked={style?.shadow ?? true}
              onChange={(shadow) => onStyle({ shadow })}
            />
          </>
        ) : (
          <>
            <Slider
              label="Stroke width"
              value={paint.width}
              min={1}
              max={8}
              step={0.25}
              unit="px"
              onChange={(width) => onPaint({ width })}
            />
            <Slider
              label="Opacity"
              value={engineOpacity}
              min={20}
              max={100}
              unit="%"
              onChange={(value) => onOpacity(value / 100)}
            />
          </>
        )}
      </section>

      {styled ? (
        <section className={styles.section} aria-label="Type">
          <h3 className={styles.sectionTitle}>Type</h3>
          <Slider
            label="Size"
            value={style?.textSize ?? 16}
            min={10}
            max={32}
            unit="px"
            onChange={(textSize) => onStyle({ textSize })}
          />
          {selection.kind === "block" ? (
            <Slider
              label="Weight"
              value={style?.textWeight ?? 500}
              min={300}
              max={700}
              step={100}
              onChange={(textWeight) => onStyle({ textWeight })}
            />
          ) : null}
          <div className={styles.field}>
            <span className={styles.label}>Align</span>
            <div className={styles.segmented} role="group" aria-label="Align">
              {ELEMENT_ALIGN.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={styles.segment}
                  aria-pressed={(style?.align ?? "left") === option}
                  onClick={() => onStyle({ align: option })}
                >
                  {ALIGN_LABELS[option]}
                </button>
              ))}
            </div>
          </div>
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
