import { getGalleryAlbums, imgUrl } from '@/lib/cms';
import Image from 'next/image';
export const metadata = { title: 'Gallery', description: 'Photo gallery of events, facilities and activities at NTCPWC.' };
export default async function GalleryPage() {
  const albums = await getGalleryAlbums().catch(() => []);
  return (
    <div className="gallery-page">
      <section className="page-hero"><h1>Gallery</h1></section>
      <div className="container">
        {albums.length === 0 && <p className="empty-state">Gallery coming soon.</p>}
        <div className="album-grid">
          {albums.map((a) => (
            <div key={a.id} className="album-card">
              {a.coverImage && <Image src={imgUrl(a.coverImage)} alt={a.title} width={400} height={280} className="album-card__cover" />}
              <div className="album-card__body">
                <h2 className="album-card__title">{a.title}</h2>
                {a.date && <p className="album-card__date">{new Date(a.date).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>}
                {a.images?.length > 0 && <p className="album-card__count">{a.images.length} photos</p>}
              </div>
              {a.images?.length > 0 && (
                <div className="album-card__thumbs">
                  {a.images.slice(0, 3).map((img, i) => (
                    <Image key={i} src={imgUrl(img)} alt="" width={120} height={80} className="album-thumb" />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
