"use client";

import type { ReactNode } from "react";

export function PaperContents({ children }: { children: ReactNode }) {
  return (
    <div id="paper-contents" popover="auto" onClick={(event) => {
      if ((event.target as Element).closest("a")) event.currentTarget.hidePopover();
    }}>
      {children}
    </div>
  );
}
