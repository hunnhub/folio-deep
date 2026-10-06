import EssayImage, {
  generateStaticParams as essayParams,
} from "@/app/(site)/writing/[slug]/opengraph-image";

// An essay shares one card in both languages: its text is English either way.
export const alt = "An essay by Deepak Kumar Khatri";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return essayParams();
}

export default EssayImage;
