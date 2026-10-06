import {
  portfolioCardAlt,
  portfolioCardSize,
  renderPortfolioCard,
} from "@/lib/og/portfolio-card";

export const alt = portfolioCardAlt("en");
export const size = portfolioCardSize;
export const contentType = "image/png";

export default function Image() {
  return renderPortfolioCard("en");
}
