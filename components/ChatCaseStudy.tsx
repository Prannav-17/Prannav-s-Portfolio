// The assistant's own case study, shown inside the chat when someone clicks "How it works"
export default function ChatCaseStudy({ entries }: { entries: number }) {
  return (
    <div className="ccs">
      <span className="ccs-tag">Case study</span>
      <h3 className="ccs-title">Why this site is an assistant</h3>
      <div className="ccs-pb">
        <div><small>The problem</small><p>Visitors have a few minutes and one or two questions. A normal portfolio makes them scroll through everything to find the answer</p></div>
        <div><small>The bet</small><p>Let them ask. A short answer with the relevant work linked underneath, so time goes only to what they came for</p></div>
      </div>

      <small className="ccs-k">How it answers</small>
      <ol className="ccs-flow">
        <li><span className="ccs-n">1</span><b>Knowledge base first</b><p>{entries} hand-written answers from his CV and projects. A keyword match must cover the whole question, so one shared word can&apos;t pull in the wrong answer</p></li>
        <li><span className="ccs-n">2</span><b>Model only as fallback</b><p>If nothing fits, an open model answers using only the closest entries. If the site doesn&apos;t cover it, it says so and gives his email</p></li>
        <li><span className="ccs-n">3</span><b>Show the work</b><p>Answers about a product come with a card that opens it, so a question leads straight to the evidence</p></li>
      </ol>

      <small className="ccs-k">Judgment calls</small>
      <div className="ccs-chips">
        <span>Accuracy over fluency</span>
        <span>No salary, references or other people</span>
        <span>Rate limits, daily cap and caching keep it free to run</span>
        <span>Anonymous logs, emails and numbers removed</span>
      </div>

      <small className="ccs-k">How it gets better</small>
      <p className="ccs-p">Questions with a weak match or no answer show up in the anonymous log and become new entries. He tracks the share answered from the knowledge base, how often it says &ldquo;not on this site&rdquo;, and how often an answer leads to a project or a message</p>
    </div>
  );
}
