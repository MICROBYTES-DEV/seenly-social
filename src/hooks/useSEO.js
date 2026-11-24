import { useEffect } from 'react';

export const useSEO = ({ title, description, image, url, type = 'website', jsonLd = null }) => {
  useEffect(() => {
    // 1. Update Title
    if (title) {
      document.title = title;
      setMetaTag('property', 'og:title', title);
      setMetaTag('name', 'twitter:title', title);
    }

    // 2. Update Description
    if (description) {
      setMetaTag('name', 'description', description);
      setMetaTag('property', 'og:description', description);
      setMetaTag('name', 'twitter:description', description);
    }

    // 3. Update Image
    if (image) {
      setMetaTag('property', 'og:image', image);
      setMetaTag('name', 'twitter:image', image);
    }

    // 4. Update URL
    if (url) {
      setMetaTag('property', 'og:url', url);
      let linkCanonical = document.querySelector('link[rel="canonical"]');
      if (!linkCanonical) {
        linkCanonical = document.createElement('link');
        linkCanonical.setAttribute('rel', 'canonical');
        document.head.appendChild(linkCanonical);
      }
      linkCanonical.setAttribute('href', url);
    }

    // 5. Update Type & 404 No-Index
    if (type) {
      if (type === '404') {
        setMetaTag('name', 'robots', 'noindex, nofollow');
      } else {
        setMetaTag('property', 'og:type', type);
        let robotsMeta = document.querySelector(`meta[name="robots"]`);
        if (robotsMeta && robotsMeta.getAttribute('content') === 'noindex, nofollow') {
            robotsMeta.remove();
        }
      }
    }

    // 6. JSON-LD Structured Data
    if (jsonLd) {
      let script = document.getElementById('seo-json-ld');
      if (!script) {
        script = document.createElement('script');
        script.setAttribute('id', 'seo-json-ld');
        script.setAttribute('type', 'application/ld+json');
        document.head.appendChild(script);
      }
      script.innerHTML = JSON.stringify(jsonLd);
    } else {
      const script = document.getElementById('seo-json-ld');
      if (script) script.remove();
    }

    // Cleanup logic (optional, often better to leave meta tags until next route)
  }, [title, description, image, url, type, jsonLd]);
};

function setMetaTag(attrName, attrValue, content) {
  let element = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attrName, attrValue);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}
