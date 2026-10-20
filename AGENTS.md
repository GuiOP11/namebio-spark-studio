<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep the site-wide AdSense loader in the root route's head scripts so it appears in server-rendered page source.
- Text generation calls Google Gemini directly with the project's GEMINI_API_KEY secret, trying a backup model when Google reports overload, because the owner chose to use their own Gemini account.
