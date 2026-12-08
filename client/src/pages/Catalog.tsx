
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/catalog.css';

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
  ownerName: string;
  ownerCity: string | null;
  ownerContact: string | null;
};

type SortMode = 'new' | 'title';

const API = '';

export default function Catalog() {
  const [books, setBooks] = useState<Book[]>([]);
  const [q, setQ] = useState('');
  const [type, setType] = useState<
    'all' | 'exchange' | 'gift'
  >('all');
  const [sort, setSort] = useState<SortMode>('new');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Р—Р°РІР°РЅС‚Р°Р¶РµРЅРЅСЏ РєРЅРёРі С–Р· PostgreSQL
  useEffect(() => {
    const controller = new AbortController();

    async function loadBooks() {
      try {
        const response = await fetch(`${API}/api/books`, {
          signal: controller.signal
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || 'РќРµ РІРґР°Р»РѕСЃСЏ Р·Р°РІР°РЅС‚Р°Р¶РёС‚Рё РєР°С‚Р°Р»РѕРі'
          );
        }

        setBooks(data.books);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : 'РџРѕРјРёР»РєР°'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadBooks();

    return () => controller.abort();
  }, []);

  // РџРѕС€СѓРє, С„С–Р»СЊС‚СЂР°С†С–СЏ С‚Р° СЃРѕСЂС‚СѓРІР°РЅРЅСЏ
  const filteredBooks = useMemo(() => {
    const query = q.trim().toLocaleLowerCase('uk');

    const result = books.filter(book => {
      if (book.status !== 'available') return false;

      const matchesSearch = `${book.title} ${book.author}`
        .toLocaleLowerCase('uk')
        .includes(query);

      const matchesType =
        type === 'all' || book.listingType === type;

      return matchesSearch && matchesType;
    });

    result.sort((a, b) => {
      if (sort === 'title') {
        return a.title.localeCompare(b.title, 'uk');
      }

      return (
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
      );
    });

    return result;
  }, [books, q, type, sort]);

  function resetFilters() {
    setQ('');
    setType('all');
    setSort('new');
  }

  function conditionLabel(condition: Book['condition']) {
    switch (condition) {
      case 'new':
        return 'РќРѕРІР°';
      case 'good':
        return 'РҐРѕСЂРѕС€РёР№ СЃС‚Р°РЅ';
      case 'fair':
        return 'Р—Р°РґРѕРІС–Р»СЊРЅРёР№ СЃС‚Р°РЅ';
    }
  }

  return (
    <main className="catalog-page">
      <p className="eyebrow">РљРЅРёР¶РєРѕРІРёР№ РїСЂРѕСЃС‚С–СЂ</p>

      <h1>Р—РЅР°Р№РґС–С‚СЊ РЅР°СЃС‚СѓРїРЅСѓ С–СЃС‚РѕСЂС–СЋ</h1>

      <p className="catalog-subtitle">
        Р—РЅР°С…РѕРґСЊС‚Рµ РєРЅРёРіРё РґР»СЏ РѕР±РјС–РЅСѓ Р°Р±Рѕ Р±РµР·РєРѕС€С‚РѕРІРЅРѕС— РїРµСЂРµРґР°С‡С–.
        РџРѕРґР°СЂСѓР№С‚Рµ РїСЂРѕС‡РёС‚Р°РЅРёРј С–СЃС‚РѕСЂС–СЏРј РЅРѕРІРµ Р¶РёС‚С‚СЏ.
      </p>

      <Link className="catalog-add" to="/my-books">
        + Р”РѕРґР°С‚Рё СЃРІРѕСЋ РєРЅРёРіСѓ
      </Link>

      <div className="catalog-toolbar">
        <label className="catalog-field">
          <span>РџРѕС€СѓРє</span>
          <input
            type="search"
            placeholder="РќР°Р·РІР° РєРЅРёРіРё Р°Р±Рѕ Р°РІС‚РѕСЂ"
            value={q}
            onChange={e => setQ(e.target.value)}
          />
        </label>

        <label className="catalog-field">
          <span>РЎРїРѕСЃС–Р± РїРµСЂРµРґР°С‡С–</span>
          <select
            value={type}
            onChange={e =>
              setType(e.target.value as typeof type)
            }
          >
            <option value="all">РЈСЃС– РєРЅРёРіРё</option>
            <option value="exchange">РћР±РјС–РЅ</option>
            <option value="gift">Р‘РµР·РєРѕС€С‚РѕРІРЅРѕ</option>
          </select>
        </label>

        <label className="catalog-field">
          <span>РЎРѕСЂС‚СѓРІР°РЅРЅСЏ</span>
          <select
            value={sort}
            onChange={e =>
              setSort(e.target.value as SortMode)
            }
          >
            <option value="new">РќРµС‰РѕРґР°РІРЅРѕ РґРѕРґР°РЅС–</option>
            <option value="title">Р—Р° РЅР°Р·РІРѕСЋ</option>
          </select>
        </label>
      </div>

      <div className="catalog-results">
        <span>Р—РЅР°Р№РґРµРЅРѕ РєРЅРёРі: {filteredBooks.length}</span>

        <button
          type="button"
          onClick={resetFilters}
          className="catalog-reset"
        >
          РЎРєРёРЅСѓС‚Рё С„С–Р»СЊС‚СЂРё
        </button>
      </div>

      {error && (
        <p className="catalog-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="catalog-empty">
          Р—Р°РІР°РЅС‚Р°Р¶РµРЅРЅСЏ РєР°С‚Р°Р»РѕРіСѓ...
        </div>
      ) : !error && filteredBooks.length === 0 ? (
        <div className="catalog-empty">
          <h2>РќС–С‡РѕРіРѕ РЅРµ Р·РЅР°Р№РґРµРЅРѕ</h2>
          <p>
            РЎРїСЂРѕР±СѓР№С‚Рµ Р·РјС–РЅРёС‚Рё РїРѕС€СѓРєРѕРІРёР№ Р·Р°РїРёС‚ Р°Р±Рѕ С„С–Р»СЊС‚СЂРё.
          </p>
        </div>
      ) : (
        <section className="catalog-grid">
          {filteredBooks.map(book => (
  <Link
    to={`/book/${book.id}`}
    className="catalog-card"
    key={book.id}
    aria-label={`Р”РµС‚Р°Р»СЊРЅС–С€Рµ РїСЂРѕ РєРЅРёРіСѓ ${book.title}`}
  >
              <div className="catalog-cover">
                {book.coverUrl ? (
                  <img
                    src={`${API}${book.coverUrl}`}
                    alt={`РћР±РєР»Р°РґРёРЅРєР° РєРЅРёРіРё ${book.title}`}
                    loading="lazy"
                  />
                ) : (
                  <span>рџ“–</span>
                )}
              </div>

              <div className="catalog-card-content">
                <h2>{book.title}</h2>

                <p className="catalog-author">
                  {book.author}
                </p>

                <div className="catalog-tags">
                  <span>
                    {book.listingType === 'exchange'
                      ? 'РћР±РјС–РЅ'
                      : 'Р‘РµР·РєРѕС€С‚РѕРІРЅРѕ'}
                  </span>

                  <span>
                    {conditionLabel(book.condition)}
                  </span>
                </div>

                {book.description && (
                  <p className="catalog-description">
                    {book.description}
                  </p>
                )}

                <div className="catalog-owner">
                  <p>
                    <strong>Р’Р»Р°СЃРЅРёРє:</strong> {book.ownerName}
                  </p>

                  {book.ownerCity && (
                    <p>
                      <strong>РњС–СЃС‚Рѕ:</strong> {book.ownerCity}
                    </p>
                  )}

                  {book.ownerContact ? (
                    <p>
                      <strong>РљРѕРЅС‚Р°РєС‚:</strong>{' '}
                      <span className="catalog-contact">
                        {book.ownerContact}
                      </span>
                    </p>
                  ) : (
                    <p className="catalog-muted">
                      РљРѕРЅС‚Р°РєС‚ РЅРµ РѕРїСѓР±Р»С–РєРѕРІР°РЅРёР№
                    </p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}

