"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight } from "lucide-react";

import { cn } from "../lib/utils";

interface ArchiveRowProps {
  description: string;
  github?: string;
  index: number;
  isExpanded: boolean;
  link?: string;
  onToggle: () => void;
  title: string;
  type: string;
  year: number;
}

export default function ArchiveRow({
  description,
  github,
  index,
  isExpanded,
  link,
  onToggle,
  title,
  type,
  year,
}: ArchiveRowProps) {
  const rowNumber = `#${String(index).padStart(2, "0")}`;

  return (
    <div
      className={cn(
        "group border-l-2 transition-colors duration-150",
        isExpanded
          ? "border-border-row-active"
          : "border-border-row hover:border-border-row-active"
      )}
    >
      <button
        aria-expanded={isExpanded}
        className={cn(
          "flex w-full cursor-pointer items-center justify-between px-[18px] py-[14px] text-left transition-colors duration-150",
          isExpanded
            ? "bg-surface-hover"
            : "bg-surface group-hover:bg-surface-hover"
        )}
        onClick={onToggle}
      >
        <div className="flex items-center gap-3.5">
          <span className="text-text-faint min-w-[28px] font-mono text-[12px]">
            {rowNumber}
          </span>
          <span
            className={cn(
              "text-[14px]",
              isExpanded ? "text-text-secondary font-medium" : "text-text-body"
            )}
          >
            {title}
          </span>
          <span className="border-border-subtle bg-surface-hover text-text-faint rounded-[3px] border px-2 py-px text-[10px]">
            {capitalizeType(type)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-text-faint text-[11px]">{String(year)}</span>
          <ChevronRight
            className={cn(
              "transition-transform duration-200",
              isExpanded ? "text-text-ghost rotate-90" : "text-text-footer"
            )}
            size={14}
          />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{
              height: 0,
              opacity: 0,
              transition: { duration: 0.15, ease: "easeIn" },
            }}
            initial={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <div className="border-border-default bg-surface-inset border-t py-4 pr-[18px] pl-[56px]">
              <p className="text-text-dim mb-3.5 text-[13px] leading-[1.6]">
                {description}
              </p>

              <div className="mb-3.5">
                <span className="border-border-subtle bg-surface-hover text-text-faint rounded-[3px] border px-2 py-px text-[10px]">
                  {capitalizeType(type)}
                </span>
              </div>

              {(github || link) && (
                <div className="flex gap-4">
                  {github && (
                    <a
                      className="border-link-underline text-link hover:text-text-muted border-b pb-px text-[11px] transition-colors duration-150"
                      href={github}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      GitHub &rarr;
                    </a>
                  )}
                  {link && (
                    <a
                      className="border-link-underline text-link hover:text-text-muted border-b pb-px text-[11px] transition-colors duration-150"
                      href={link}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      Live &rarr;
                    </a>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function capitalizeType(type: string): string {
  if (type === "ux") return "UX";
  return type.charAt(0).toUpperCase() + type.slice(1);
}
