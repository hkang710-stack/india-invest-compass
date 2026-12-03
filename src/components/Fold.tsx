import type { ReactNode } from "react";

/** 필요할 때만 펼쳐 보는 상세 정보 (기본은 접힘) */
export default function Fold({
  label,
  children,
  className,
  open,
}: {
  label: ReactNode;
  children: ReactNode;
  className?: string;
  open?: boolean;
}) {
  return (
    <details className={`fold${className ? ` ${className}` : ""}`} open={open}>
      <summary>{label}</summary>
      <div className="fold-body">{children}</div>
    </details>
  );
}
