import React, { useState, useEffect } from 'react';

function App() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const analyzeWebsite = async (e, isDemo = false) => {
    if (e) e.preventDefault();
    if (!url.trim() && !isDemo) return;

    setLoading(true);
    setResults(null);
    setError(null);

    if (isDemo) {
      setTimeout(() => {
        setResults(getMockData());
        setLoading(false);
      }, 2000);
      return;
    }

    try {
      let formattedUrl = url.trim();
      if (!formattedUrl.startsWith('http')) {
        formattedUrl = 'https://' + formattedUrl;
      }

      let apiUrl = `http://localhost:3001/analyze?url=${encodeURIComponent(formattedUrl)}`;

      const response = await fetch(apiUrl);
      const data = await response.json();

      if (data.error) {
        throw new Error(data.message || data.error);
      }

      setResults(data);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <section className="hero-section">
        <h1>SpeedyMetrics</h1>
        <p className="subtitle" style={{ marginBottom: '2rem' }}>Experience state-of-the-art web performance analysis. Optimize your site for the speed of tomorrow.</p>

        <form className="search-container" onSubmit={analyzeWebsite} style={{ marginBottom: '1.5rem' }}>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="search-input"
            placeholder="Enter website URL (e.g., https://google.com)"
          />
          <button type="submit" className="search-button" disabled={loading}>
            {loading ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-bolt"></i>}
            {loading ? 'Analyzing...' : 'Analyze'}
          </button>
        </form>

        {!results && !loading && !error && (
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap', opacity: 0.8 }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', alignSelf: 'center' }}>Quick Start:</span>
            {['Google.com', 'Apple.com', 'GitHub.com'].map(site => (
              <button
                key={site}
                onClick={() => { setUrl(`https://${site.toLowerCase()}`); analyzeWebsite(null, true); }}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--glass-border)', color: 'var(--text-main)', padding: '0.5rem 1rem', borderRadius: '10px', cursor: 'pointer', fontSize: '0.8rem', transition: 'all 0.2s' }}
                onMouseOver={(e) => e.target.style.background = 'rgba(255,255,255,0.1)'}
                onMouseOut={(e) => e.target.style.background = 'rgba(255,255,255,0.05)'}
              >
                {site} (Demo)
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="loading-container">
            <div className="loader"></div>
            <p className="loading-text">Analyzing performance architecture...</p>
          </div>
        )}

        {error && (
          <div className="results-grid" style={{ marginTop: '2rem' }}>
            <div className="card" style={{ gridColumn: '1/-1', borderColor: 'var(--danger)', padding: '3rem' }}>
              <i className="fas fa-exclamation-circle" style={{ fontSize: '3rem', color: 'var(--danger)', marginBottom: '1rem' }}></i>
              <h3 style={{ color: 'var(--danger)', marginBottom: '1rem' }}>Analysis Failed</h3>
              <p style={{ marginBottom: '2rem' }}>{error}</p>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                <button
                  onClick={() => analyzeWebsite(null, true)}
                  className="search-button"
                  style={{ background: 'linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-secondary) 100%)' }}
                >
                  <i className="fas fa-play"></i> Launch Demo
                </button>
              </div>
            </div>
          </div>
        )}

        {results && <ResultsDisplay lighthouse={results} />}
      </section>
    </div>
  );
}

function ResultsDisplay({ lighthouse }) {
  const categories = lighthouse.categories;
  const audits = lighthouse.audits;

  const perfScore = Math.round(categories.performance.score * 100);
  const accScore = Math.round(categories.accessibility.score * 100);
  const bpScore = Math.round(categories['best-practices'].score * 100);
  const seoScore = Math.round(categories.seo.score * 100);

  const suggestions = Object.values(audits)
    .filter(audit => audit.score !== null && audit.score < 0.9 && audit.details?.type === 'opportunity')
    .sort((a, b) => (b.details?.overallSavingsMs || 0) - (a.details?.overallSavingsMs || 0))
    .slice(0, 5);

  const getScoreClass = (score) => {
    if (score >= 90) return 'score-high';
    if (score >= 50) return 'score-med';
    return 'score-low';
  };

  const getScoreColor = (score) => {
    if (score >= 90) return 'var(--success)';
    if (score >= 50) return 'var(--warning)';
    return 'var(--danger)';
  };

  return (
    <div className="results-grid">
      {/* Performance Score */}
      <div className="card score-card">
        <div className="score-circle" style={{ borderColor: getScoreColor(perfScore) }}>
          <AnimatedScore target={perfScore} className={getScoreClass(perfScore)} />
        </div>
        <h3 className="score-label">Performance</h3>
        <div className="metrics-row">
          <MetricItem name="FCP" value={audits['first-contentful-paint'].displayValue} />
          <MetricItem name="LCP" value={audits['largest-contentful-paint'].displayValue} />
          <MetricItem name="TBT" value={audits['total-blocking-time'].displayValue} />
        </div>
      </div>

      {/* Other Categories */}
      <div className="card">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%', justifyContent: 'center' }}>
          <MiniScore label="Accessibility" score={accScore} className={getScoreClass(accScore)} />
          <MiniScore label="Best Practices" score={bpScore} className={getScoreClass(bpScore)} />
          <MiniScore label="SEO" score={seoScore} className={getScoreClass(seoScore)} />
        </div>
      </div>

      {/* Suggestions */}
      <div className="card suggestions-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <h3 style={{ margin: 0 }}><i className="fas fa-magic" style={{ color: 'var(--accent-secondary)', marginRight: '0.5rem' }}></i> Performance Insights</h3>
          <span style={{ background: 'rgba(139, 92, 246, 0.1)', color: 'var(--accent-secondary)', padding: '0.4rem 1rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 600 }}>
            {suggestions.length} Recommendations
          </span>
        </div>
        <div className="suggestions-list">
          {suggestions.length > 0 ? (
            suggestions.map((s, i) => (
              <div key={i} className="suggestion-item">
                <div className={`suggestion-icon ${s.score < 0.5 ? 'icon-critical' : 'icon-improve'}`}>
                  <i className={`fas ${s.score < 0.5 ? 'fa-exclamation-triangle' : 'fa-tools'}`}></i>
                </div>
                <div className="suggestion-content" style={{ textAlign: 'left' }}>
                  <h4>{s.title}</h4>
                  <p>{s.description.replace(/\[(.*?)\]\(.*?\)/g, '$1')}</p>
                  {s.displayValue && (
                    <span style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', fontWeight: 600, marginTop: '0.5rem', display: 'block' }}>
                      Potential Savings: {s.displayValue}
                    </span>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <i className="fas fa-check-circle" style={{ fontSize: '3rem', color: 'var(--success)', marginBottom: '1rem' }}></i>
              <p style={{ color: 'var(--success)', fontWeight: 600 }}>Your site is blazing fast! No major issues found.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AnimatedScore({ target, className }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let current = 0;
    const duration = 1500;
    const step = target / (duration / 16);

    const timer = setInterval(() => {
      current += step;
      if (current >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, 32);

    return () => clearInterval(timer);
  }, [target]);

  return <span className={`score-value ${className}`}>{count}</span>;
}

function MetricItem({ name, value }) {
  return (
    <div className="metric-item">
      <div className="metric-name">{name}</div>
      <div className="metric-value">{value}</div>
    </div>
  );
}

function MiniScore({ label, score, className }) {
  return (
    <div className="mini-score-item">
      <span style={{ fontWeight: 600 }}>{label}</span>
      <span className={className} style={{ fontSize: '1.25rem', fontWeight: 700 }}>{score}</span>
    </div>
  );
}

function getMockData() {
  return {
    categories: {
      performance: { score: 0.98 },
      accessibility: { score: 1.0 },
      'best-practices': { score: 0.96 },
      seo: { score: 0.92 }
    },
    audits: {
      'first-contentful-paint': { displayValue: '0.8 s' },
      'largest-contentful-paint': { displayValue: '1.2 s' },
      'total-blocking-time': { displayValue: '40 ms' },
      'cumulative-layout-shift': { displayValue: '0.005' },
      'modern-image-formats': {
        score: 0.4,
        title: 'Serve images in next-gen formats',
        description: 'Image formats like WebP and AVIF often provide better compression than PNG or JPEG.',
        displayValue: 'Potential savings of 450 KB',
        details: { type: 'opportunity' }
      },
      'render-blocking-resources': {
        score: 0.6,
        title: 'Eliminate render-blocking resources',
        description: 'Resources are blocking the first paint of your page. Consider delivering critical JS/CSS inline.',
        displayValue: 'Potential savings of 220 ms',
        details: { type: 'opportunity' }
      },
      'unused-javascript': {
        score: 0.7,
        title: 'Reduce unused JavaScript',
        description: 'Reduce unused JavaScript and defer loading scripts until they are required to decrease bytes consumed by network activity.',
        displayValue: 'Potential savings of 135 KB',
        details: { type: 'opportunity' }
      },
      'offscreen-images': {
        score: 0.8,
        title: 'Defer offscreen images',
        description: 'Consider lazy-loading offscreen and hidden images after all critical resources have finished loading to lower time to interactive.',
        displayValue: 'Potential savings of 88 KB',
        details: { type: 'opportunity' }
      }
    }
  };
}

export default App;
