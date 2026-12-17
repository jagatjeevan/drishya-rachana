const workflowSteps = [
  {
    number: '01',
    title: 'Bring it in',
    description: 'Choose photos and videos from folders on your device.',
  },
  {
    number: '02',
    title: 'Find the moments',
    description: 'Review suggested highlights and shape the edit yourself.',
  },
  {
    number: '03',
    title: 'Make it yours',
    description: 'Adjust the look, preview the cut, and export your video.',
  },
]

export function WorkflowOverview() {
  return (
    <section className="steps-section" id="projects">
      <div className="section-heading">
        <div>
          <div className="eyebrow">THE WORKFLOW</div>
          <h2>From raw moments to your story</h2>
        </div>
        <span className="coming-soon">IN DEVELOPMENT</span>
      </div>
      <div className="steps-grid">
        {workflowSteps.map(({ number, title, description }) => (
          <article className="step-card" key={number}>
            <span className="step-number">{number}</span>
            <h3>{title}</h3>
            <p>{description}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
