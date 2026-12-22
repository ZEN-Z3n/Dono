# Publish Dono on GitHub

## Update the live website

[Dono is live on GitHub Pages](https://zen-z3n.github.io/Dono/). This repository publishes the root of the `gh-pages` branch. The source and downloadable project stay on `main`. Updating `main` alone does not change the live website.

1. Build and run the [checks](README.md#development) on `main`. Commit the generated files with the source changes.
2. Copy `docs/index.html` and `docs/.nojekyll` from that release to the root of a separate checkout of `gh-pages`. Keep the filenames `index.html` and `.nojekyll`.
3. Review, commit and push the changed web files to `gh-pages`. Check the [Pages deployment](https://github.com/ZEN-Z3n/Dono/actions) and try **Use this example → Analyse chat** on the live site.

## Upload the repository

Create an empty GitHub repository. You can choose any name, for example `Dono`. For the commands below, avoid adding a starter README, license or .gitignore during repository creation. Select visibility based on who should see the source code.

Open a terminal inside the folder that contains `README.md`, `Dono.html` and `ui/`. The ZIP has one outer folder. Do not upload the ZIP itself as the only repository file.

If you extracted a ZIP and have no local Git history, run these commands first. Git may ask you to set your own name and email for the commit.

```sh
git init -b main
git add .
git status --short
```

Check the list for personal data, keys and local databases before committing. Keep the hidden `.github`, `.gitignore` and `.gitattributes` files.

```sh
git commit -m "Prepare Dono for offline use and GitHub Pages"
```

If the project already has a commit on `main`, skip the previous commands. Check `git remote -v` first. With no existing origin, replace the sample URL below with the URL copied from your empty repository.

```sh
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

If you already have a remote with commits, integrate your changes on a branch and review the differences. Do not overwrite existing history. If the account lacks permission to push a workflow, use GitHub's normal sign-in and grant the appropriate repository access.

## Enable the browser demo in a new fork

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select **main** and **/docs**. Save.
4. Once GitHub reports a successful deployment, open the published address. Test **Use this example → Analyse chat**, **Practice** and **Live reply**.

Only the static browser edition in `docs/` is published through Pages. The download link saves an offline HTML copy. The GitHub link on a standard project Pages URL points back to the repository. The project ZIP is available through GitHub's **Code → Download ZIP** menu.

Do not put an API key in a Pages file, workflow or public issue. Users who want the optional AI integration run their own local Python server. Review [GitHub's Pages publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) if the menu is unavailable.

## Release checklist

- [ ] Confirm both HTML bundles are current with `python build.py --check`.
- [ ] Run the client and server checks in [README.md](README.md) and inspect the GitHub Actions results.
- [ ] Download a fresh ZIP, extract it, open `Dono.html` and try the example with the internet disconnected.
- [ ] Try the Pages URL on desktop and mobile. Confirm the browser edition offers working alternatives for unavailable buttons.
- [ ] Run the Windows launcher and confirm that it opens basic mode without prompting for a key.
- [ ] Confirm no real messages, credentials, databases, private passes or test user files were added.
- [ ] Choose a license if you want to grant reuse rights. No license is selected automatically.

## Optional shared board

GitHub Pages cannot run the Python service. The separate `world.py` app is for a small, self-hosted pilot. It serves the basic browser UI and a shared weekly board, with no AI or local OCR routes. Never expose `server.py` publicly.

The Dockerfile builds the WSGI service with Gunicorn. On a Docker host, run the following from the project folder.

```sh
docker build -t dono-board .
docker run --name dono-board -p 127.0.0.1:8080:8080 -v dono-data:/data dono-board
```

Use one persistent instance behind an HTTPS reverse proxy. Preserve the external Host header, serve the app at the root of the domain, set request limits, avoid body logging and keep the data volume writable. Board requests check the HTTPS origin. The board will be visible to people with access to that host.

Only couples sharing that server can rank together. Participation is voluntary and self-reported. Distinct passes do not prove two distinct people are present. Review [data handling](SECURITY.md) before hosting. This repository does not include an active shared deployment.
