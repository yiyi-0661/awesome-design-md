"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

// Don't download the whole archive just because its dates are visible.
export function IssueLink(props: ComponentProps<typeof Link>) {
  const [intent, setIntent] = useState(false);
  const prepare = () => setIntent(true);
  return <Link {...props} prefetch={intent ? null : false}
    onMouseEnter={prepare} onFocus={prepare} onTouchStart={prepare} />;
}
