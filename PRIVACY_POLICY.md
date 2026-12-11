# Privacy Policy – ISV (Image Slide Viewer)

**Effective date:** 2026-12-12

### Purpose and data use

ISV displays images from the current page in a slide viewer. When the user opens the viewer, ISV inspects image elements on that page. It uses the image sources, position, dimensions, visibility, and links to find and navigate eligible images. The viewer uses the page's ALT text for image accessibility and can display that text or a filename derived from the image URL when the corresponding option is enabled.

ISV uses the active tab to open the viewer on request. It does not keep a list of visited URLs or access passwords or authentication tokens.

### Storage and retention

- Chrome's extension settings storage (`chrome.storage.sync`) holds the navigation direction, minimum image size, and ALT text and filename display preferences under `isvSettings`. Chrome can sync these settings through the user's Chrome profile when sync is enabled.
- The list of detected images and the current slide position are held in page memory while the viewer is open. ISV does not save the image list, image URLs, ALT text, or image files to extension storage or create downloadable copies.
- **Reset settings** in the popup restores the default viewer preferences.

### External communication

The browser displays images from the sources specified by the original page. It may request images from their original hosts, including a site's image CDN, as it would for other images on a page. Clicking a linked image opens the original link in a new tab. The optional **Buy Me a Coffee** link also opens that site's page.

ISV does not upload images or page data to the developer, use analytics or advertising, or sell user data.

### Permissions

| Permission | Purpose |
| --- | --- |
| `storage` | Store the user's viewer preferences. |
| `tabs` | Find the active tab and send it the user's request to open the viewer. |
| Access to `<all_urls>` | Make the viewer available on supported pages and inspect image elements there when the user opens it. |

ISV's use of data complies with the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/limited-use), including its Limited Use requirements.

For privacy questions, contact the developer through [GitHub Issues](https://github.com/jev-devx/image-slide-viewer/issues). Please avoid including private URLs or images in a public issue.
