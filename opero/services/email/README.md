# Invitation email setup (EmailJS)

1. In the [EmailJS dashboard](https://dashboard.emailjs.com/), open **Email Services**, connect an email service and copy its Service ID.
2. Open **Email Templates** and create one template:
   - Subject: `You've been invited to join {{workspace_name}} on Opero`
   - To Email: `{{to_email}}`
   - From Name: `Opero`. Leave Reply-To empty.
   - Content: paste `invitation-template.html` into the code editor. Keep double braces.
   - Save and copy the Template ID.
3. Under **Account → Security → API Settings**, choose **Server-side**. The default Client-side mode rejects server requests. If the private key is offered as a separate option, require it.
4. Copy the Public Key and Private Key from **Account**.
5. Add these to `opero/.env.local`. Never use a `NEXT_PUBLIC_` prefix for them.

```
EMAILJS_SERVICE_ID=
EMAILJS_TEMPLATE_ID=
EMAILJS_PUBLIC_KEY=
EMAILJS_PRIVATE_KEY=
```

6. Keep the existing `NEXT_PUBLIC_SITE_URL` (for example `http://localhost:3000`). The link is always `{site origin}/invitations`.
7. Restart the local server.

If your account cannot enable server-side access, stop and report it.

Delivery uses one `POST https://api.emailjs.com/api/v1.0/email/send` with a 10-second timeout and no retry. EmailJS allows one request per second. Missing configuration or a failed send leaves the invitation pending. Logs contain only an error code and HTTP status.
