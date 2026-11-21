import * as RadixTabs from "@radix-ui/react-tabs";
import type { ReactNode } from "react";
import styles from "./tabs.module.css";

export type TabsProps = {
  tabs: { value: string; label: string }[];
  value: string;
  onValueChange: (value: string) => void;
  children: ReactNode;
  variant?: "line" | "pill";
  label: string;
};

export function Tabs({ tabs, value, onValueChange, children, variant = "line", label }: TabsProps) {
  return (
    <RadixTabs.Root value={value} onValueChange={onValueChange} className={styles.root}>
      <RadixTabs.List className={[styles.list, styles[variant]].join(" ")} aria-label={label}>
        {tabs.map((tab) => (
          <RadixTabs.Trigger key={tab.value} value={tab.value} className={styles.trigger}>
            {tab.label}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
      {children}
    </RadixTabs.Root>
  );
}

export const TabPanel = RadixTabs.Content;
