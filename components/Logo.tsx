import React from "react";

import LogoSvg from "../assets/images/logo.svg";

interface LogoProps {
  size: number;
}

export default function Logo({ size }: LogoProps): React.ReactElement {
  return <LogoSvg height={size} width={size} />;
}
