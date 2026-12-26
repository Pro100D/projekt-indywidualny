import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="empty">
      <h1>Nie znaleziono strony</h1>
      <p>Taka strona nie istnieje albo została przeniesiona.</p>
      <Link to="/" className="btn btn--primary">Wróć na stronę główną</Link>
    </section>
  );
}
