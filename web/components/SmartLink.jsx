import Link from 'next/link';

// Site pages navigate client-side (no full reload). Files, uploads, new-tab and external links stay plain anchors.
export default function SmartLink({ href, target, children, ...rest }) {
  const internal =
    typeof href === 'string' &&
    href.startsWith('/') &&
    !href.startsWith('//') &&
    !/^\/(assets|uploads)\//.test(href) &&
    !target;
  if (internal) return <Link href={href} {...rest}>{children}</Link>;
  return <a href={href} target={target} {...rest}>{children}</a>;
}
