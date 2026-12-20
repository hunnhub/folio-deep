import type { SVGProps } from "react";
import type { SearchDocType } from "@/lib/search-index";

type IconProps = SVGProps<SVGSVGElement>;

function IconBase({ children, className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </IconBase>
  );
}

function PageIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </IconBase>
  );
}

function PostIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4" />
      <path d="M9.5 12h5" />
      <path d="M9.5 16h5" />
    </IconBase>
  );
}

function SectionIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M5 9h14" />
      <path d="M5 15h14" />
      <path d="M10 4 8 20" />
      <path d="m16 4-2 16" />
    </IconBase>
  );
}

function TagIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M13.2 3H4v9.2L11.8 20a1.7 1.7 0 0 0 2.4 0l5.8-5.8a1.7 1.7 0 0 0 0-2.4Z" />
      <path d="M8.5 8.5h.01" />
    </IconBase>
  );
}

function GuideIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 6.5v15" />
      <path d="M12 6.5A4.5 4.5 0 0 0 7.5 4H4v15h3.5A4.5 4.5 0 0 1 12 21.5" />
      <path d="M12 6.5A4.5 4.5 0 0 1 16.5 4H20v15h-3.5A4.5 4.5 0 0 0 12 21.5" />
    </IconBase>
  );
}

function LessonIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M7 3h10v18l-5-4-5 4z" />
    </IconBase>
  );
}

function ProjectIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="m8 8-4 4 4 4" />
      <path d="m16 8 4 4-4 4" />
    </IconBase>
  );
}

const GLYPHS: Record<SearchDocType, (props: IconProps) => React.JSX.Element> = {
  page: PageIcon,
  post: PostIcon,
  section: SectionIcon,
  tag: TagIcon,
  guide: GuideIcon,
  lesson: LessonIcon,
  project: ProjectIcon,
};

export function TypeGlyph({
  type,
  className,
}: {
  type: SearchDocType;
  className?: string;
}) {
  const Glyph = GLYPHS[type];
  return <Glyph className={className} />;
}
