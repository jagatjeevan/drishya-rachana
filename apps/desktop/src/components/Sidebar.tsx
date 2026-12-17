export function Sidebar() {
  return (
    <aside className="sidebar" aria-label="Main navigation">
      <a className="brand" href="/" aria-label="Drishya Rachana home">
        <span className="brand-mark" aria-hidden="true">
          दृ
        </span>
        <span>
          drishya
          <br />
          rachana
        </span>
      </a>
      <nav className="nav-links">
        <a className="nav-link active" href="#workspace" aria-current="page">
          <span aria-hidden="true">▦</span> Workspace
        </a>
        <a className="nav-link" href="#projects">
          <span aria-hidden="true">▤</span> Projects
        </a>
      </nav>
      <div className="sidebar-note">
        <span className="status-dot" />
        <span>Local workspace</span>
      </div>
    </aside>
  )
}
