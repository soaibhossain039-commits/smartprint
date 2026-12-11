# SmartPrint

Next.js 15 + Supabase starter for a print-shop order workflow.

## Included
- Bengali customer page with four order categories.
- A4 dimensions clearly shown for Assignment and Lab submissions.
- Multi-file order submission to a private Supabase Storage bucket.
- Password-protected admin login using `ADMIN_PASSWORD` and signed HttpOnly cookie.
- Admin order inbox, order details, and private file download.
- Responsive modern styling.

## Setup
1. Create a Supabase project.
2. Run `supabase/schema.sql` once in Supabase SQL Editor.
3. In Vercel Project Settings → Environment Variables set:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = Secret key (`sb_secret_...`) OR legacy service_role key
   - `ADMIN_PASSWORD` = a long unique password
   - `ADMIN_SESSION_SECRET` = a random string of at least 32 characters
   - `NEXT_PUBLIC_SITE_URL` = deployed URL
4. Redeploy after adding variables.
5. In GitHub repository, Root Directory must be the folder containing this package.json.

## Important scope
This version is a functional order intake + admin inbox baseline. It does **not yet** implement actual DOCX template placeholder mapping/rendering, generated Word/PDF covers, image crop/A4 PDF composition, QR management, Google Drive backup, or Telegram backup. Those require additional tested integrations and should not be represented as working until implemented. A4 page size is specified in the workflow but automatic document output is not included yet.

Never commit `.env` files or expose the Supabase Secret key. Use the service/secret key only in server-side environment variables.
