"use client";

import { motion } from "framer-motion";

import { fadeIn } from "../utility/animations";
import Logo from "./Logo";

export default function Hero() {
  return (
    <motion.section
      animate="visible"
      className="mx-auto max-w-[720px] px-8 pt-14 pb-0 max-[720px]:px-5"
      initial="hidden"
      variants={fadeIn}
    >
      {/* Profile row */}
      <div className="mb-4 flex items-center gap-4 max-[480px]:flex-col max-[480px]:items-start">
        <Logo size={48} />
        <div>
          <h1 className="text-text-primary text-[20px] leading-tight font-medium tracking-[-0.3px]">
            Adrian Petersson
          </h1>
          <p className="text-text-subtle mt-0.5 text-[13px] leading-tight">
            Frontend Developer
          </p>
        </div>
      </div>

      {/* Bio */}
      <p className="text-text-muted mb-4 max-w-[460px] text-[13px] leading-[1.6]">
        Frontend developer with 5 years of experience building e-commerce and
        mobile products with Next.js, React, and TypeScript.
      </p>

      {/* Location + Links */}
      <div className="flex items-center gap-5">
        <span className="border-border-subtle bg-surface text-text-faint rounded-[3px] border px-2 py-px text-[11px]">
          Lund, Sweden
        </span>
        <a
          className="border-link-underline text-link hover:text-text-muted border-b pb-px text-[12px] transition-colors duration-150"
          href="https://github.com/adrianpetersson"
          rel="noopener noreferrer"
          target="_blank"
        >
          GitHub
        </a>
        <a
          className="border-link-underline text-link hover:text-text-muted border-b pb-px text-[12px] transition-colors duration-150"
          href="https://www.linkedin.com/in/adrian-petersson-65b746216/"
          rel="noopener noreferrer"
          target="_blank"
        >
          LinkedIn
        </a>
      </div>

      {/* Divider */}
      <div className="bg-border-default mt-10 h-px" />
    </motion.section>
  );
}
