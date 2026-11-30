import { Play, Check } from "lucide-react";

export default function ProblemOfTheDay({ potd, solved, onSolve }) {
  const problem = potd?.problem;
  const difficulty = problem?.difficulty ? String(problem.difficulty).toUpperCase() : "DAILY";
  const problemType = problem?.problemtype === "codeforces" ? "CODEFORCES" : "DSA";
  const tags = Array.isArray(problem?.tags) ? problem.tags.slice(0, 3) : [];

  return (
    <section className="potd-terminal corner-ticks" aria-label="Problem of the Day">
      <div className="term-win-bar">
        <div className="term-win-left">
          <span className="term-dots" aria-hidden="true">
            <span className="term-dot is-lit" />
            <span className="term-dot" />
            <span className="term-dot" />
          </span>
          <span className="term-win-title">
            PROBLEM OF THE DAY {potd?.date ? `· ${potd.date}` : ""}
          </span>
        </div>
        <span className="term-tag is-phosphor">{difficulty}</span>
      </div>

      <div className="potd-clean-body">
        <div className="potd-clean-left">
          <h2 className="potd-heading">
            {problem ? problem.title : "Loading daily problem..."}
          </h2>
          <div className="potd-chips">
            {problem ? <span className="potd-chip">{problemType}</span> : null}
            {tags.map((tag) => (
              <span className="potd-chip" key={tag}>
                {tag}
              </span>
            ))}
            {problem?.timeLimit ? (
              <span className="potd-chip">{problem.timeLimit}s limit</span>
            ) : null}
          </div>
        </div>

        <div className="potd-actions" aria-live="polite">
          {solved ? (
            <span className="potd-toast">
              <Check size={12} strokeWidth={2.5} style={{ marginRight: 4, verticalAlign: "middle" }} />
              SOLVED TODAY
            </span>
          ) : null}
          <button
            type="button"
            className="btn-secondary potd-solve-btn"
            onClick={onSolve}
            disabled={!problem}
          >
            <Play size={14} strokeWidth={2.4} />
            {solved ? "PRACTICE" : "SOLVE"}
          </button>
        </div>
      </div>
    </section>
  );
}
