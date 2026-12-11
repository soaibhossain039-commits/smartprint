# Smar Print — Complete Project (A4 Edition)

Smar Print is a print-shop order web app with a customer page and password-protected admin area. The project includes photo-to-A4-PDF layout, Assignment/Lab A4 cover generation in DOCX and PDF, custom DOCX templates with placeholder mapping, admin inbox/downloads, settings, QR code and Google Drive/Telegram backup integrations.

> Important: this is a deployable source project, not a hosted website. You must configure Supabase, Google Drive, Telegram and a Gotenberg PDF conversion endpoint, then run the build and real end-to-end tests before using it with customers. Free tiers and external service limits can change.

## Features

### Customer page
- Four categories: Photo Print, Assignment Cover, Lab Report, Other File.
- Customer name and multiple file upload.
- Photo Print: 1/2/4/6/8/9/12/16 photos per A4 page; fit or center-crop; optional mild brightness/contrast adjustment; generated A4 PDF plus original images.
- Assignment/Lab: form-based cover generation; custom template selection; generated A4 Word and PDF files; extra attachments are optional.
- Other: file upload.

### Admin
- Initial password setup, login/logout and password change.
- Inbox, order details, file downloads and backup status.
- Word template manager for Assignment and Lab. Upload `.docx` files with `{{placeholder}}` fields and JSON mapping to form field keys.
- Public-page settings (website title, university name, heading, upload size).
- Customer QR code download.
- Google Drive and Telegram backups.

## Requirements
- Node.js 20+
- Supabase project (Database + private Storage bucket)
- Google Cloud OAuth credentials and Drive API enabled (for Drive backup)
- Telegram bot added as admin to a private channel (for Telegram backup)
- Gotenberg instance with LibreOffice enabled (for DOCX-to-PDF conversion)

## 1. Supabase
1. Create a Supabase project.
2. Open SQL Editor and run `supabase/schema.sql`.
3. The SQL creates the private `smar-print-templates` Storage bucket. If your project disallows bucket creation through SQL, create a **private** bucket with that exact name in Storage.
4. Copy Project URL and service-role key. Never expose the service-role key in browser code.

## 2. Environment variables
Copy `.env.example` to `.env.local` for local development. Set the same variables as secrets/environment variables in your deployment platform.

- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- `ADMIN_SETUP_SECRET` — at least 32 characters
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_DRIVE_FOLDER_ID`
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
- `GOTENBERG_URL` — base URL of your Gotenberg service, e.g. `https://your-gotenberg-host` (do not append `/forms/libreoffice/convert`; the app appends it)
- `NEXT_PUBLIC_SITE_URL` — exact public URL of this app

Google and Telegram are separate backup providers. Configure and test each one independently. The app reports partial backup if one provider fails.

## 3. DOCX template format
In Word, create an A4 portrait template and type placeholders where data should appear. Example:

- `{{student_name}}`
- `{{student_id}}`
- `{{course_code}}`
- `{{course_title}}`
- `{{assignment_topic}}`
- `{{experiment_name}}`
- `{{course_teacher}}`
- `{{submission_date}}`

Upload the `.docx` from Admin → Templates. In the mapping box, map each placeholder to a form key. Example:

```json
{
  "student_name": "student_name",
  "student_id": "student_id",
  "course_code": "course_code",
  "assignment_topic": "assignment_topic"
}
```

Supported form keys: `department_name`, `course_code`, `course_title`, `assignment_topic`, `experiment_name`, `student_name`, `student_id`, `section`, `semester`, `year`, `student_department`, `course_teacher`, `designation`, `teacher_department`, `submission_date`.

Put the university logo directly into your Word template at the desired position before uploading it. Custom templates are forced to A4 portrait page size during generation. For Bengali text in the PDF, ensure your Gotenberg/LibreOffice container has a Bengali-capable font installed (for example, Noto Sans Bengali).

## 4. PDF conversion
Assignment/Lab orders generate DOCX and then convert it to PDF through Gotenberg. Without a working `GOTENBERG_URL`, these orders will return an error rather than silently claiming that a PDF was created. Test the converter using a sample DOCX before publishing the QR code.

## 5. Run locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000`. Complete the first admin setup at `/admin/setup` using `ADMIN_SETUP_SECRET`, then set `ADMIN_SETUP_DISABLED=true` in production after creating the password.

## 6. Deploy
The repository includes OpenNext/Cloudflare configuration. Run:
```bash
npm run build:cf
npx wrangler login
npm run deploy
```
Set all environment variables/secrets in the Worker dashboard. Confirm that the selected Cloudflare runtime supports the installed Next.js/OpenNext version and Node-compatible packages. If you prefer a standard Node host, use the included `npm run build` and deploy to a Node.js 20+ host.

## 7. Before opening the shop QR
- Create a test order in each of the four categories.
- Check the Word and PDF output page size is A4 and the layout matches your uploaded template.
- Test Google Drive upload and download.
- Test Telegram channel posting.
- Test admin password, inbox and all file download links.
- Add rate limiting/WAF protection and keep an independent backup of the database.

Do not put real customer files into the system until the end-to-end tests pass.
