import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import '../styles/mybooks.css';

type Book = {
  id: string;
  title: string;
  author: string;
  description: string;
  condition: 'new' | 'good' | 'fair';
  listingType: 'exchange' | 'gift';
  status: string;
  createdAt: string;
  coverUrl: string | null;
};

const API = '';
const MAX_COVER_BYTES = 5 * 1024 * 1024;
const ALLOWED_COVER_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function validateCover(file: File): string | null {
  if (!ALLOWED_COVER_TYPES.includes(file.type)) {
    return 'РњРѕР¶РЅР° Р·Р°РІР°РЅС‚Р°Р¶РёС‚Рё С‚С–Р»СЊРєРё JPG, PNG Р°Р±Рѕ WebP';
  }
  if (file.size > MAX_COVER_BYTES) {
    return 'Р РѕР·РјС–СЂ РѕР±РєР»Р°РґРёРЅРєРё РЅРµ РїРѕРІРёРЅРµРЅ РїРµСЂРµРІРёС‰СѓРІР°С‚Рё 5 РњР‘';
  }
  return null;
}

async function sendCover(bookId: string, file: File): Promise<string> {
  const problem = validateCover(file);
  if (problem) throw new Error(problem);

  const formData = new FormData();
  formData.append('cover', file);

  const response = await fetch(`${API}/api/books/${bookId}/cover`, {
    method: 'POST',
    credentials: 'include',
    body: formData
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'РќРµ РІРґР°Р»РѕСЃСЏ Р·Р°РІР°РЅС‚Р°Р¶РёС‚Рё РѕР±РєР»Р°РґРёРЅРєСѓ');
  }
  return data.coverUrl as string;
}

export default function MyBooks() {
  const [books, setBooks] = useState<Book[]>([]);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [description, setDescription] = useState('');
  const [condition, setCondition] = useState<Book['condition']>('good');
  const [listingType, setListingType] = useState<Book['listingType']>('exchange');
  const [coverFile, setCoverFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function loadBooks() {
      try {
        const response = await fetch(`${API}/api/books/mine`, {
          credentials: 'include'
        });
        if (!response.ok) throw new Error('РќРµ РІРґР°Р»РѕСЃСЏ Р·Р°РІР°РЅС‚Р°Р¶РёС‚Рё РєРЅРёРіРё');
        const data: { books: Book[] } = await response.json();
        setBooks(data.books);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'РџРѕРјРёР»РєР° Р·Р°РІР°РЅС‚Р°Р¶РµРЅРЅСЏ');
      } finally {
        setLoading(false);
      }
    }

    void loadBooks();
  }, []);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setAuthor('');
    setDescription('');
    setCondition('good');
    setListingType('exchange');
    setCoverFile(null);
    if (coverInputRef.current) coverInputRef.current.value = '';
  }

  function startEdit(book: Book) {
    setEditingId(book.id);
    setTitle(book.title);
    setAuthor(book.author);
    setDescription(book.description);
    setCondition(book.condition);
    setListingType(book.listingType);
    setCoverFile(null);
    if (coverInputRef.current) coverInputRef.current.value = '';
    setError('');
    setSuccess('');
    document.querySelector('.mybooks-panel')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }

  function cancelEdit() {
    resetForm();
    setError('');
    setSuccess('');
  }

  function selectFormCover(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] || null;
    if (file) {
      const problem = validateCover(file);
      if (problem) {
        setError(problem);
        setCoverFile(null);
        event.currentTarget.value = '';
        return;
      }
    }
    setCoverFile(file);
    setError('');
  }

  async function saveBook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const isEditing = editingId !== null;
      const url = isEditing ? `${API}/api/books/${editingId}` : `${API}/api/books`;
      const response = await fetch(url, {
        method: isEditing ? 'PATCH' : 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          author: author.trim(),
          description: description.trim(),
          condition,
          listingType
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'РќРµ РІРґР°Р»РѕСЃСЏ Р·Р±РµСЂРµРіС‚Рё РєРЅРёРіСѓ');
      let savedBook: Book = data.book;
      let coverError = '';

      // РЇРєС‰Рѕ Сѓ С„РѕСЂРјС– РІРёР±СЂР°РЅР° РѕР±РєР»Р°РґРёРЅРєР°, РґРѕРґР°С”РјРѕ С—С— РґРѕ С‰РѕР№РЅРѕ Р·Р±РµСЂРµР¶РµРЅРѕС— РєРЅРёРіРё.
      if (coverFile) {
        try {
          const coverUrl = await sendCover(savedBook.id, coverFile);
          savedBook = { ...savedBook, coverUrl };
        } catch (err) {
          coverError = err instanceof Error ? err.message : 'РџРѕРјРёР»РєР° Р·Р°РІР°РЅС‚Р°Р¶РµРЅРЅСЏ';
        }
      }

      if (isEditing) {
        setBooks(previous => previous.map(book => book.id === editingId ? savedBook : book));
      } else {
        setBooks(previous => [savedBook, ...previous]);
      }

      resetForm();
      if (coverError) {
        setError(`РљРЅРёРіСѓ Р·Р±РµСЂРµР¶РµРЅРѕ, Р°Р»Рµ РѕР±РєР»Р°РґРёРЅРєСѓ РЅРµ РґРѕРґР°РЅРѕ: ${coverError}. РњРѕР¶РµС€ Р·Р°РІР°РЅС‚Р°Р¶РёС‚Рё С—С— РЅР° РєР°СЂС‚С†С– РєРЅРёРіРё.`);
      } else {
        setSuccess(isEditing ? 'Р—РјС–РЅРё Р·Р±РµСЂРµР¶РµРЅРѕ вњ“' : 'РљРЅРёРіСѓ РґРѕРґР°РЅРѕ вњ“');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'РџРѕРјРёР»РєР° Р·Р±РµСЂРµР¶РµРЅРЅСЏ');
    } finally {
      setSaving(false);
    }
  }

  async function uploadCover(bookId: string, file: File) {
    setUploadingId(bookId);
    setError('');
    setSuccess('');

    try {
      const coverUrl = await sendCover(bookId, file);
      setBooks(previous => previous.map(book =>
        book.id === bookId ? { ...book, coverUrl } : book
      ));
      setSuccess('РћР±РєР»Р°РґРёРЅРєСѓ Р·Р±РµСЂРµР¶РµРЅРѕ вњ“');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'РџРѕРјРёР»РєР° Р·Р°РІР°РЅС‚Р°Р¶РµРЅРЅСЏ');
    } finally {
      setUploadingId(null);
    }
  }

  async function deleteBook(id: string) {
    if (!window.confirm('РўРѕС‡РЅРѕ РІРёРґР°Р»РёС‚Рё С†СЋ РєРЅРёРіСѓ Р· Р±С–Р±Р»С–РѕС‚РµРєРё?')) return;
    setDeletingId(id);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`${API}/api/books/${id}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'РќРµ РІРґР°Р»РѕСЃСЏ РІРёРґР°Р»РёС‚Рё РєРЅРёРіСѓ');
      }

      setBooks(previous => previous.filter(book => book.id !== id));
      if (editingId === id) resetForm();
      setSuccess('РљРЅРёРіСѓ РІРёРґР°Р»РµРЅРѕ вњ“');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'РџРѕРјРёР»РєР° РІРёРґР°Р»РµРЅРЅСЏ');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="mybooks-page">
      <p className="mybooks-eyebrow">РћСЃРѕР±РёСЃС‚Р° Р±С–Р±Р»С–РѕС‚РµРєР°</p>
      <h1>РњРѕС— РєРЅРёРіРё</h1>
      <p className="mybooks-subtitle">
        Р”С–Р»РёСЃСЏ С–СЃС‚РѕСЂС–СЏРјРё, РѕР±РјС–РЅСЋР№СЃСЏ РєРЅРёРіР°РјРё С‚Р° РґР°СЂСѓР№ С—Рј РЅРѕРІРµ Р¶РёС‚С‚СЏ.
      </p>

      <section className="mybooks-panel">
        <h2>{editingId ? 'Р РµРґР°РіСѓРІР°С‚Рё РєРЅРёРіСѓ' : 'Р”РѕРґР°С‚Рё РєРЅРёРіСѓ'}</h2>

        <form onSubmit={saveBook} className="mybooks-form">
          <label htmlFor="book-title">РќР°Р·РІР° РєРЅРёРіРё</label>
          <input id="book-title" value={title} onChange={e => setTitle(e.target.value)}
            maxLength={200} required placeholder="РќР°РїСЂРёРєР»Р°Рґ, РњР°Р»РµРЅСЊРєРёР№ РїСЂРёРЅС†" />

          <label htmlFor="book-author">РђРІС‚РѕСЂ</label>
          <input id="book-author" value={author} onChange={e => setAuthor(e.target.value)}
            maxLength={150} required placeholder="РђРЅС‚СѓР°РЅ РґРµ РЎРµРЅС‚-Р•РєР·СЋРїРµСЂС–" />

          <label htmlFor="book-description">РћРїРёСЃ</label>
          <textarea id="book-description" value={description}
            onChange={e => setDescription(e.target.value)} maxLength={2000}
            placeholder="РљРѕСЂРѕС‚РєРѕ СЂРѕР·РєР°Р¶Рё РїСЂРѕ РєРЅРёРіСѓ..." />

          <label htmlFor="book-condition">РЎС‚Р°РЅ РєРЅРёРіРё</label>
          <select id="book-condition" value={condition}
            onChange={e => setCondition(e.target.value as Book['condition'])}>
            <option value="new">РќРѕРІР°</option>
            <option value="good">РҐРѕСЂРѕС€РёР№ СЃС‚Р°РЅ</option>
            <option value="fair">Р—Р°РґРѕРІС–Р»СЊРЅРёР№ СЃС‚Р°РЅ</option>
          </select>

          <label htmlFor="book-type">РўРёРї РѕРіРѕР»РѕС€РµРЅРЅСЏ</label>
          <select id="book-type" value={listingType}
            onChange={e => setListingType(e.target.value as Book['listingType'])}>
            <option value="exchange">РћР±РјС–РЅСЏС‚Рё</option>
            <option value="gift">Р’С–РґРґР°С‚Рё Р±РµР·РєРѕС€С‚РѕРІРЅРѕ</option>
          </select>

          <label htmlFor="book-cover">РћР±РєР»Р°РґРёРЅРєР° РєРЅРёРіРё (РЅРµРѕР±РѕРІ'СЏР·РєРѕРІРѕ)</label>
          <input id="book-cover" ref={coverInputRef} type="file"
            accept="image/jpeg,image/png,image/webp" onChange={selectFormCover} />
          <p className="mybooks-hint">
            JPG, PNG Р°Р±Рѕ WebP РґРѕ 5 РњР‘. {editingId ? 'РЇРєС‰Рѕ РЅРµ РІРёР±СЂР°С‚Рё С„Р°Р№Р», РїРѕРїРµСЂРµРґРЅСЏ РѕР±РєР»Р°РґРёРЅРєР° Р·Р°Р»РёС€РёС‚СЊСЃСЏ.' : 'РњРѕР¶РЅР° РґРѕРґР°С‚Рё РѕР±РєР»Р°РґРёРЅРєСѓ РїС–Р·РЅС–С€Рµ.'}
          </p>

          <div className="mybooks-actions">
            <button type="submit" disabled={saving}>
              {saving ? 'Р—Р±РµСЂРµР¶РµРЅРЅСЏ...' : editingId ? 'Р—Р±РµСЂРµРіС‚Рё Р·РјС–РЅРё' : '+ Р”РѕРґР°С‚Рё РєРЅРёРіСѓ'}
            </button>
            {editingId && (
              <button type="button" className="mybooks-cancel" onClick={cancelEdit} disabled={saving}>
                РЎРєР°СЃСѓРІР°С‚Рё
              </button>
            )}
          </div>
        </form>
      </section>

      {error && <p className="mybooks-error" role="alert">{error}</p>}
      {success && <p className="mybooks-success" role="status">{success}</p>}

      <section className="mybooks-library">
        <h2>РњРѕСЏ Р±С–Р±Р»С–РѕС‚РµРєР°</h2>
        {loading ? (
          <p>Р—Р°РІР°РЅС‚Р°Р¶РµРЅРЅСЏ РєРЅРёРі...</p>
        ) : books.length === 0 ? (
          <div className="mybooks-empty">
            <span aria-hidden="true">рџ“љ</span>
            <h3>РўСѓС‚ РїРѕРєРё РЅРµРјР°С” РєРЅРёРі</h3>
            <p>Р”РѕРґР°Р№ СЃРІРѕСЋ РїРµСЂС€Сѓ РєРЅРёРіСѓ РґР»СЏ РѕР±РјС–РЅСѓ Р°Р±Рѕ РїРѕРґР°СЂСѓРЅРєР°.</p>
          </div>
        ) : (
          <div className="mybooks-grid">
            {books.map(book => (
              <article className="mybooks-card" key={book.id}>
                <div className="mybooks-cover">
                  {book.coverUrl ? (
                    <img className="mybooks-cover-image"
                      src={`${API}${book.coverUrl}`} alt={`РћР±РєР»Р°РґРёРЅРєР° РєРЅРёРіРё В«${book.title}В»`} />
                  ) : (
                    <span aria-hidden="true">рџ“–</span>
                  )}
                </div>

                <div className="mybooks-card-content">
                  <h3>{book.title}</h3>
                  <p className="mybooks-author">{book.author}</p>
                  <p className="mybooks-description">{book.description}</p>

                  <div className="mybooks-tags">
                    <span className="mybooks-tag">
                      {book.listingType === 'exchange' ? 'РћР±РјС–РЅ' : 'Р‘РµР·РєРѕС€С‚РѕРІРЅРѕ'}
                    </span>
                    <span className="mybooks-tag">
                      {book.condition === 'new' ? 'РќРѕРІР°'
                        : book.condition === 'good' ? 'РҐРѕСЂРѕС€РёР№ СЃС‚Р°РЅ' : 'Р—Р°РґРѕРІС–Р»СЊРЅРёР№ СЃС‚Р°РЅ'}
                    </span>
                  </div>

                  <div className="mybooks-card-actions">
                    <button type="button" className="mybooks-edit"
                      onClick={() => startEdit(book)} disabled={saving || deletingId === book.id}>
                      вњЋ Р РµРґР°РіСѓРІР°С‚Рё
                    </button>
                    <button type="button" className="mybooks-delete"
                      onClick={() => void deleteBook(book.id)} disabled={deletingId === book.id}>
                      {deletingId === book.id ? 'Р’РёРґР°Р»РµРЅРЅСЏ...' : 'Р’РёРґР°Р»РёС‚Рё'}
                    </button>
                  </div>
                </div>

                <div className="mybooks-upload">
                  <label htmlFor={`cover-${book.id}`}>
                    {book.coverUrl ? 'Р—Р°РјС–РЅРёС‚Рё РѕР±РєР»Р°РґРёРЅРєСѓ' : 'Р”РѕРґР°С‚Рё РѕР±РєР»Р°РґРёРЅРєСѓ'}
                  </label>
                  <input id={`cover-${book.id}`} type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingId === book.id || deletingId === book.id}
                    onChange={e => {
                      const file = e.currentTarget.files?.[0];
                      e.currentTarget.value = '';
                      if (file) void uploadCover(book.id, file);
                    }} />
                  {uploadingId === book.id && <p role="status">Р—Р°РІР°РЅС‚Р°Р¶РµРЅРЅСЏ...</p>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

