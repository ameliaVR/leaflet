
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import '../styles/bookdetails.css';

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

const API = '';

export default function BookDetails() {
  const { id } = useParams<{ id: string }>();

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadBook() {
      if (!id) {
        setError('РќРµРєРѕСЂРµРєС‚РЅРµ РїРѕСЃРёР»Р°РЅРЅСЏ РЅР° РєРЅРёРіСѓ');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');
      setBook(null);

      try {
        const response = await fetch(
          `${API}/api/books/${encodeURIComponent(id)}`,
          { signal: controller.signal }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || 'РќРµ РІРґР°Р»РѕСЃСЏ Р·Р°РІР°РЅС‚Р°Р¶РёС‚Рё РєРЅРёРіСѓ'
          );
        }

        setBook(data.book);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : 'РџРѕРјРёР»РєР° Р·Р°РІР°РЅС‚Р°Р¶РµРЅРЅСЏ'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadBook();

    return () => controller.abort();
  }, [id]);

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

  if (loading) {
    return (
      <main className="book-details-page">
        <p>Р—Р°РІР°РЅС‚Р°Р¶РµРЅРЅСЏ РєРЅРёРіРё...</p>
      </main>
    );
  }

  if (error || !book) {
    return (
      <main className="book-details-page">
        <Link to="/catalog" className="book-details-back">
          в†ђ РџРѕРІРµСЂРЅСѓС‚РёСЃСЏ РґРѕ РєР°С‚Р°Р»РѕРіСѓ
        </Link>

        <div className="book-details-message" role="alert">
          <h1>РљРЅРёРіСѓ РЅРµ Р·РЅР°Р№РґРµРЅРѕ</h1>
          <p>{error || 'Р¦Рµ РѕРіРѕР»РѕС€РµРЅРЅСЏ РЅРµРґРѕСЃС‚СѓРїРЅРµ.'}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="book-details-page">
      <Link to="/catalog" className="book-details-back">
        в†ђ РџРѕРІРµСЂРЅСѓС‚РёСЃСЏ РґРѕ РєР°С‚Р°Р»РѕРіСѓ
      </Link>

      <div className="book-details-layout">
        <div className="book-details-cover">
          {book.coverUrl ? (
            <img
              src={`${API}${book.coverUrl}`}
              alt={`РћР±РєР»Р°РґРёРЅРєР° РєРЅРёРіРё ${book.title}`}
            />
          ) : (
            <span aria-label="РћР±РєР»Р°РґРёРЅРєР° РІС–РґСЃСѓС‚РЅСЏ">рџ“–</span>
          )}
        </div>

        <section className="book-details-info">
          <p className="book-details-eyebrow">
            РљРЅРёР¶РєРѕРІРёР№ РїСЂРѕСЃС‚С–СЂ Leaflet
          </p>

          <h1>{book.title}</h1>

          <p className="book-details-author">
            {book.author}
          </p>

          <div className="book-details-tags">
            <span>
              {book.listingType === 'exchange'
                ? 'в†” РћР±РјС–РЅ'
                : 'в™Ў Р‘РµР·РєРѕС€С‚РѕРІРЅРѕ'}
            </span>

            <span>{conditionLabel(book.condition)}</span>
          </div>

          <div className="book-details-section">
            <h2>РџСЂРѕ РєРЅРёРіСѓ</h2>

            <p>
              {book.description?.trim() ||
                'Р’Р»Р°СЃРЅРёРє РїРѕРєРё РЅРµ РґРѕРґР°РІ РѕРїРёСЃ С†С–С”С— РєРЅРёРіРё.'}
            </p>
          </div>

          <div className="book-details-owner">
            <h2>Р’Р»Р°СЃРЅРёРє РєРЅРёРіРё</h2>

            <div className="book-details-owner-top">
              <div className="book-details-avatar">
                {book.ownerName.trim().charAt(0).toUpperCase() || '?'}
              </div>

              <div>
                <strong>{book.ownerName}</strong>
                <p>{book.ownerCity || 'РњС–СЃС‚Рѕ РЅРµ РІРєР°Р·Р°РЅРѕ'}</p>
              </div>
            </div>

            {book.ownerContact ? (
              <div className="book-details-contact">
                <p>РљРѕРЅС‚Р°РєС‚ РґР»СЏ Р·РІ'СЏР·РєСѓ</p>
                <strong>{book.ownerContact}</strong>
                <small>
                  Р—РІ'СЏР¶С–С‚СЊСЃСЏ Р· РІР»Р°СЃРЅРёРєРѕРј, С‰РѕР± РґРѕРјРѕРІРёС‚РёСЃСЏ
                  РїСЂРѕ РѕС‚СЂРёРјР°РЅРЅСЏ Р°Р±Рѕ РѕР±РјС–РЅ РєРЅРёРіРё.
                </small>
              </div>
            ) : (
              <p className="book-details-muted">
                Р’Р»Р°СЃРЅРёРє РЅРµ РѕРїСѓР±Р»С–РєСѓРІР°РІ РєРѕРЅС‚Р°РєС‚РЅС– РґР°РЅС–.
              </p>
            )}
          </div>

          <p className="book-details-date">
            Р”РѕРґР°РЅРѕ:{' '}
            {new Date(book.createdAt).toLocaleDateString('uk-UA')}
          </p>
        </section>
      </div>
    </main>
  );
}

