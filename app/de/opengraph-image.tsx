import {
  portfolioCardAlt,
  portfolioCardSize,
  renderPortfolioCard,
} from "@/lib/og/portfolio-card";

export const alt = portfolioCardAlt("de");
export const size = portfolioCardSize;
export const contentType = "image/png";

export default function Image() {
  return renderPortfolioCard("de");
}
