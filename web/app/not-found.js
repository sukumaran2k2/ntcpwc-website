export default function NotFound() {
  return (
    <div className="error-page">
      <div className="error-page__content">
        <h1 className="error-page__code">404</h1>
        <h2 className="error-page__title">Page Not Found</h2>
        <p className="error-page__message">The page you are looking for does not exist or has been moved.</p>
        <a href="/" className="btn btn--primary">Back to Home</a>
      </div>
    </div>
  );
}
