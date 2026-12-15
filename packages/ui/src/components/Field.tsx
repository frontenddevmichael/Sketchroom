import { useId } from "react";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import styles from "./field.module.css";

type Base = {
  label: string;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
};

export type InputProps = Base &
  InputHTMLAttributes<HTMLInputElement> & {
    /** Adornment flush with the control's end edge, e.g. a visibility toggle. */
    trailing?: ReactNode;
    /** `filled` drops the border for the soft shadowed fields of the account sheet. */
    variant?: "outlined" | "filled";
  };

export function Input({
  label,
  hint,
  error,
  hideLabel = false,
  trailing,
  variant = "outlined",
  className,
  id,
  ...rest
}: InputProps) {
  const generated = useId();
  const inputId = id ?? generated;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  return (
    <div className={styles.field}>
      <label htmlFor={inputId} className={hideLabel ? "sr-only" : styles.label}>
        {label}
      </label>
      <div className={styles.controlWrap}>
        <input
          {...rest}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={[
            styles.control,
            variant === "filled" ? styles.filled : "",
            error ? styles.invalid : "",
            trailing ? styles.hasTrailing : "",
            className,
          ]
            .filter(Boolean)
            .join(" ")}
        />
        {trailing ? <span className={styles.trailing}>{trailing}</span> : null}
      </div>
      {error ? (
        <p id={`${inputId}-error`} className={styles.error}>
          <ErrorIcon />
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export type TextareaProps = Base & TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({ label, hint, error, hideLabel = false, className, id, ...rest }: TextareaProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <div className={styles.field}>
      <label htmlFor={fieldId} className={hideLabel ? "sr-only" : styles.label}>
        {label}
      </label>
      <textarea
        {...rest}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
        className={[styles.control, styles.textarea, error ? styles.invalid : "", className]
          .filter(Boolean)
          .join(" ")}
      />
      {error ? (
        <p id={`${fieldId}-error`} className={styles.error}>
          <ErrorIcon />
          {error}
        </p>
      ) : hint ? (
        <p id={`${fieldId}-hint`} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export type SelectProps = Base &
  SelectHTMLAttributes<HTMLSelectElement> & {
    options: { value: string; label: string }[];
  };

export function Select({
  label,
  hint,
  error,
  hideLabel = false,
  options,
  className,
  id,
  ...rest
}: SelectProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <div className={styles.field}>
      <label htmlFor={fieldId} className={hideLabel ? "sr-only" : styles.label}>
        {label}
      </label>
      <div className={styles.selectWrap}>
        <select
          {...rest}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
          className={[styles.control, styles.select, error ? styles.invalid : "", className]
            .filter(Boolean)
            .join(" ")}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <svg
          className={styles.chevron}
          viewBox="0 0 16 16"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 6l4 4 4-4" />
        </svg>
      </div>
      {error ? (
        <p id={`${fieldId}-error`} className={styles.error}>
          <ErrorIcon />
          {error}
        </p>
      ) : hint ? (
        <p id={`${fieldId}-hint`} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function ErrorIcon() {
  return (
    <svg
      className={styles.errorIcon}
      viewBox="0 0 16 16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <circle cx="8" cy="8" r="6" />
      <path d="M8 5v3.5M8 11h.01" />
    </svg>
  );
}
