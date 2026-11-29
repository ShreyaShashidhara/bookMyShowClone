# bookMyShowClone

## Deploying the frontend to Netlify

The React app reads its backend address from `REACT_APP_API_URL`; it does not
assume the API runs on the same host or port as the frontend. Create React App
embeds this value during the build, so set it in Netlify and trigger a new
deployment after changing it.

1. Deploy the Express backend separately to a host that supports HTTP and
   WebSocket connections. Netlify's static frontend hosting does not run this
   Express server.
2. In Netlify, set the site's **Base directory** to `client`, the
   **Build command** to `npm run build`, and the **Publish directory** to
   `build`.
3. In the Netlify site's environment variables, set
   `REACT_APP_API_URL` to the backend's public origin, for example
   `https://your-backend.example.com` (no trailing slash). Also set
   `REACT_APP_STRIPE_PUBLISHABLE_KEY` to your Stripe publishable key.
4. In the backend hosting provider's environment variables, set `CLIENT_URL`
   to your Netlify site's origin, for example
   `https://your-site.netlify.app` (no trailing slash). The API and Socket.IO
   CORS configuration use this origin.
5. Redeploy the Netlify site so the new frontend environment variable is
   included in its build.

For local development, create `client/.env.local` with
`REACT_APP_API_URL=http://localhost:5010`. Do not commit `.env.local` or put
backend secrets in any `REACT_APP_*` variable; frontend variables are public.