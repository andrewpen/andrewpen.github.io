export type EssayRuleKey = "BLUE" | "PINK" | "CYAN" | "MINT" | "DEEP";

export type InlineNode =
  | { type: "text"; text: string }
  | { type: "em"; text: string }
  | { type: "strong"; text: string }
  | { type: "code"; text: string }
  | { type: "link"; text: string; href: string };

export type EssayBlock =
  | { type: "paragraph"; children: InlineNode[] }
  | {
      type: "heading";
      id: string;
      text: string;
      accent: "blue" | "pink" | "cyan" | "deep";
    }
  | {
      type: "figure";
      src: string;
      alt: string;
      caption?: string;
      width?: number;
      height?: number;
      isTop?: boolean;
    }
  | {
      type: "blockquote";
      children: InlineNode[];
      accent?: "mint" | "cyan";
    }
  | {
      type: "table";
      headers: string[];
      rows: InlineNode[][][];
    };

export interface EssayDocument {
  slug: string;
  title: string;
  excerpt: string;
  publishedDate: string;
  date: string;
  railLabel: string;
  words: string;
  readTime: string;
  rule: EssayRuleKey;
  featureWord?: string;
  sections: { id: string; title: string }[];
  blocks: EssayBlock[];
}
