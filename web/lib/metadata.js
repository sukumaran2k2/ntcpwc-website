export function pageMetadata({ title, description, path, image }) {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, ...(image ? { images: [image] } : {}) },
  };
}
