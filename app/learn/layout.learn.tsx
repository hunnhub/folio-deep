import type { Metadata } from "next";
import type { ReactNode } from "react";
import { isLearnPublic } from "@/lib/learn-visibility";
import { BackToTop } from "@/components/back-to-top";

export const metadata: Metadata = isLearnPublic()
  ? {}
  : {
      robots: {
        index: false,
        follow: false,
        nocache: true,
        googleBot: {
          index: false,
          follow: false,
          noimageindex: true,
        },
      },
    };

export default function LearnLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <BackToTop />
    </>
  );
}
