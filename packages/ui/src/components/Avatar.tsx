import styles from "./avatar.module.css";

export type AvatarProps = {
  name: string;
  src?: string;
  size?: "sm" | "md";
};

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function Avatar({ name, src, size = "md" }: AvatarProps) {
  return (
    <span className={[styles.avatar, styles[size]].join(" ")} title={name}>
      {src ? <img src={src} alt="" className={styles.image} /> : initials(name)}
    </span>
  );
}

export type AvatarStackProps = {
  people: { name: string; src?: string }[];
  max?: number;
};

export function AvatarStack({ people, max = 3 }: AvatarStackProps) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <span className={styles.stack}>
      {shown.map((person, index) => (
        <Avatar key={`${person.name}-${index}`} name={person.name} src={person.src} />
      ))}
      {rest > 0 ? <span className={[styles.avatar, styles.md, styles.more].join(" ")}>+{rest}</span> : null}
    </span>
  );
}
