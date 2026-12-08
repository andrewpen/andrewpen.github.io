import { Fragment } from "react";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { Subscribe } from "./components/Subscribe";
import { hero, posts } from "./content";
import { chrome, destination, hrefFor } from "./destinations";
import { essayBySlug } from "../content/writing";
import type { EssayBlock, EssayDocument, InlineNode } from "./essayTypes";

const navLinks = chrome(
  ["home", "writing-index", "speaking", "resume"],
  "writing-post",
  "writing-index",
);
const footerLinks = chrome(["home", "linkedin", "email", "resume"], "writing-post");
const writingIndex = hrefFor(destination("writing-index"), "writing-post");
const home = hrefFor(destination("home"), "writing-post");

function renderInline(nodes: InlineNode[]) {
  return nodes.map((node, index) => {
    switch (node.type) {
      case "text":
        return <Fragment key={index}>{node.text}</Fragment>;
      case "em":
        return <em key={index}>{node.text}</em>;
      case "strong":
        return <strong key={index}>{node.text}</strong>;
      case "code":
        return <code key={index}>{node.text}</code>;
      case "link": {
        const external = /^https?:\/\//.test(node.href);
        return (
          <a
            key={index}
            href={node.href}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {node.text}
          </a>
        );
      }
    }
  });
}

function renderBlock(block: EssayBlock, index: number) {
  switch (block.type) {
    case "paragraph":
      return <p key={index}>{renderInline(block.children)}</p>;
    case "heading":
      return (
        <h2 key={block.id} id={block.id} className={`essay-h2-${block.accent}`}>
          {block.text}
        </h2>
      );
    case "figure":
      return (
        <figure
          key={index}
          className={block.isTop ? "essay-figure is-top" : "essay-figure"}
        >
          <img
            src={block.src}
            width={block.width}
            height={block.height}
            alt={block.alt}
          />
          {block.caption && (
            <figcaption className="essay-figcaption essay-mono">
              {block.caption}
            </figcaption>
          )}
        </figure>
      );
    case "blockquote":
      return (
        <blockquote
          key={index}
          className={block.accent === "cyan" ? "essay-quote is-cyan" : "essay-quote"}
        >
          <p>{renderInline(block.children)}</p>
        </blockquote>
      );
    case "table":
      return (
        <div key={index} className="essay-table-wrap">
          <table className="essay-table">
            <thead>
              <tr>
                {block.headers.map((header, i) => (
                  <th key={i} scope="col">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIdx) => (
                <tr key={rowIdx}>
                  {row.map((cell, cellIdx) => (
                    <td key={cellIdx}>{renderInline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

export function EssayPage({ slug, essay: override }: { slug: string; essay?: EssayDocument }) {
  const essay = override ?? essayBySlug[slug];
  if (!essay) {
    throw new Error(`Unknown essay slug "${slug}"`);
  }

  const currentIdx = posts.findIndex((p) => p.slug === essay.slug);
  const nextEssay =
    (currentIdx >= 0 ? posts[currentIdx + 1] : undefined) ??
    posts.find((p) => p.slug !== essay.slug);

  return (
    <div className="essay-post">
      <Navbar links={navLinks} cta={{ label: "Subscribe", href: "#subscribe" }} />
      <main>
        <header className="essay-hero">
          <div className="essay-rail" aria-hidden="true">
            <span className="essay-mono">{essay.railLabel}</span>
          </div>
          <div className="essay-hero-inner">
            <a href={writingIndex} className="essay-back essay-mono">
              ← All essays
            </a>
            <p className="essay-meta essay-mono">
              <time dateTime={essay.publishedDate}>{essay.date}</time> · {essay.words} ·{" "}
              {essay.readTime}
            </p>
            <h1 className="essay-h1">{essay.title}</h1>
            <p className="essay-deck">{essay.excerpt}</p>
          </div>
          <div className="essay-stripe" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
        </header>

        <article className="essay-article">
          <div className="essay-grid">
            <div className="essay-body">
              {essay.blocks.map((block, index) => renderBlock(block, index))}
            </div>

            <aside className="essay-aside" aria-label="About this essay">
              <div className="essay-card essay-bio">
                <div className="essay-avatar" aria-hidden="true">
                  AP
                </div>
                <div className="essay-bio-copy">
                  <p className="essay-bio-name">{hero.name}</p>
                  <p className="essay-bio-description">
                    Principal Design Engineer, AI &amp; Design Systems at One North.
                    Previously led design infrastructure at Verizon. Speaks at CES,
                    the Accessibility Summit, and UX India.
                  </p>
                  <a href={home}>More about Andrew →</a>
                </div>
              </div>

              {essay.sections.length > 0 && (
                <nav
                  className="essay-card essay-toc"
                  aria-labelledby="essay-toc-label"
                >
                  <p id="essay-toc-label" className="essay-toc-label essay-mono">
                    On this page
                  </p>
                  <ul>
                    {essay.sections.map((section) => (
                      <li key={section.id}>
                        <a href={`#${section.id}`}>{section.title}</a>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}

              {nextEssay && (
                <div className="essay-next">
                  <p className="essay-next-label essay-mono">Read next</p>
                  <a
                    href={`/writing/${nextEssay.slug}.html`}
                    className="essay-next-title"
                  >
                    {nextEssay.title}
                  </a>
                  <p className="essay-next-index">
                    <a href={writingIndex}>Back to the index →</a>
                  </p>
                </div>
              )}
            </aside>
          </div>
        </article>

        <Subscribe />
      </main>
      <Footer links={footerLinks} />
    </div>
  );
}
