'use client';
export default function Error({ error, reset }) {
  return (
    <div className="error-page">
      <div className="error-page__content">
        <h1 className="error-page__code">500</h1>
        <h2 className="error-page__title">Something went wrong</h2>
        <p className="error-page__message">An unexpected error occurred. Please try again.</p>
        <button onClick={() => reset()} className="btn btn--primary">Try Again</button>
        <a href="/" className="btn btn--outline">Back to Home</a>
      </div>
    </div>
  );
}
