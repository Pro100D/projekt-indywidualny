import { useEffect, useId, useState } from 'react';
import { api } from '../api/client.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Modal from '../components/Modal.jsx';
import Icon from '../components/Icon.jsx';
import { formatDate } from '../purchases/format.js';
import { ACCEPT, DOC_TYPES, checkFile, formatSize, typeLabel, uploadDocument } from './upload.js';
import './Documents.css';

export default function DocumentSection({ purchaseId }) {
  const typeId = useId();
  const [documents, setDocuments] = useState([]);
  const [status, setStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [docType, setDocType] = useState('receipt');
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(null);
  const [errors, setErrors] = useState([]);
  const [notice, setNotice] = useState('');

  const [preview, setPreview] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let ignore = false;
    setStatus('loading');
    api(`/purchases/${purchaseId}/documents`)
      .then((data) => {
        if (ignore) return;
        setDocuments(data.documents);
        setStatus('ready');
      })
      .catch((err) => {
        if (ignore) return;
        setLoadError(err.message);
        setStatus('error');
      });
    return () => {
      ignore = true;
    };
  }, [purchaseId]);

  async function addFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length || uploading) return;

    const problems = [];
    const valid = [];
    for (const file of files) {
      const problem = checkFile(file);
      if (problem) problems.push(problem);
      else valid.push(file);
    }
    setErrors(problems);
    setNotice('');

    let added = 0;
    for (const [index, file] of valid.entries()) {
      setUploading({ name: file.name, progress: 0, index: index + 1, total: valid.length });
      try {
        const doc = await uploadDocument(purchaseId, file, docType, (progress) =>
          setUploading((u) => (u ? { ...u, progress } : u)),
        );
        setDocuments((list) => [...list, doc]);
        added += 1;
      } catch (err) {
        problems.push(`„${file.name}” — ${err.message}`);
        setErrors([...problems]);
      }
    }
    setUploading(null);
    if (added) setNotice(added === 1 ? 'Dodano plik' : `Dodano pliki: ${added}`);
  }

  function onInputChange(e) {
    addFiles(e.target.files);
    e.target.value = '';
  }

  function onDragOver(e) {
    e.preventDefault();
    if (!uploading) setDragOver(true);
  }

  function onDrop(e) {
    e.preventDefault();
    setDragOver(false);
    addFiles(e.dataTransfer.files);
  }

  async function linkFor(doc, download) {
    const data = await api(`/purchases/${purchaseId}/documents/${doc._id}${download ? '?download=true' : ''}`);
    return data.url;
  }

  async function openPreview(doc) {
    setBusyId(doc._id);
    setErrors([]);
    try {
      setPreview({ doc, url: await linkFor(doc, false) });
    } catch (err) {
      setErrors([err.message]);
    } finally {
      setBusyId(null);
    }
  }

  async function download(doc) {
    setBusyId(doc._id);
    setErrors([]);
    try {
      window.location.assign(await linkFor(doc, true));
    } catch (err) {
      setErrors([err.message]);
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    try {
      await api(`/purchases/${purchaseId}/documents/${toDelete._id}`, { method: 'DELETE' });
      setDocuments((list) => list.filter((d) => d._id !== toDelete._id));
      setNotice(`Usunięto „${toDelete.fileName}”`);
      setErrors([]);
    } catch (err) {
      setErrors([err.message]);
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }

  return (
    <section className="panel documents-panel">
      <h2><Icon name="file" /> Dokumenty</h2>

      <div className="upload-row">
        <div className="field upload-type">
          <label htmlFor={typeId}>Rodzaj dokumentu</label>
          <select id={typeId} value={docType} onChange={(e) => setDocType(e.target.value)} disabled={!!uploading}>
            {DOC_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>

        <label
          className={['dropzone', dragOver && 'is-over', uploading && 'is-busy'].filter(Boolean).join(' ')}
          onDragOver={onDragOver}
          onDragEnter={onDragOver}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
        >
          <input type="file" className="sr-only" accept={ACCEPT} multiple onChange={onInputChange} disabled={!!uploading} />
          <Icon name="upload" size={26} />
          <span className="dropzone-text">
            <strong>Przeciągnij plik tutaj</strong> albo kliknij, żeby wybrać z dysku
          </span>
          <span className="hint">PDF, JPG lub PNG, maksymalnie 10 MB</span>
        </label>
      </div>

      {uploading && (
        <div className="upload-progress" role="status">
          <div className="upload-progress-text">
            <span>
              Wysyłanie „{uploading.name}”{uploading.total > 1 ? ` (${uploading.index} z ${uploading.total})` : ''}
            </span>
            <span>{uploading.progress}%</span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Postęp wysyłania"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={uploading.progress}
          >
            <div className="progress-fill" style={{ width: `${uploading.progress}%` }} />
          </div>
        </div>
      )}

      {errors.length > 0 && (
        <div className="save-error" role="alert">
          {errors.map((e) => (
            <p key={e}>{e}</p>
          ))}
        </div>
      )}
      {notice && <p className="notice" role="status">{notice}</p>}

      {status === 'loading' && <p className="loading">Ładowanie…</p>}
      {status === 'error' && <p className="save-error" role="alert">{loadError}</p>}
      {status === 'ready' && documents.length === 0 && !uploading && (
        <p className="muted">Brak dokumentów. Dodaj paragon, fakturę albo kartę gwarancyjną.</p>
      )}

      {documents.length > 0 && (
        <ul className="doc-grid">
          {documents.map((doc) => (
            <li key={doc._id} className="doc-card">
              <button type="button" className="doc-thumb" onClick={() => openPreview(doc)} aria-label={`Otwórz ${doc.fileName}`}>
                {doc.previewUrl ? (
                  <img src={doc.previewUrl} alt="" loading="lazy" />
                ) : (
                  <span className="doc-pdf">
                    <Icon name="file" size={34} strokeWidth={1.6} />
                    PDF
                  </span>
                )}
              </button>
              <div className="doc-info">
                <span className="doc-name" title={doc.fileName}>{doc.fileName}</span>
                <span className="doc-meta">
                  {typeLabel(doc.type)} · {formatSize(doc.size || 0)} · {formatDate(doc.uploadedAt)}
                </span>
              </div>
              <div className="doc-actions">
                <button type="button" className="btn btn--sm" onClick={() => openPreview(doc)} disabled={busyId === doc._id}>
                  <Icon name="eye" size={16} /> Otwórz
                </button>
                <button type="button" className="btn btn--sm" onClick={() => download(doc)} disabled={busyId === doc._id}>
                  <Icon name="download" size={16} /> Pobierz
                </button>
                <button type="button" className="btn btn--sm btn--danger" onClick={() => setToDelete(doc)}>
                  <Icon name="trash" size={16} /> Usuń
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!preview} wide title={preview?.doc.fileName || ''} onClose={() => setPreview(null)}>
        {preview && (
          <>
            <div className="doc-preview">
              {preview.doc.mimeType === 'application/pdf' ? (
                <iframe src={preview.url} title={preview.doc.fileName} />
              ) : (
                <img src={preview.url} alt={preview.doc.fileName} />
              )}
            </div>
            <div className="dialog-actions">
              <a className="btn" href={preview.url} target="_blank" rel="noreferrer">Otwórz w nowej karcie</a>
              <button type="button" className="btn" onClick={() => download(preview.doc)}>
                <Icon name="download" size={16} /> Pobierz
              </button>
              <button type="button" className="btn btn--primary" onClick={() => setPreview(null)}>Zamknij</button>
            </div>
          </>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        danger
        busy={deleting}
        title="Usunąć dokument?"
        confirmLabel="Usuń dokument"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        <p>
          Plik <strong>„{toDelete?.fileName}”</strong> zostanie usunięty z chmury.
        </p>
        <p>Tej operacji nie można cofnąć.</p>
      </ConfirmDialog>
    </section>
  );
}
