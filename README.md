# Scheduled Prayer Content

Schedule the verse + prayer points on the View Church website ahead of time.
The page on TheChurchCo stays live the whole time; the new content simply
appears at the go-live time you set.

## How it works

- `index.html` — the portal. Paste or type the next verse and points, pick a go-live time, save.
- `schedule.json` — where the portal saves everything (one entry per week/version).
- `embed.js` — goes on the TheChurchCo page. It shows the newest entry whose go-live time has passed,
  and swaps on its own even if someone has the page open at that moment.

## One-time setup (about 10 minutes)

1. **Create the repo.** On GitHub: New repository → name it `scheduled-content` → Public → Create.
2. **Upload these files.** "uploading an existing file" → drag in `index.html`, `embed.js`,
   `schedule.json`, `README.md` (and the `images` folder if you like) → Commit.
3. **Turn on GitHub Pages.** Settings → Pages → Source: "Deploy from a branch" → Branch: `main`, folder `/ (root)` → Save.
   After a minute your portal is at `https://YOUR-USERNAME.github.io/scheduled-content/`.
4. **Make a token for the portal.** GitHub → your avatar → Settings → Developer settings →
   Personal access tokens → Fine-grained tokens → Generate new token.
   - Repository access: *Only select repositories* → `scheduled-content`
   - Permissions → Repository → **Contents: Read and write**
   - Set an expiration you're comfortable with (e.g. 1 year).
5. **Connect.** Open the portal, enter your username, repo name and token → Connect.
   (The token is saved only in that browser. Use "Forget token" on shared computers.)
6. **Put the embed on the website.** Copy the embed code from the portal. In TheChurchCo, edit the
   prayer page, delete the current verse + points text, add a Custom Code / Embed section in that
   spot, paste the code, and publish the page **one last time**.

   Tip: put the current verse and points in the portal first with a go-live time of right now,
   so nothing goes blank when you switch over.

## Weekly use

1. Open the portal → **+ New**.
2. **Document (any format)** (default): click **Import Word doc (.docx)** or drag the .docx onto the editor —
   or paste from Word/Google Docs. Bold lines become headings, "Pray:" paragraphs become prayer blocks.
   Touch up with the toolbar if needed.
   *Verse + points* is still there for the old fixed layout.
3. Set **Goes live** (defaults to tomorrow at 5:00 AM) → **Save & schedule**.

That's it. You can schedule several weeks ahead. The list shows which one is LIVE NOW,
which are SCHEDULED, and which are PAST.

## Notes

- Save at least a few minutes before go-live — GitHub Pages takes about a minute to publish a save.
- Fonts and colors come from your website's theme, so it will match the rest of the page.
- The content is drawn in by script, so search engines may not index the weekly text.
  That's fine for a prayer guide.
