import { ViewTransition, type ReactNode } from "react";

const through = { pupil: "pupil", default: "none" };

/** Links tagged "pupil" open the next page through a widening pupil. */
export default function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={through} exit={through} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
