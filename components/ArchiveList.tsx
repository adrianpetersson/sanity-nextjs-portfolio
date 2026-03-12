"use client";

import { useState } from "react";
import { motion } from "framer-motion";

import ArchiveRow from "./ArchiveRow";
import { staggerContainer, staggerItem } from "../utility/animations";
import { type Project } from "@/types/project";

interface ArchiveListProps {
  projects: Project[];
}

export default function ArchiveList({ projects }: ArchiveListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const sorted = [...projects].sort((a, b) => {
    if (a.id != null && b.id != null) return a.id - b.id;
    if (a.id != null) return -1;
    if (b.id != null) return 1;
    return (b.year ?? 0) - (a.year ?? 0);
  });

  return (
    <section className="mx-auto max-w-[720px] px-8 pt-8 pb-12 max-[720px]:px-5">
      {/* Header */}
      <div className="mb-5 flex items-center gap-2.5">
        <span className="text-[11px] font-medium uppercase tracking-[1.5px] text-text-ghost">
          Projects
        </span>
        <div className="h-px flex-1 bg-border-default" />
        <span className="text-[11px] text-text-footer">
          {sorted.length} archived
        </span>
      </div>

      {/* Rows */}
      <motion.div
        className="flex flex-col gap-px"
        initial="hidden"
        animate="visible"
        variants={staggerContainer}
      >
        {sorted.map((project, i) => (
          <motion.div key={project._id} variants={staggerItem}>
            <ArchiveRow
              title={project.title}
              description={project.description}
              type={project.type}
              year={project.year}
              github={project.github}
              link={project.link}
              index={project.id ?? i + 1}
              isExpanded={expandedId === project._id}
              onToggle={() =>
                setExpandedId(
                  expandedId === project._id ? null : project._id,
                )
              }
            />
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
