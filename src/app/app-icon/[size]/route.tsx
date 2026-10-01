import { ImageResponse } from 'next/og';
import { getBrandBasics } from '@/lib/brand/server-brand';

// App icon for the installed app (manifest, iOS home screen, shortcuts).
// - Standard: the brand logo full size (the OS rounds the corners).
// - `?maskable=1`: the logo inside Android's safe zone on a light background, because adaptive
//   icons are cropped to a circle or squircle.
// - No logo: the brand initial on the brand color.
export const dynamic = 'force-dynamic';

const SIZES = new Set([96, 180, 192, 512]);

export async function GET(request: Request, { params }: { params: Promise<{ size: string }> }) {
    const { size: raw } = await params;
    const size = Number(raw);
    if (!SIZES.has(size)) return new Response('Unsupported size', { status: 404 });
    const maskable = new URL(request.url).searchParams.get('maskable') === '1';
    const brand = await getBrandBasics();

    const logoSize = maskable ? Math.round(size * 0.74) : size;

    const image = new ImageResponse(
        (
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: brand.logoUrl ? '#F1F3F6' : `linear-gradient(145deg, ${brand.primary}, ${brand.primary}cc)`,
                }}
            >
                {brand.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={brand.logoUrl}
                        width={logoSize}
                        height={logoSize}
                        style={{ objectFit: 'contain' }}
                        alt=""
                    />
                ) : (
                    <div style={{ display: 'flex', fontSize: Math.round(size * 0.5), fontWeight: 700, color: '#ffffff' }}>
                        {brand.name.charAt(0).toUpperCase()}
                    </div>
                )}
            </div>
        ),
        { width: size, height: size },
    );
    image.headers.set('Cache-Control', 'public, max-age=3600, s-maxage=86400');
    return image;
}
