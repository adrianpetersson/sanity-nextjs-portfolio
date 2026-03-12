"use client";

import { motion } from "framer-motion";

import Logo from "./Logo";
import { fadeIn } from "../utility/animations";

export default function Hero() {
  return (
    <motion.section
      className="mx-auto max-w-[720px] px-8 pt-14 pb-0 max-[720px]:px-5"
      initial="hidden"
      animate="visible"
      variants={fadeIn}
    >
      {/* Profile row */}
      <div className="mb-4 flex items-center gap-4 max-[480px]:flex-col max-[480px]:items-start">
        <Logo size={48} />
        <div>
          <h1 className="text-[20px] font-medium leading-tight tracking-[-0.3px] text-text-primary">
            Adrian Petersson
          </h1>
          <p className="mt-0.5 text-[13px] leading-tight text-text-subtle">
            Frontend Developer
          </p>
        </div>
      </div>

      {/* Bio */}
      <p className="mb-4 max-w-[460px] text-[13px] leading-[1.6] text-text-muted">
        Building things for the web. Focused on React, TypeScript, and making
        interfaces that feel right.
      </p>

      {/* Links */}
      <div className="flex gap-5">
        <a
          href="https://github.com/adrianpetersson"
          target="_blank"
          rel="noopener noreferrer"
          className="border-b border-link-underline pb-px text-[12px] text-link transition-colors duration-150 hover:text-text-muted"
        >
          GitHub
        </a>
        <a
          href="https://linkedin.com/in/adrianpetersson"
          target="_blank"
          rel="noopener noreferrer"
          className="border-b border-link-underline pb-px text-[12px] text-link transition-colors duration-150 hover:text-text-muted"
        >
          LinkedIn
        </a>
        <a
          href="mailto:adrian@example.com"
          className="border-b border-link-underline pb-px text-[12px] text-link transition-colors duration-150 hover:text-text-muted"
        >
          Email
        </a>
      </div>

      {/* Divider */}
      <div className="mt-10 h-px bg-border-default" />
    </motion.section>
  );
}
