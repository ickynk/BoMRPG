# Playing the game: GitHub Pages link and local play

## A. Turn on the GitHub Pages link (one time)

You only do this once. After that, every change merged into `main` shows up on the link
within a minute or two.

### Step 1: Merge the pull request
1. Open the pull request on GitHub (the link Claude sent you).
2. Scroll to the bottom and click the green **Merge pull request** button.
3. Click **Confirm merge**.

### Step 2: Make the repository public
Free GitHub Pages only works for public repositories.
1. Go to https://github.com/ickynk/BoMRPG
2. Click **Settings** (the gear tab at the top right of the repo page).
3. Scroll all the way down to the red **Danger Zone** box.
4. Click **Change visibility**, then **Change to public**.
5. GitHub asks you to confirm: click through the warnings, type the repo name `ickynk/BoMRPG` when asked, and confirm.

### Step 3: Turn on Pages
1. Still in **Settings**, click **Pages** in the left sidebar (under "Code and automation").
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Under **Branch**, pick **main** and the folder **/ (root)**, then click **Save**.
4. Wait 1–2 minutes and refresh the page. A box appears at the top saying
   "Your site is live at https://ickynk.github.io/BoMRPG/". Click **Visit site**.

Tip: If you see a 404 page, wait another minute and refresh. If you changed files and
don't see the change, press **Ctrl+F5** to reload without the browser cache.

## B. Play on your PC without the internet (optional)

Browsers block games like this one when opened by double-clicking `index.html`, so you
start a tiny local web server instead. Pick one:

**Option 1: Visual Studio Code (easiest if you have it)**
1. Download the repo: on GitHub click the green **Code** button, then **Download ZIP**, and unzip it.
2. Open the unzipped folder in VS Code (**File > Open Folder**).
3. Install the **Live Server** extension (Extensions icon on the left, search "Live Server", click Install).
4. Right-click `index.html` and choose **Open with Live Server**. The game opens in your browser.

**Option 2: Python**
1. Install Python from https://www.python.org/downloads/ (tick **Add Python to PATH** during setup).
2. Open the unzipped folder in File Explorer, click the address bar, type `cmd` and press Enter.
3. In the black window, type `py -m http.server 8000` and press Enter.
4. Open your browser to http://localhost:8000
5. To stop, click the black window and press **Ctrl+C**.
