// The original project loaded some content from a Sanity CMS.
// This portfolio keeps all content locally in the source files, so the CMS is switched off.
export const sanityClient = {
    config: () => ({ projectId: 'YOUR_PROJECT_ID' }),
    fetch: async () => [],
};
export const urlFor = () => null;
export const getProxyUrl = () => null;
