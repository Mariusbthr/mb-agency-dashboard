import { useState, useEffect, useCallback } from 'react';
import { api, API_URL } from './api.js';

const PALETTE = [
  { dot: '#7F77DD', bg: '#EEEDFE', text: '#3C3489' },
  { dot: '#1D9E75', bg: '#E1F5EE', text: '#085041' },
  { dot: '#D85A30', bg: '#FAECE7', text: '#712B13' },
  { dot: '#D4537E', bg: '#FBEAF0', text: '#72243E' },
  { dot: '#EF9F27', bg: '#FAEEDA', text: '#633806' },
  { dot: '#378ADD', bg: '#E6F1FB', text: '#0C447C' },
];

function colorFor(id) {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return PALETTE[sum % PALETTE.length];
}

function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso.replace(' ', 'T') + 'Z');
  return (
    d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' }) +
    ' · ' +
    d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
  );
}

function LoginScreen({ onLoggedIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await api.login(email, password);
      onLoggedIn(user);
    } catch (err) {
      setError(err.message || 'Login fehlgeschlagen.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-screen">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="brand-badge">MB</div>
        <h1>MB Agency</h1>
        <p className="muted">Melde dich mit deinem Zugang an.</p>

        <label>
          Benutzername / E-Mail
          <input value={email} onChange={(e) => setEmail(e.target.value)} autoFocus required />
        </label>
        <label>
          Passwort
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>

        {error && <div className="error-box">{error}</div>}

        <button type="submit" disabled={loading}>
          {loading ? 'Anmelden...' : 'Anmelden'}
        </button>
      </form>
    </div>
  );
}

function CreatorSidebar({ creators, selectedId, onSelect, onCreate, isOwner }) {
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  async function handleCreate() {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await onCreate(newName.trim());
      setNewName('');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="sidebar">
      <div className="sidebar-title">Creators</div>
      <div className="creator-list">
        {creators.map((c) => {
          const col = colorFor(c.id);
          const active = c.id === selectedId;
          return (
            <button
              key={c.id}
              className="creator-item"
              style={{
                background: active ? col.bg : 'transparent',
                borderColor: active ? col.dot : 'transparent',
                color: active ? col.text : 'inherit',
              }}
              onClick={() => onSelect(c.id)}
            >
              <span className="dot" style={{ background: col.dot }} />
              <span className="creator-name">{c.name}</span>
              <span className="creator-count">{c.reelCount ?? 0}</span>
            </button>
          );
        })}
        {creators.length === 0 && <div className="empty-hint">Noch keine Creator angelegt.</div>}
      </div>

      {isOwner && (
        <div className="add-creator">
          <input
            placeholder="Neuer Creator-Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          />
          <button onClick={handleCreate} disabled={creating}>
            + Hinzufügen
          </button>
        </div>
      )}
    </div>
  );
}

function EmployeeModal({ onClose, onCreate }) {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus('Wird angelegt...');
    try {
      await onCreate(username.trim(), password, name.trim());
      setStatus('Mitarbeiter angelegt!');
      setName('');
      setUsername('');
      setPassword('');
    } catch (err) {
      setStatus(err.message || 'Fehler beim Anlegen.');
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Mitarbeiter hinzufügen</h2>
        <form onSubmit={handleSubmit}>
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            Benutzername
            <input value={username} onChange={(e) => setUsername(e.target.value)} required />
          </label>
          <label>
            Passwort
            <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {status && <div className="hint-box">{status}</div>}
          <div className="modal-actions">
            <button type="button" className="secondary" onClick={onClose}>
              Schließen
            </button>
            <button type="submit">Anlegen</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Upload-Button fuer das fertige, manuell per Face-Swap erstellte Reel-Video.
function ReelUploadButton({ onUpload }) {
  const [uploading, setUploading] = useState(false);

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      await onUpload(file);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  return (
    <label className="upload-btn small">
      {uploading ? 'Lädt hoch...' : 'Fertiges Video hochladen'}
      <input type="file" accept="video/*" onChange={handleFile} disabled={uploading} hidden />
    </label>
  );
}

// Verwaltung der Bewegungs-Video-Bibliothek + aktuelle Trend-Rezepte.
// Das ist das "Drumherum", das den manuellen Face-Swap-Schritt in Higgsfields
// Web-Oberflaeche vorbereitet: welches Bewegungs-Video, welcher Trend-Rahmen.
function LibraryView({ user, motionVideos, trends, trendsRefreshing, onUploadMotionVideo, onDeleteMotionVideo, onRefreshTrends }) {
  const [file, setFile] = useState(null);
  const [name, setName] = useState('');
  const [styleTag, setStyleTag] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file || !styleTag.trim()) return;
    setUploading(true);
    setError('');
    try {
      await onUploadMotionVideo(file, name.trim() || file.name, styleTag.trim());
      setFile(null);
      setName('');
      setStyleTag('');
      e.target.reset();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <main className="main-content">
      <div className="content-header">
        <div>
          <h2>Bewegungs-Videos</h2>
          <p className="muted">
            Vorlagen fuer den manuellen Face-Swap in Higgsfield &middot; {motionVideos.length} Video(s) in der Bibliothek
          </p>
        </div>
      </div>

      {user.role === 'OWNER' && (
        <form className="motion-upload-form" onSubmit={handleSubmit}>
          <input type="file" accept="video/*" onChange={(e) => setFile(e.target.files[0])} required />
          <input placeholder="Name (optional)" value={name} onChange={(e) => setName(e.target.value)} />
          <input
            placeholder="Stil, z.B. Tanz, GRWM, Walk"
            value={styleTag}
            onChange={(e) => setStyleTag(e.target.value)}
            required
          />
          <button type="submit" disabled={uploading}>
            {uploading ? 'Wird hochgeladen...' : '+ Video hochladen'}
          </button>
        </form>
      )}
      {error && <div className="error-box">{error}</div>}

      <div className="motion-grid">
        {motionVideos.length === 0 && (
          <div className="empty-hint">Noch keine Bewegungs-Videos hochgeladen.</div>
        )}
        {motionVideos.map((v) => (
          <div className="motion-card" key={v.id}>
            <video src={`${API_URL}/files/${v.file_path}`} controls preload="metadata" />
            <div className="motion-info">
              <div className="motion-name">{v.name}</div>
              <div className="motion-tag">{v.style_tag}</div>
            </div>
            {user.role === 'OWNER' && (
              <button className="danger" onClick={() => onDeleteMotionVideo(v.id)}>
                Löschen
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="content-header" style={{ marginTop: '2.5rem' }}>
        <div>
          <h2>Aktuelle Trend-Rezepte</h2>
          <p className="muted">{trends.length} aktive Rezept(e) fuer Sound, Hook &amp; Schnitttempo</p>
        </div>
        {user.role === 'OWNER' && (
          <button onClick={onRefreshTrends} disabled={trendsRefreshing}>
            {trendsRefreshing ? 'Wird recherchiert...' : 'Trends jetzt aktualisieren'}
          </button>
        )}
      </div>
      <div className="trend-grid">
        {trends.length === 0 && (
          <div className="empty-hint">
            Noch keine Trend-Rezepte.{' '}
            {user.role === 'OWNER' ? 'Klick oben auf "Trends jetzt aktualisieren".' : ''}
          </div>
        )}
        {trends.map((t) => (
          <div className="trend-card" key={t.id}>
            <div className="trend-style">{t.style_name}</div>
            <div className="trend-desc">{t.description}</div>
            {t.audio_suggestion && <div className="trend-meta">Sound: {t.audio_suggestion}</div>}
            {t.hook_suggestion && <div className="trend-meta">Hook: {t.hook_suggestion}</div>}
            {t.cut_pace && <div className="trend-meta">Tempo: {t.cut_pace}</div>}
          </div>
        ))}
      </div>
    </main>
  );
}

function Dashboard({ user, onLogout }) {
  const [view, setView] = useState('creators'); // 'creators' | 'library'
  const [creators, setCreators] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [images, setImages] = useState([]);
  const [reels, setReels] = useState([]);
  const [motionVideos, setMotionVideos] = useState([]);
  const [trends, setTrends] = useState([]);
  const [trendsRefreshing, setTrendsRefreshing] = useState(false);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [assigningId, setAssigningId] = useState(null);
  const [error, setError] = useState('');

  const loadCreators = useCallback(async () => {
    const data = await api.listCreators();
    setCreators(data);
    if (!selectedId && data.length > 0) setSelectedId(data[0].id);
  }, [selectedId]);

  const loadCreatorData = useCallback(async (creatorId) => {
    if (!creatorId) return;
    const [imgs, reelList] = await Promise.all([api.listImages(creatorId), api.listReels(creatorId)]);
    setImages(imgs);
    setReels(reelList);
  }, []);

  const loadLibrary = useCallback(async () => {
    const [videos, recipes] = await Promise.all([api.listMotionVideos(), api.listTrends()]);
    setMotionVideos(videos);
    setTrends(recipes);
  }, []);

  useEffect(() => {
    loadCreators().catch((err) => setError(err.message));
    loadLibrary().catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (selectedId) loadCreatorData(selectedId).catch((err) => setError(err.message));
  }, [selectedId, loadCreatorData]);

  async function handleCreateCreator(name) {
    await api.createCreator(name);
    await loadCreators();
  }

  async function handleUpload(e) {
    const file = e.target.files[0];
    if (!file || !selectedId) return;
    setUploading(true);
    setError('');
    try {
      const img = await api.uploadImage(selectedId, file);
      await loadCreatorData(selectedId);
      await api.assignReel(selectedId, img.id);
      await loadCreatorData(selectedId);
      await loadCreators();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleAssign(img) {
    setAssigningId(img.id);
    setError('');
    try {
      await api.assignReel(selectedId, img.id);
      await loadCreatorData(selectedId);
      await loadCreators();
    } catch (err) {
      setError(err.message);
    } finally {
      setAssigningId(null);
    }
  }

  async function handleUploadFinished(reel, file) {
    setError('');
    try {
      await api.uploadFinishedReel(selectedId, reel.id, file);
      await loadCreatorData(selectedId);
      await loadCreators();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDownload(reel) {
    try {
      await api.downloadReel(selectedId, reel.id, `reel-${reel.id}.mp4`);
      await loadCreatorData(selectedId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleDownloaded(reel) {
    try {
      await api.setDownloaded(selectedId, reel.id, !reel.downloaded);
      await loadCreatorData(selectedId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(reel) {
    if (!window.confirm('Dieses Reel wirklich löschen? Das kann nicht rückgängig gemacht werden.')) return;
    try {
      await api.deleteReel(selectedId, reel.id);
      await loadCreatorData(selectedId);
      await loadCreators();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUploadMotionVideo(file, name, styleTag) {
    await api.uploadMotionVideo(file, name, styleTag);
    await loadLibrary();
  }

  async function handleDeleteMotionVideo(id) {
    if (!window.confirm('Dieses Bewegungs-Video wirklich löschen?')) return;
    await api.deleteMotionVideo(id);
    await loadLibrary();
  }

  async function handleRefreshTrends() {
    setTrendsRefreshing(true);
    setError('');
    try {
      const recipes = await api.refreshTrends();
      setTrends(recipes);
    } catch (err) {
      setError(err.message);
    } finally {
      setTrendsRefreshing(false);
    }
  }

  const selectedCreator = creators.find((c) => c.id === selectedId);
  const selCol = selectedCreator ? colorFor(selectedCreator.id) : PALETTE[0];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-badge small">MB</div>
          <div>
            <div className="brand-name">MB Agency</div>
            <div className="brand-sub">Content Studio</div>
          </div>
        </div>
        <nav className="view-switch">
          <button className={view === 'creators' ? 'active' : ''} onClick={() => setView('creators')}>
            Creators
          </button>
          <button className={view === 'library' ? 'active' : ''} onClick={() => setView('library')}>
            Bewegungs-Videos &amp; Trends
          </button>
        </nav>
        <div className="topbar-right">
          <span className="user-chip">
            {user.name} · {user.role === 'OWNER' ? 'Owner' : 'Mitarbeiter'}
          </span>
          {user.role === 'OWNER' && (
            <button className="secondary" onClick={() => setShowEmployeeModal(true)}>
              + Mitarbeiter
            </button>
          )}
          <button className="secondary" onClick={onLogout}>
            Abmelden
          </button>
        </div>
      </header>

      {error && <div className="error-box top-level">{error}</div>}

      {view === 'library' ? (
        <div className="app-body">
          <LibraryView
            user={user}
            motionVideos={motionVideos}
            trends={trends}
            trendsRefreshing={trendsRefreshing}
            onUploadMotionVideo={handleUploadMotionVideo}
            onDeleteMotionVideo={handleDeleteMotionVideo}
            onRefreshTrends={handleRefreshTrends}
          />
        </div>
      ) : (
        <div className="app-body">
          <CreatorSidebar
            creators={creators}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onCreate={handleCreateCreator}
            isOwner={user.role === 'OWNER'}
          />

          <main className="main-content">
            {selectedCreator ? (
              <>
                <div className="content-header">
                  <div>
                    <h2>{selectedCreator.name}</h2>
                    <p className="muted">
                      {images.length} Bilder · {reels.filter((r) => r.status === 'DONE').length} fertige Reels
                    </p>
                  </div>
                  <label className="upload-btn">
                    {uploading ? 'Lädt hoch...' : '+ Bild hochladen'}
                    <input type="file" accept="image/*" onChange={handleUpload} disabled={uploading} hidden />
                  </label>
                </div>

                <div className="section-label">Reels</div>
                <div className="reel-grid">
                  {reels.length === 0 && (
                    <div className="empty-hint">Noch keine Reels. Lad ein Bild hoch, um eins zuzuweisen.</div>
                  )}
                  {reels.map((reel) => (
                    <div key={reel.id} className="reel-card">
                      <div className="reel-thumb" style={{ background: selCol.bg, color: selCol.text }}>
                        {reel.status === 'DONE' && (
                          <video src={`${API_URL}/files/${reel.file_path}`} controls preload="metadata" />
                        )}
                        {reel.status === 'ASSIGNED' && reel.motion_video_path && (
                          <video src={`${API_URL}/files/${reel.motion_video_path}`} controls preload="metadata" muted />
                        )}
                        {reel.status === 'FAILED' && '⚠'}
                      </div>
                      <div className="reel-info">
                        <div className="reel-time-row">
                          <div className="reel-time">{formatTime(reel.created_at)}</div>
                          {reel.status === 'DONE' && (
                            <button
                              className={`downloaded-badge ${reel.downloaded ? 'yes' : 'no'}`}
                              onClick={() => handleToggleDownloaded(reel)}
                              title="Klicken zum Umschalten"
                            >
                              {reel.downloaded ? '✓ Heruntergeladen' : 'Nicht heruntergeladen'}
                            </button>
                          )}
                        </div>

                        {reel.status === 'ASSIGNED' && (
                          <div className="recipe-box">
                            <div className="recipe-title">
                              Bewegungs-Video: {reel.motion_video_name || 'unbenannt'}{' '}
                              {reel.motion_video_style && <span className="motion-tag">{reel.motion_video_style}</span>}
                            </div>
                            {reel.recipe_snapshot && (
                              <pre className="recipe-text">{reel.recipe_snapshot}</pre>
                            )}
                            <p className="muted small">
                              1. Beide Dateien herunterladen &middot; 2. Face-Swap in Higgsfield machen &middot; 3. Ergebnis hier hochladen.
                            </p>
                            <div className="reel-actions">
                              {reel.motion_video_path && (
                                <a
                                  className="download-link"
                                  href={`${API_URL}/files/${reel.motion_video_path}`}
                                  download
                                >
                                  Bewegungs-Video laden
                                </a>
                              )}
                              {reel.source_image_path && (
                                <a
                                  className="download-link"
                                  href={`${API_URL}/files/${reel.source_image_path}`}
                                  download
                                >
                                  Gesicht/Bild laden
                                </a>
                              )}
                            </div>
                            <ReelUploadButton onUpload={(file) => handleUploadFinished(reel, file)} />
                          </div>
                        )}

                        {reel.status === 'DONE' && (
                          <div className="reel-actions">
                            <button onClick={() => handleDownload(reel)}>Download</button>
                            {user.role === 'OWNER' && (
                              <button className="danger" onClick={() => handleDelete(reel)}>
                                Löschen
                              </button>
                            )}
                          </div>
                        )}
                        {reel.status === 'FAILED' && (
                          <div className="reel-actions">
                            <span className="status-pill error" title={reel.error_message}>
                              Fehlgeschlagen
                            </span>
                            {user.role === 'OWNER' && (
                              <button className="danger" onClick={() => handleDelete(reel)}>
                                Löschen
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="section-label">Quellbilder</div>
                <div className="image-grid">
                  {images.map((img) => (
                    <div className="image-thumb" key={img.id}>
                      <img src={`${API_URL}/files/${img.file_path}`} alt="" />
                      <button
                        className="regen-btn"
                        onClick={() => handleAssign(img)}
                        disabled={assigningId === img.id}
                        title="Weiteres Reel aus diesem Bild zuweisen"
                      >
                        {assigningId === img.id ? '...' : '+ Reel'}
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="empty-state">
                {user.role === 'OWNER'
                  ? 'Leg links einen ersten Creator-Ordner an, um loszulegen.'
                  : 'Noch kein Creator-Ordner vorhanden. Bitte den Owner kontaktieren.'}
              </div>
            )}
          </main>
        </div>
      )}

      {showEmployeeModal && (
        <EmployeeModal
          onClose={() => setShowEmployeeModal(false)}
          onCreate={(u, p, n) => api.createEmployee(u, p, n)}
        />
      )}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(() => (api.isLoggedIn() ? api.getCurrentUser() : null));

  if (!user) {
    return <LoginScreen onLoggedIn={setUser} />;
  }

  return (
    <Dashboard
      user={user}
      onLogout={() => {
        api.logout();
        setUser(null);
      }}
    />
  );
}
