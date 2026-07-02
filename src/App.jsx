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
    ' \u00b7 ' +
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

function Dashboard({ user, onLogout }) {
  const [creators, setCreators] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [images, setImages] = useState([]);
  const [reels, setReels] = useState([]);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [regeneratingId, setRegeneratingId] = useState(null);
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

  useEffect(() => {
    loadCreators().catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (selectedId) loadCreatorData(selectedId).catch((err) => setError(err.message));
  }, [selectedId, loadCreatorData]);

  // Reels alle 8 Sekunden neu laden, solange welche noch "GENERATING" sind
  useEffect(() => {
    const hasPending = reels.some((r) => r.status === 'GENERATING');
    if (!hasPending || !selectedId) return;
    const interval = setInterval(() => {
      loadCreatorData(selectedId).catch(() => {});
    }, 8000);
    return () => clearInterval(interval);
  }, [reels, selectedId, loadCreatorData]);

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
      await api.generateReel(selectedId, img.id);
      await loadCreatorData(selectedId);
      await loadCreators();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleRegenerate(img) {
    setRegeneratingId(img.id);
    setError('');
    try {
      await api.generateReel(selectedId, img.id);
      await loadCreatorData(selectedId);
      await loadCreators();
    } catch (err) {
      setError(err.message);
    } finally {
      setRegeneratingId(null);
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
    if (!window.confirm('Dieses Reel wirklich l\u00f6schen? Das kann nicht r\u00fcckg\u00e4ngig gemacht werden.')) return;
    try {
      await api.deleteReel(selectedId, reel.id);
      await loadCreatorData(selectedId);
      await loadCreators();
    } catch (err) {
      setError(err.message);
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

      <div className="app-body">
        <CreatorSidebar
          creators={creators}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onCreate={handleCreateCreator}
          isOwner={user.role === 'OWNER'}
        />

        <main className="main-content">
          {error && <div className="error-box">{error}</div>}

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
                  {uploading ? 'L\u00e4dt hoch & generiert...' : '+ Bild hochladen'}
                  <input type="file" accept="image/*" onChange={handleUpload} disabled={uploading} hidden />
                </label>
              </div>

              <div className="section-label">Reels</div>
              <div className="reel-grid">
                {reels.length === 0 && (
                  <div className="empty-hint">Noch keine Reels. Lad ein Bild hoch, um eins zu generieren.</div>
                )}
                {reels.map((reel) => (
                  <div key={reel.id} className="reel-card">
                    <div className="reel-thumb" style={{ background: selCol.bg, color: selCol.text }}>
                      {reel.status === 'DONE' && (
                        <video
                          src={`${API_URL}/files/${reel.file_path}`}
                          controls
                          preload="metadata"
                          title={reel.prompt_used || ''}
                        />
                      )}
                      {reel.status === 'GENERATING' && <span className="spinner" />}
                      {reel.status === 'FAILED' && '\u26a0'}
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
                            {reel.downloaded ? '\u2713 Heruntergeladen' : 'Nicht heruntergeladen'}
                          </button>
                        )}
                      </div>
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
                      {reel.status === 'GENERATING' && <span className="status-pill">Wird generiert...</span>}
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
                      onClick={() => handleRegenerate(img)}
                      disabled={regeneratingId === img.id}
                      title="Weiteres Reel aus diesem Bild generieren"
                    >
                      {regeneratingId === img.id ? '...' : '+ Reel'}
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
