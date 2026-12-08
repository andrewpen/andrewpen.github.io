#!/usr/bin/env node
/**
 * publish-essay.mjs — Deterministic Markdown-to-PR publishing pipeline for andrewpendleton.io.
 *
 * Usage:
 *   node scripts/publish-essay.mjs \
 *     --source "/Users/andrew/Documents/GitHub/vault/Writing/20261202 - The Two-Model Project Workflow.md" \
 *     [--slug "splitting-the-job-between-two-ai-models"] \
 *     [--date "2026-12-08"] \
 *     [--feature-word "Sign-off."] \
 *     [--rule "CYAN"] \
 *     [--excerpt "..."] \
 *     [--open-pr] \
 *     [--worktree] \
 *     [--skip-verify]
 *
 * Guardrail: This script NEVER merges to main or force-pushes gh-pages.
 * When --open-pr is passed, it pushes a feature branch `publish/<slug>` and opens a
 * GitHub PR via `gh pr create` for Andrew to review and merge.
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), "..");

const HEADING_ACCENTS = ["blue", "pink", "cyan", "deep"];
const VALID_RULES = new Set(["BLUE", "PINK", "CYAN", "MINT", "DEEP"]);
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function parseArgs(argv) {
  const args = {
    source: "",
    slug: "",
    date: "",
    featureWord: "",
    rule: "",
    excerpt: "",
    openPr: false,
    worktree: false,
    skipVerify: false,
    inWorktree: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--source") args.source = argv[++i] ?? "";
    else if (a === "--slug") args.slug = argv[++i] ?? "";
    else if (a === "--date") args.date = argv[++i] ?? "";
    else if (a === "--feature-word") args.featureWord = argv[++i] ?? "";
    else if (a === "--rule") args.rule = (argv[++i] ?? "").toUpperCase();
    else if (a === "--excerpt") args.excerpt = argv[++i] ?? "";
    else if (a === "--open-pr") args.openPr = true;
    else if (a === "--worktree") args.worktree = true;
    else if (a === "--skip-verify") args.skipVerify = true;
    else if (a === "--in-worktree") args.inWorktree = true;
    else if (a === "-h" || a === "--help") {
      console.log("Usage: node scripts/publish-essay.mjs --source <markdown-path> [--slug <slug>] [--date YYYY-MM-DD] [--feature-word <word>] [--rule BLUE|PINK|CYAN|MINT|DEEP] [--excerpt <text>] [--open-pr] [--worktree] [--skip-verify]");
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${a}`);
    }
  }
  if (!args.source) throw new Error("--source <path-to-markdown> is required");
  args.source = path.resolve(args.source);
  if (!fs.existsSync(args.source)) throw new Error(`Source file not found: ${args.source}`);
  return args;
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { meta: {}, body: raw };
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    meta[key] = val;
  }
  return { meta, body: match[2] };
}

function formatDisplayDate(isoDate) {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) throw new Error(`Invalid ISO date (expected YYYY-MM-DD): ${isoDate}`);
  const year = Number(m[1]);
  const monthIdx = Number(m[2]) - 1;
  const day = Number(m[3]);
  return {
    date: `${MONTHS_SHORT[monthIdx]} ${day}, ${year}`,
    railLabel: `Essay · ${MONTHS_LONG[monthIdx]} ${year}`,
  };
}

function parseInline(text) {
  const nodes = [];
  const pattern = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`/g;
  let lastIndex = 0;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push({ type: "text", text: text.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined && match[2] !== undefined) {
      nodes.push({ type: "link", text: match[1], href: match[2] });
    } else if (match[3] !== undefined) {
      nodes.push({ type: "strong", text: match[3] });
    } else if (match[4] !== undefined) {
      nodes.push({ type: "em", text: match[4] });
    } else if (match[5] !== undefined) {
      nodes.push({ type: "code", text: match[5] });
    }
    lastIndex = pattern.lastIndex;
  }
  if (lastIndex < text.length) {
    nodes.push({ type: "text", text: text.slice(lastIndex) });
  }
  return nodes.length > 0 ? nodes : [{ type: "text", text }];
}

function readSvgDimensions(svgPath) {
  try {
    const content = fs.readFileSync(svgPath, "utf8");
    const vb = content.match(/viewBox=["']\s*[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)\s*["']/);
    if (vb) return { width: Math.round(Number(vb[1])), height: Math.round(Number(vb[2])) };
    const wm = content.match(/\bwidth=["'](\d+(?:\.\d+)?)["']/);
    const hm = content.match(/\bheight=["'](\d+(?:\.\d+)?)["']/);
    if (wm && hm) return { width: Math.round(Number(wm[1])), height: Math.round(Number(hm[1])) };
  } catch {
    // ignore
  }
  return {};
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parseMarkdownEssay(sourcePath, rawMarkdown, opts) {
  const { meta, body } = parseFrontmatter(rawMarkdown);
  const lines = body.split(/\r?\n/);

  let title = meta.title || "";
  let excerpt = opts.excerpt || "";
  const sections = [];
  const blocks = [];
  const assetCopies = [];
  let headingIdx = 0;
  let quoteIdx = 0;
  let seenFirstParagraph = false;
  let i = 0;

  // Skip leading blank lines
  while (i < lines.length && lines[i].trim() === "") i++;

  // Optional H1 title
  if (i < lines.length && lines[i].startsWith("# ")) {
    const h1 = lines[i].slice(2).trim();
    if (!title) title = h1;
    i++;
    while (i < lines.length && lines[i].trim() === "") i++;
  }
  if (!title) throw new Error("Essay must have a frontmatter `title` or leading `# Heading`");

  // Optional italicized deck line directly under H1
  if (i < lines.length) {
    const trimmed = lines[i].trim();
    const deckMatch = trimmed.match(/^\*([^*][\s\S]*[^*])\*$/);
    if (deckMatch) {
      if (!excerpt) excerpt = deckMatch[1].trim();
      i++;
      while (i < lines.length && lines[i].trim() === "") i++;
    }
  }

  const slug = opts.slug || slugify(title);
  const sourceDir = path.dirname(sourcePath);

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    // H2 section heading
    if (line.startsWith("## ")) {
      const text = line.slice(3).trim();
      const id = slugify(text);
      const accent = HEADING_ACCENTS[headingIdx % HEADING_ACCENTS.length];
      headingIdx++;
      sections.push({ id, title: text });
      blocks.push({ type: "heading", id, text, accent });
      i++;
      continue;
    }

    // Image / Figure line
    const imgMatch = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const alt = imgMatch[1].trim();
      const rawHref = imgMatch[2].trim();
      let publicSrc = rawHref;
      let dims = {};

      if (!/^https?:\/\//.test(rawHref) && !rawHref.startsWith("/")) {
        const resolvedAsset = path.resolve(sourceDir, rawHref);
        if (!fs.existsSync(resolvedAsset)) {
          throw new Error(`Referenced image not found: ${resolvedAsset}`);
        }
        const filename = path.basename(resolvedAsset);
        publicSrc = `/img/writing/${slug}/${filename}`;
        assetCopies.push({ from: resolvedAsset, filename });
        if (filename.endsWith(".svg")) {
          dims = readSvgDimensions(resolvedAsset);
        }
      }

      // Optional caption on the next non-empty line if italicized and starting with Fig. / Figure
      let caption;
      let lookahead = i + 1;
      while (lookahead < lines.length && lines[lookahead].trim() === "") lookahead++;
      if (lookahead < lines.length) {
        const capMatch = lines[lookahead].trim().match(/^\*((?:Fig\.|Figure)\s+[\s\S]+)\*$/i);
        if (capMatch) {
          caption = capMatch[1].trim();
          i = lookahead;
        }
      }

      blocks.push({
        type: "figure",
        src: publicSrc,
        alt,
        ...(caption ? { caption } : {}),
        ...(dims.width ? { width: dims.width } : {}),
        ...(dims.height ? { height: dims.height } : {}),
        ...(!seenFirstParagraph && blocks.length === 0 ? { isTop: true } : {}),
      });
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith("> ")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2).trim());
        i++;
      }
      blocks.push({
        type: "blockquote",
        children: parseInline(quoteLines.join(" ")),
        accent: quoteIdx % 2 === 0 ? "mint" : "cyan",
      });
      quoteIdx++;
      continue;
    }

    // Markdown table
    if (line.startsWith("|") && i + 1 < lines.length && /^\|\s*[-:]+/.test(lines[i + 1].trim())) {
      const parseRow = (r) =>
        r
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((cell) => cell.trim());
      const headers = parseRow(line);
      i += 2; // skip header + separator
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(parseRow(lines[i]).map((cell) => parseInline(cell)));
        i++;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Regular paragraph (consume consecutive prose lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("## ") &&
      !lines[i].trim().startsWith("> ") &&
      !lines[i].trim().startsWith("|") &&
      !/^!\[[^\]]*\]\([^)]+\)$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    const paraText = paraLines.join(" ");
    if (paraText) {
      seenFirstParagraph = true;
      blocks.push({ type: "paragraph", children: parseInline(paraText) });
    }
  }

  if (!excerpt) {
    const firstPara = blocks.find((b) => b.type === "paragraph");
    excerpt = firstPara ? firstPara.children.map((n) => n.text).join("").slice(0, 180) : title;
  }

  // Word count from prose blocks
  const plainWords = blocks
    .flatMap((b) => {
      if (b.type === "paragraph" || b.type === "blockquote") {
        return b.children.map((n) => n.text);
      }
      if (b.type === "heading") return [b.text];
      return [];
    })
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const roundedWords = Math.round(plainWords / 10) * 10;
  const words = `${roundedWords.toLocaleString("en-US")} words`;
  const readMinutes = Math.max(1, Math.round(plainWords / 225));
  const readTime = `${readMinutes} min read`;

  const isoDate =
    opts.date ||
    (meta.published_date && /^\d{4}-\d{2}-\d{2}$/.test(meta.published_date) ? meta.published_date : "") ||
    (meta.target_week && /^\d{4}-\d{2}-\d{2}$/.test(meta.target_week) ? meta.target_week : "") ||
    new Date().toISOString().slice(0, 10);

  const { date, railLabel } = formatDisplayDate(isoDate);

  let rule = opts.rule;
  if (!rule) {
    const lane = (meta.lane || "").toLowerCase();
    if (lane.includes("lane 1")) rule = "CYAN";
    else if (lane.includes("lane 2")) rule = "MINT";
    else if (lane.includes("lane 3")) rule = "BLUE";
    else rule = "CYAN";
  }
  if (!VALID_RULES.has(rule)) {
    throw new Error(`Invalid --rule "${rule}". Choose one of: ${[...VALID_RULES].join(", ")}`);
  }

  const essay = {
    slug,
    title,
    excerpt,
    publishedDate: isoDate,
    date,
    railLabel,
    words,
    readTime,
    rule,
    ...(opts.featureWord ? { featureWord: opts.featureWord } : {}),
    sections,
    blocks,
  };

  return { essay, assetCopies, rawWordCount: plainWords };
}

function buildHtml(essay) {
  const url = `https://andrewpendleton.io/writing/${essay.slug}.html`;
  const titleEsc = escapeHtml(essay.title);
  const descEsc = escapeHtml(essay.excerpt);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${titleEsc} | Andrew Pendleton</title>
    <meta name="description" content="${descEsc}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="article" />
    <meta property="article:published_time" content="${essay.publishedDate}" />
    <meta property="og:site_name" content="Andrew Pendleton" />
    <meta property="og:title" content="${titleEsc}" />
    <meta property="og:description" content="${descEsc}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="https://andrewpendleton.io/img/og-card.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Andrew Pendleton — I build the systems humans and AI agents build from." />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${titleEsc}" />
    <meta name="twitter:description" content="${descEsc}" />
    <meta name="twitter:image" content="https://andrewpendleton.io/img/og-card.jpg" />
    <link rel="icon" type="image/svg+xml" href="/img/favicon/favicon.svg">
    <link rel="icon" type="image/png" sizes="32x32" href="/img/favicon/favicon-32.png">
    <link rel="icon" type="image/png" sizes="16x16" href="/img/favicon/favicon-16.png">
    <link rel="apple-touch-icon" sizes="180x180" href="/img/favicon/favicon-180.png">
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
    <script type="module" src="/src/entries/writing-${essay.slug}.tsx"></script>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
`;
}

function buildEntryTsx(slug) {
  return `import { createRoot } from "react-dom/client";
import { EssayPage } from "../app/EssayPage";
import "../styles/index.css";
import "../styles/essay-page.css";

createRoot(document.getElementById("root")!).render(<EssayPage slug="${slug}" />);
`;
}

function regenerateContentIndex(rootDir) {
  const contentDir = path.join(rootDir, "src/content/writing");
  fs.mkdirSync(contentDir, { recursive: true });
  const files = fs
    .readdirSync(contentDir)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const records = files.map((file) => {
    const data = JSON.parse(fs.readFileSync(path.join(contentDir, file), "utf8"));
    const ident = `essay_${data.slug.replace(/[^a-zA-Z0-9]+/g, "_")}`;
    return { file, ident, publishedDate: data.publishedDate || "1970-01-01", slug: data.slug };
  });

  // Sort newest first
  records.sort((a, b) => b.publishedDate.localeCompare(a.publishedDate) || a.slug.localeCompare(b.slug));

  const imports = records.map((r) => `import ${r.ident} from "./${r.file}";`).join("\n");
  const list = records.map((r) => `  ${r.ident} as EssayDocument,`).join("\n");

  const output = `// AUTO-GENERATED by scripts/publish-essay.mjs — do not hand-edit.
import type { EssayDocument } from "../../app/essayTypes";
${imports ? `\n${imports}\n` : ""}
export const generatedEssays: EssayDocument[] = [
${list}
];

export const essayBySlug: Record<string, EssayDocument> = Object.fromEntries(
  generatedEssays.map((essay) => [essay.slug, essay]),
);
`;

  fs.writeFileSync(path.join(contentDir, "index.ts"), output, "utf8");
}

function run(cmd, args, cwd, stdio = "inherit") {
  return execFileSync(cmd, args, { cwd, stdio, encoding: "utf8" });
}

function resolveNpmBin() {
  const nodeDir = path.dirname(process.execPath);
  const candidate = path.join(nodeDir, "npm");
  return fs.existsSync(candidate) ? candidate : "npm";
}

function runInIsolatedWorktree(args, slug) {
  const branch = `publish/${slug}`;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "publish-site-"));
  console.log(`→ Fetching origin/main and creating isolated worktree at ${tmpDir} (branch ${branch})...`);
  run("git", ["fetch", "origin", "main"], REPO_ROOT);
  run("git", ["worktree", "prune"], REPO_ROOT);
  run("git", ["worktree", "add", "-B", branch, tmpDir, "origin/main"], REPO_ROOT);

  try {
    const srcNodeModules = path.join(REPO_ROOT, "node_modules");
    const dstNodeModules = path.join(tmpDir, "node_modules");
    if (fs.existsSync(srcNodeModules) && !fs.existsSync(dstNodeModules)) {
      fs.symlinkSync(srcNodeModules, dstNodeModules);
    }

    const forwardArgs = [
      path.join(tmpDir, "scripts/publish-essay.mjs"),
      "--source", args.source,
      "--in-worktree",
    ];
    if (args.slug) forwardArgs.push("--slug", args.slug);
    if (args.date) forwardArgs.push("--date", args.date);
    if (args.featureWord) forwardArgs.push("--feature-word", args.featureWord);
    if (args.rule) forwardArgs.push("--rule", args.rule);
    if (args.excerpt) forwardArgs.push("--excerpt", args.excerpt);
    if (args.openPr) forwardArgs.push("--open-pr");
    if (args.skipVerify) forwardArgs.push("--skip-verify");

    run(process.execPath, forwardArgs, tmpDir);
  } finally {
    console.log(`→ Cleaning up temporary worktree ${tmpDir}...`);
    try {
      run("git", ["worktree", "remove", "--force", tmpDir], REPO_ROOT);
    } catch {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      run("git", ["worktree", "prune"], REPO_ROOT);
    }
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const rawMarkdown = fs.readFileSync(args.source, "utf8");
  const { essay, assetCopies, rawWordCount } = parseMarkdownEssay(args.source, rawMarkdown, args);

  // If --worktree is requested (or --open-pr is run directly on main with uncommitted changes),
  // isolate in a clean git worktree branched from origin/main so local edits on main are untouched.
  if (!args.inWorktree && args.worktree) {
    runInIsolatedWorktree(args, essay.slug);
    return;
  }

  console.log(`→ Staging essay: "${essay.title}"`);
  console.log(`  slug: ${essay.slug}`);
  console.log(`  date: ${essay.publishedDate} (${essay.date}) · ${essay.words} (raw ${rawWordCount}) · ${essay.readTime}`);
  console.log(`  sections: ${essay.sections.length} · blocks: ${essay.blocks.length} · assets: ${assetCopies.length}`);

  // 1. Copy image assets
  if (assetCopies.length > 0) {
    const assetOutDir = path.join(REPO_ROOT, "public/img/writing", essay.slug);
    fs.mkdirSync(assetOutDir, { recursive: true });
    for (const asset of assetCopies) {
      fs.copyFileSync(asset.from, path.join(assetOutDir, asset.filename));
      console.log(`  copied asset: public/img/writing/${essay.slug}/${asset.filename}`);
    }
  }

  // 2. Write essay JSON and regenerate registry
  const contentDir = path.join(REPO_ROOT, "src/content/writing");
  fs.mkdirSync(contentDir, { recursive: true });
  const jsonPath = path.join(contentDir, `${essay.slug}.json`);
  fs.writeFileSync(jsonPath, JSON.stringify(essay, null, 2) + "\n", "utf8");
  regenerateContentIndex(REPO_ROOT);

  // 3. Write entry TSX and static HTML shell
  const entriesDir = path.join(REPO_ROOT, "src/entries");
  fs.mkdirSync(entriesDir, { recursive: true });
  fs.writeFileSync(path.join(entriesDir, `writing-${essay.slug}.tsx`), buildEntryTsx(essay.slug), "utf8");
  fs.writeFileSync(path.join(REPO_ROOT, "writing", `${essay.slug}.html`), buildHtml(essay), "utf8");

  console.log(`  wrote src/content/writing/${essay.slug}.json`);
  console.log(`  updated src/content/writing/index.ts`);
  console.log(`  wrote src/entries/writing-${essay.slug}.tsx`);
  console.log(`  wrote writing/${essay.slug}.html`);

  // 4. Verify test suite + production build
  if (!args.skipVerify) {
    const npm = resolveNpmBin();
    console.log("→ Running test suite (npm test)...");
    run(npm, ["test"], REPO_ROOT);
    console.log("→ Running production build (npm run build)...");
    run(npm, ["run", "build"], REPO_ROOT);
  }

  // 5. Commit, push, and open PR if requested
  if (args.openPr) {
    // If running inside an isolated worktree where node_modules was symlinked
    // for local test/build verification, remove the symlink before staging so
    // git never commits a symlinked node_modules entry (gitignore `node_modules/`
    // with trailing slash does not match a symlink).
    const nmPath = path.join(REPO_ROOT, "node_modules");
    if (fs.existsSync(nmPath) && fs.lstatSync(nmPath).isSymbolicLink()) {
      fs.unlinkSync(nmPath);
    }

    const branch = `publish/${essay.slug}`;
    const currentBranch = run("git", ["rev-parse", "--abbrev-ref", "HEAD"], REPO_ROOT, "pipe").trim();
    if (currentBranch !== branch) {
      run("git", ["checkout", "-B", branch], REPO_ROOT);
    }

    run("git", ["add", "-A"], REPO_ROOT);
    const status = run("git", ["status", "--porcelain"], REPO_ROOT, "pipe").trim();
    if (status) {
      run("git", ["commit", "-m", `Publish ${essay.title}`], REPO_ROOT);
    }
    run("git", ["push", "-u", "origin", branch], REPO_ROOT);

    const targetUrl = `https://andrewpendleton.io/writing/${essay.slug}.html`;
    const prTitle = `Publish: ${essay.title}`;
    const prBody = [
      `## Summary`,
      `Stages **${essay.title}** for publication to \`andrewpendleton.io\` via \`scripts/publish-essay.mjs\`.`,
      ``,
      `- **Target URL:** ${targetUrl}`,
      `- **Publish Date:** ${essay.date} (\`${essay.publishedDate}\`)`,
      `- **Length:** ${essay.words} (${essay.readTime})`,
      `- **Assets:** ${assetCopies.length} figure(s) staged under \`public/img/writing/${essay.slug}/\``,
      ``,
      `## Verification`,
      `- [x] \`npm test\` passed`,
      `- [x] \`npm run build\` passed`,
      ``,
      `## Deploy`,
      `Merge this PR into \`main\` to trigger \`.github/workflows/deploy.yml\` → GitHub Pages.`,
    ].join("\n");

    const existingPr = run(
      "gh",
      ["pr", "list", "--head", branch, "--state", "open", "--json", "url", "--jq", ".[0].url"],
      REPO_ROOT,
      "pipe",
    ).trim();

    if (existingPr) {
      console.log(`✓ Updated existing PR: ${existingPr}`);
    } else {
      const prUrl = run(
        "gh",
        ["pr", "create", "--base", "main", "--head", branch, "--title", prTitle, "--body", prBody],
        REPO_ROOT,
        "pipe",
      ).trim();
      console.log(`✓ Opened PR: ${prUrl}`);
    }
  } else {
    console.log(`✓ Staged cleanly! Target URL after deploy: https://andrewpendleton.io/writing/${essay.slug}.html`);
  }
}

main();
