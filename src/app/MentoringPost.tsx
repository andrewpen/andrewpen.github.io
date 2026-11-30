import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { Subscribe } from "./components/Subscribe";
import { hero, mentoringPost, posts } from "./content";
import { chrome, destination, hrefFor } from "./destinations";

const navLinks = chrome(
  ["home", "writing-index", "speaking", "resume"], "writing-post", "writing-index");
const footerLinks = chrome(["home", "linkedin", "email", "resume"], "writing-post");
const writingIndex = hrefFor(destination("writing-index"), "writing-post");
const home = hrefFor(destination("home"), "writing-post");
const previousEssay = posts.find((post) => post.slug === "the-compound-professional-is-not-coming");
const illustrationPath = "/img/writing/mentoring-without-superficial-progress";

const firstSection = { id: "two-sessions", title: "Two sessions, the same pattern" };
const secondSection = { id: "changing-calls", title: "Changing how I ran the calls" };
const thirdSection = { id: "outside-pilot", title: "Outside the pilot" };
const sections = [firstSection, secondSection, thirdSection];

export function MentoringPost() {
  return (
    <div className="mentoring-post">
      <Navbar links={navLinks} cta={{ label: "Subscribe", href: "#subscribe" }} />
      <main>
        <header className="mentoring-hero">
          <div className="mentoring-rail" aria-hidden="true">
            <span className="mentoring-mono">Essay · November 2026</span>
          </div>
          <div className="mentoring-hero-inner">
            <a href={writingIndex} className="mentoring-back mentoring-mono">← All essays</a>
            <p className="mentoring-meta mentoring-mono">
              <time dateTime="2026-11-29">{mentoringPost.date}</time> · {mentoringPost.words} · 4 min read
            </p>
            <h1 className="mentoring-h1">{mentoringPost.title}</h1>
            <p className="mentoring-deck">{mentoringPost.excerpt}</p>
          </div>
          <div className="mentoring-stripe" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
        </header>

        <article className="mentoring-article">
          <div className="mentoring-grid">
            <div className="mentoring-body">
              <figure className="mentoring-figure is-top">
                <img
                  src={`${illustrationPath}/mentoring-header.svg`}
                  width={880}
                  height={220}
                  alt="A mentor-given frame is easy to drop. A student-owned frame can be wrestled with, tested, and defended."
                />
              </figure>

              <p>
                For the past two months I have been running a small, ungraded mentorship pilot with two design students. Every two weeks we meet for thirty minutes to work on a project of their own, practicing how to frame a problem before reaching for a solution. I went into those conversations expecting the hard part to be helping the students slow down. Instead, the habit I had to watch most closely was my own.
              </p>
              <p>
                For most of my career, stepping into a messy discussion and sharpening the problem statement has been part of my job. In a mentorship call, doing the same thing is actually me taking away the learning opportunity from the students. The result looks like progress. However, it is a result that is not their own, but one given to them. Unfortunately that means they cannot own it, defend it, wrestle with it. It is superficial progress.
              </p>

              <h2 id={firstSection.id} className="mentoring-h2-blue">{firstSection.title}</h2>

              <p>
                I saw what superficial progress looks like across two specific student sessions. While working on his project, one student brought a story from his interviews about people interacting with his product. Trying to help, I summarized what he was describing with a single word. Before our next conversation, he sent a revised problem statement built around that word. At the start of the call, I asked him to explain the problem without looking at his page, and that word did not come up. When we looked at his sheet, he even reminded me that I was the one who had given him the term. By the end of the thirty minutes, after talking through a newer set of interviews, he was describing a different problem.
              </p>
              <p>
                In that first conversation, labeling my interpretation of what he was sharing and him agreeing with it in the moment looked like progress. Pivoting after hearing real feedback from customers is a good thing, and I want students to do that. The trouble is that you can only pivot from a hypothesis you actually hold. Because the word came from me rather than from his own work, he was not testing his frame and discovering the gaps in it. Or even that it was altogether wrong. He was drifting toward whoever spoke to him last, first me and then the next group of people he interviewed.
              </p>

              <blockquote className="mentoring-quote">
                <p>You can only pivot from a hypothesis you actually hold.</p>
              </blockquote>

              <figure className="mentoring-figure">
                <img
                  src={`${illustrationPath}/pivoting-vs-drifting.svg`}
                  width={880}
                  height={340}
                  alt="Pivoting starts with an owned hypothesis and revises it using evidence. Drifting replaces the mentor’s word with each new interview or voice."
                />
                <figcaption className="mentoring-figcaption mentoring-mono">Fig. 1 · Pivoting tests and refines an owned hypothesis. Drifting replaces an unanchored label with the latest voice.</figcaption>
              </figure>

              <p>
                The same pattern showed up with the other student, though it was harder to spot. He opened a session feeling stuck and unable to pinpoint the problem he should focus on. To help him get moving, I reminded him of three possibilities he had raised in our previous call and asked which one he felt best about. He picked one. Later in the same session, I gave him a simple four-part structure for a problem statement (who, what moment, what goes wrong, and what happens), and he filled each part in. By the end of the call, it looked like we had settled on a problem.
              </p>
              <p>
                After our conversation, I reviewed what happened and felt torn on the outcome. The options had come from his own earlier work, and he left with a concrete sentence. Even so, organizing those options into a neat list and giving him the four parts to fill in made the choice look cleaner than it was. He was still unsure whether he was on the right path, and selecting from a list I put back in front of him had not resolved that uncertainty.
              </p>

              <h2 id={secondSection.id} className="mentoring-h2-pink">{secondSection.title}</h2>

              <p>
                Catching myself in both of those moments led to me changing how I ran the sessions. I began to review how much of each session was taken up by me injecting my own perspective rather than letting the students share their perspective. I want to probe their thinking, encouraging them to go deeper with their own questions and allowing them to challenge their own assumptions and biases rather than introduce my own. In my first session I spoke more than half the words, so I set a target to leave at least two-thirds of the conversation to the students.
              </p>

              <figure className="mentoring-figure">
                <img
                  src={`${illustrationPath}/talk-share-sessions.svg`}
                  width={880}
                  height={356}
                  alt="Mentor and student shares, respectively, across six sessions: 56% and 44%, 42% and 58%, 40% and 60%, 39% and 61%, 29% and 71%, 47% and 53%. The mentor target was 33%."
                />
                <figcaption className="mentoring-figcaption mentoring-mono">Fig. 2 · Transcript word share across six consecutive calls. Session 6 rose while answering direct student questions.</figcaption>
              </figure>

              <p>
                I also keep a short list of habits to watch for open on my screen during every call.
              </p>

              <div className="mentoring-table-wrap">
                <table className="mentoring-table">
                  <thead>
                    <tr>
                      <th scope="col">When I catch myself</th>
                      <th scope="col">What I try instead</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Putting my own label on what a student shared</td>
                      <td>Ask <em>“What would you call that?”</em> and use their word</td>
                    </tr>
                    <tr>
                      <td>Listing their options back to them</td>
                      <td>Ask <em>“Where do you see the problem right now?”</em> and wait</td>
                    </tr>
                    <tr>
                      <td>Watching a question sit unanswered</td>
                      <td>Count to five before filling the silence</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p>
                I still slip back into giving advice when a question would have done more work, especially when a call gets quiet. Having those checks in front of me makes it much easier to notice when I am taking the thinking back from a student.
              </p>

              <h2 id={thirdSection.id} className="mentoring-h2-deep">{thirdSection.title}</h2>

              <p>
                Once I started watching for that habit in mentorship calls, I began noticing it in my regular work too. In a design critique or a working session, stepping in to tighten a messy problem statement often saves time and helps a team get unstuck. When the goal is helping someone build that judgment for themselves, though, jumping in too quickly produces the same superficial progress. The meeting feels productive, but the person across from you leaves with a problem statement they did not build and cannot fully defend.
              </p>
              <p>
                The pilot is still underway, and I am still working out where to step in and where to stay quiet. The habit I plan to keep, both with these students and with the teams I work alongside, is pausing before I offer my own interpretation to ask one question.
              </p>

              <blockquote className="mentoring-quote is-cyan">
                <p>Am I helping them wrestle with the problem, or am I taking that work away just to move the conversation forward?</p>
              </blockquote>
            </div>
            <aside className="mentoring-aside" aria-label="About this essay">
              <div className="mentoring-card mentoring-bio">
                <div className="mentoring-avatar" aria-hidden="true">AP</div>
                <div className="mentoring-bio-copy">
                  <p className="mentoring-bio-name">{hero.name}</p>
                  <p className="mentoring-bio-description">
                    Principal Design Engineer, AI &amp; Design Systems at One North. Previously led design infrastructure at Verizon. Speaks at CES, the Accessibility Summit, and UX India.
                  </p>
                  <a href={home}>More about Andrew →</a>
                </div>
              </div>
              <nav className="mentoring-card mentoring-toc" aria-labelledby="mentoring-toc-label">
                <p id="mentoring-toc-label" className="mentoring-toc-label mentoring-mono">On this page</p>
                <ul>
                  {sections.map((section) => (
                    <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>
                  ))}
                </ul>
              </nav>
              {previousEssay && (
                <div className="mentoring-next">
                  <p className="mentoring-next-label mentoring-mono">Read next</p>
                  <a href={`/writing/${previousEssay.slug}.html`} className="mentoring-next-title">
                    {previousEssay.title}
                  </a>
                  <p className="mentoring-next-index"><a href={writingIndex}>Back to the index →</a></p>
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
