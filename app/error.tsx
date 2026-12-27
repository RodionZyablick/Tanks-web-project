'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="page w">
      <h1>Страница не открылась</h1>
      <p>На сайте произошла ошибка. Попробуйте загрузить страницу ещё раз.</p>
      <button type="button" className="btn go" onClick={reset}>
        Повторить
      </button>
    </main>
  );
}
