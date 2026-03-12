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

function capitalizeType(type: string): string {
  if (type === "ux") return "UX";
  return type.charAt(0).toUpperCase() + type.slice(1);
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
        "border-l-2 transition-colors duration-150",
        isExpanded ? "border-border-row-active" : "border-border-row",
      )}
    >
      <button
        onClick={onToggle}
        aria-expanded={isExpanded}
        className={cn(
          "flex w-full cursor-pointer items-center justify-between px-[18px] py-[14px] text-left transition-colors duration-150",
          isExpanded
            ? "bg-surface-hover"
            : "bg-surface hover:bg-surface-hover hover:border-l-border-row-active",
        )}
      >
        <div className="flex items-center gap-3.5">
          <span className="min-w-[28px] font-mono text-[12px] text-text-faint">
            {rowNumber}
          </span>
          <span
            className={cn(
              "text-[14px]",
              isExpanded
                ? "font-medium text-text-secondary"
                : "text-text-body",
            )}
          >
            {title}
          </span>
          <span className="rounded-[3px] border border-border-subtle bg-surface-hover px-2 py-px text-[10px] text-text-faint">
            {capitalizeType(type)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-text-faint">
            {String(year)}
          </span>
          <ChevronRight
            size={14}
            className={cn(
              "transition-transform duration-200",
              isExpanded
                ? "rotate-90 text-text-ghost"
                : "text-text-footer",
            )}
          />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0, transition: { duration: 0.15, ease: "easeIn" } }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="border-t border-border-default bg-surface-inset py-4 pr-[18px] pl-[56px]">
              <p className="mb-3.5 text-[13px] leading-[1.6] text-text-dim">
                {description}
              </p>

              <div className="mb-3.5">
                <span className="rounded-[3px] border border-border-subtle bg-surface-hover px-2 py-px text-[10px] text-text-faint">
                  {capitalizeType(type)}
                </span>
              </div>

              {(github || link) && (
                <div className="flex gap-4">
                  {github && (
                    <a
                      href={github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border-b border-link-underline pb-px text-[11px] text-link transition-colors duration-150 hover:text-text-muted"
                    >
                      GitHub &rarr;
                    </a>
                  )}
                  {link && (
                    <a
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border-b border-link-underline pb-px text-[11px] text-link transition-colors duration-150 hover:text-text-muted"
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
