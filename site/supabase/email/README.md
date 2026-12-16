# Sign-in emails

Supabase → Authentication → Emails → Templates. For each template, set the
subject and paste the HTML from this folder into the message body.

| Template       | Subject                                  | Body                |
| -------------- | ---------------------------------------- | ------------------- |
| Magic Link     | Your sign-in link for Organised Octopus  | magic-link.html     |
| Confirm signup | Confirm your Organised Octopus account   | confirm-signup.html |

The sender ("Supabase Auth <noreply@mail.app.supabase.io>") changes only with
your own SMTP: Authentication → Emails → SMTP Settings → sender name
"Organised Octopus", sender email e.g. contact@organisedoctopus.com.
