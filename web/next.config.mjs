// `npm run build` writes a static site to out/. PREVIEW=1 makes asset paths relative,
// for hosting under a sub-path.
export default {
  output: 'export',
  assetPrefix: process.env.PREVIEW ? './' : undefined,
  images: { unoptimized: true },
};
