import { useEffect, useRef, useState } from 'react';
import {
  Upload,
  FileText,
  Image as ImageIcon,
  Trash2,
  ExternalLink,
  FolderOpen,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const DOC_BUCKET = 'documents';
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 Mo

function formatSize(bytes) {
  if (!bytes) return '0 Ko';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export default function DocumentsPage() {
  const { user, isDemo } = useAuth();
  const { t } = useLanguage();
  const fileInputRef = useRef(null);

  const [docs, setDocs] = useState([]);
  const [signedUrls, setSignedUrls] = useState({});
  const [filter, setFilter] = useState('all'); // 'all' | 'image' | 'pdf'
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  // Charger les documents depuis Supabase (ou mode démo)
  useEffect(() => {
    let active = true;

    async function loadDocuments() {
      setLoading(true);
      setError('');

      if (isDemo) {
        if (active) {
          setDocs([]);
          setLoading(false);
        }
        return;
      }

      if (!isSupabaseConfigured || !supabase || !user) {
        if (active) setLoading(false);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from('documents')
        .select('*')
        .order('created_at', { ascending: false });

      if (!active) return;

      if (fetchError) {
        setError(
          `Erreur : ${fetchError.message}. Vérifiez que supabase/migration_documents_avatar.sql a été exécuté.`
        );
        setLoading(false);
        return;
      }

      setDocs(data || []);

      // Générer les URLs signées pour les miniatures et liens
      const urls = {};
      await Promise.all(
        (data || []).map(async (doc) => {
          const { data: urlData } = await supabase.storage
            .from(DOC_BUCKET)
            .createSignedUrl(doc.file_path, 3600);
          if (urlData?.signedUrl) urls[doc.id] = urlData.signedUrl;
        })
      );

      if (active) {
        setSignedUrls(urls);
        setLoading(false);
      }
    }

    loadDocuments();
    return () => {
      active = false;
    };
  }, [user, isDemo]);

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setError('');
    setUploading(true);

    try {
      for (const file of files) {
        if (file.size > MAX_FILE_SIZE) {
          throw new Error(`${file.name} dépasse la taille maximale de 10 Mo.`);
        }

        if (isDemo) {
          const localUrl = URL.createObjectURL(file);
          const demoDoc = {
            id: `demo-doc-${Date.now()}-${Math.random()}`,
            name: file.name,
            mime_type: file.type || 'application/octet-stream',
            file_size: file.size,
            created_at: new Date().toISOString(),
            file_path: null,
          };
          setDocs((prev) => [demoDoc, ...prev]);
          setSignedUrls((prev) => ({ ...prev, [demoDoc.id]: localUrl }));
          continue;
        }

        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const filePath = `${user.id}/${Date.now()}_${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from(DOC_BUCKET)
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false,
            contentType: file.type || 'application/octet-stream',
          });

        if (uploadError) {
          throw new Error(
            `Upload impossible (${uploadError.message}). Vérifiez que migration_documents_avatar.sql a été exécuté.`
          );
        }

        const { data: inserted, error: dbError } = await supabase
          .from('documents')
          .insert([
            {
              user_id: user.id,
              name: file.name,
              file_path: filePath,
              mime_type: file.type || 'application/octet-stream',
              file_size: file.size,
            },
          ])
          .select()
          .single();

        if (dbError) {
          await supabase.storage.from(DOC_BUCKET).remove([filePath]);
          throw new Error(dbError.message);
        }

        const { data: urlData } = await supabase.storage
          .from(DOC_BUCKET)
          .createSignedUrl(filePath, 3600);

        setDocs((prev) => [inserted, ...prev]);
        if (urlData?.signedUrl) {
          setSignedUrls((prev) => ({ ...prev, [inserted.id]: urlData.signedUrl }));
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (doc) => {
    const ok = window.confirm(`Supprimer "${doc.name}" ?`);
    if (!ok) return;

    if (!isDemo && doc.file_path) {
      await supabase.storage.from(DOC_BUCKET).remove([doc.file_path]);
      const { error: delErr } = await supabase
        .from('documents')
        .delete()
        .eq('id', doc.id);
      if (delErr) {
        setError(delErr.message);
        return;
      }
    }

    setDocs((prev) => prev.filter((d) => d.id !== doc.id));
  };

  const filteredDocs = docs.filter((doc) => {
    if (filter === 'image') return doc.mime_type?.startsWith('image/');
    if (filter === 'pdf') return doc.mime_type === 'application/pdf';
    return true;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('documentsTitle')}</h1>
          <p className="page-subtitle">{t('documentsSubtitle')}</p>
        </div>

        <label
          htmlFor="doc-upload-input"
          className="btn btn-primary"
          style={{ cursor: uploading ? 'not-allowed' : 'pointer' }}
        >
          <Upload size={17} />
          {uploading ? t('uploading') : t('uploadFiles')}
        </label>
        <input
          ref={fileInputRef}
          id="doc-upload-input"
          type="file"
          accept="image/*,application/pdf"
          multiple
          onChange={handleUpload}
          disabled={uploading}
          style={{ display: 'none' }}
        />
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      <div className="filter-pills" style={{ marginBottom: 20 }}>
        <button
          type="button"
          className={`filter-pill ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          {t('docFilterAll')} ({docs.length})
        </button>
        <button
          type="button"
          className={`filter-pill ${filter === 'image' ? 'active' : ''}`}
          onClick={() => setFilter('image')}
        >
          {t('docFilterImages')}
        </button>
        <button
          type="button"
          className={`filter-pill ${filter === 'pdf' ? 'active' : ''}`}
          onClick={() => setFilter('pdf')}
        >
          PDF
        </button>
      </div>

      {loading ? (
        <div className="spinner-center">
          <div className="spinner" />
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <FolderOpen size={26} />
          </div>
          <h2 className="empty-title">{t('docEmptyTitle')}</h2>
          <p className="empty-desc">{t('docEmptyDesc')}</p>
          <label
            htmlFor="doc-upload-input"
            className="btn btn-primary"
            style={{ cursor: 'pointer' }}
          >
            <Upload size={17} />
            {t('uploadFiles')}
          </label>
        </div>
      ) : (
        <div className="docs-grid">
          {filteredDocs.map((doc) => {
            const isImage = doc.mime_type?.startsWith('image/');
            const url = signedUrls[doc.id];

            return (
              <article key={doc.id} className="card doc-card">
                <div className="doc-preview">
                  {isImage && url ? (
                    <img src={url} alt={doc.name} />
                  ) : isImage ? (
                    <ImageIcon size={36} style={{ color: 'var(--text-muted)' }} />
                  ) : (
                    <FileText size={38} style={{ color: 'var(--primary)' }} />
                  )}
                </div>

                <div className="doc-body">
                  <div className="doc-name" title={doc.name}>
                    {doc.name}
                  </div>
                  <div className="doc-meta">
                    {formatSize(doc.file_size)} ·{' '}
                    {isImage ? 'Image' : doc.mime_type === 'application/pdf' ? 'PDF' : 'Fichier'}
                  </div>

                  <div className="doc-actions">
                    {url && (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{ flex: 1 }}
                      >
                        <ExternalLink size={14} />
                        {t('open')}
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDelete(doc)}
                      aria-label={`Supprimer ${doc.name}`}
                      style={{ color: 'var(--danger)' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
