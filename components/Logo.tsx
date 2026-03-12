import LogoSvg from "../assets/images/logo.svg";

interface LogoProps {
  size: number;
}

export default function Logo({ size }: LogoProps) {
  return <LogoSvg height={size} width={size} />;
}
