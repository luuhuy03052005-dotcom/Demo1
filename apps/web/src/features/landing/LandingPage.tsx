import { Link } from 'react-router-dom';

export function LandingPage() {
  return (
    <div className="page-shell">
      <header className="site-header" aria-label="Điều hướng chính">
        <Link className="brand" to="/" aria-label="CodeMentor AI - Trang chủ">
          <span aria-hidden="true" className="brand-mark">
            {'</>'}
          </span>
          CodeMentor AI
        </Link>
        <span className="release-badge">MVP · P0</span>
      </header>

      <main className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Hiểu code trước khi sửa code</p>
          <h1>CodeMentor AI</h1>
          <p className="hero-lead">
            Workspace review JavaScript và TypeScript dành cho người mới học, kết hợp diagnostics
            tĩnh có căn cứ với giải thích theo ngữ cảnh khi bạn chủ động đồng ý.
          </p>
          <div className="hero-actions">
            <Link className="primary-action" to="/workspace">
              Review code
            </Link>
            <Link className="secondary-action" to="/samples">
              Xem sample
            </Link>
          </div>
          <p className="privacy-note">
            Code của bạn không được thực thi. Static-only không gửi dữ liệu đến Gemini.
          </p>
        </div>

        <section className="scope-card" aria-labelledby="scope-title">
          <p className="card-label">Phạm vi MVP</p>
          <h2 id="scope-title">Review có giới hạn rõ ràng</h2>
          <ul>
            <li>
              <span aria-hidden="true">01</span>
              JavaScript và TypeScript, một file mỗi lần
            </li>
            <li>
              <span aria-hidden="true">02</span>
              Static analysis chạy trước AI
            </li>
            <li>
              <span aria-hidden="true">03</span>
              Xem diff và xác nhận trước khi áp dụng
            </li>
          </ul>
          <p className="scope-limit">Không chạy code, không terminal, không tự sửa toàn bộ repo.</p>
        </section>
      </main>
    </div>
  );
}
