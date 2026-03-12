"use client";

import { motion } from "framer-motion";
import { useState } from "react";

import { type Project } from "@/types/project";

import { staggerContainer, staggerItem } from "../utility/animations";
import ArchiveRow from "./ArchiveRow";

interface ArchiveListProps {
  projects: Project[];
}

export default function ArchiveList({ projects }: ArchiveListProps) {
  const [expandedId, setExpandedId] = useState<null | string>(null);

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
        <span className="text-text-ghost text-[11px] font-medium tracking-[1.5px] uppercase">
          Projects
        </span>
        <div className="bg-border-default h-px flex-1" />
        <span className="text-text-footer text-[11px]">
          {sorted.length} archived
        </span>
      </div>

      {/* Rows */}
      <motion.div
        animate="visible"
        className="flex flex-col gap-px"
        initial="hidden"
        variants={staggerContainer}
      >
        {sorted.map((project, i) => (
          <motion.div key={project._id} variants={staggerItem}>
            <ArchiveRow
              description={project.description}
              github={project.github}
              index={project.id ?? i + 1}
              isExpanded={expandedId === project._id}
              link={project.link}
              onToggle={() =>
                setExpandedId(expandedId === project._id ? null : project._id)
              }
              title={project.title}
              type={project.type}
              year={project.year}
            />
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
