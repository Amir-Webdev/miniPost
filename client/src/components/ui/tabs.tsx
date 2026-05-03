import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type TabItem = {
  value: string;
  label: string;
  content: ReactNode;
};

type TabsProps = {
  value: string;
  onValueChange: (value: string) => void;
  items: TabItem[];
};

export function Tabs({ value, onValueChange, items }: TabsProps) {
  const activeItem = items.find((item) => item.value === value) ?? items[0];

  return (
    <div>
      <div className="flex flex-wrap gap-1 border-b border-zinc-800">
        {items.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => onValueChange(item.value)}
            className={cn(
              "border-b-2 px-4 py-3 text-sm font-medium transition",
              value === item.value
                ? "border-orange-500 text-white"
                : "border-transparent text-zinc-400 hover:text-zinc-100"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="p-4">{activeItem?.content}</div>
    </div>
  );
}
