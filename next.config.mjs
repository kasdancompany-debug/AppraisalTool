/**
 * If the app won’t load in the browser: ensure `npm run dev` is running, then open the URL
 * shown in the terminal (use `http://127.0.0.1:<port>` — dev binds to 127.0.0.1 for reliable
 * local preview). If you still see a blank page or 500s, run `npm run dev:clean`.
 * Do not add a root `app/` folder when using `src/app` — that breaks the App Router.
 *
 * @type {import('next').NextConfig}
 */
const nextConfig = {
  // xlsx (and some transitive deps) reference Node core modules; they must not resolve on the client bundle.
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        stream: false,
        crypto: false,
      };
    }
    return config;
  },
};

export default nextConfig;
