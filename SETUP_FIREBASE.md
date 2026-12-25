# Setting up Firebase (free)

You need a Google account. The free **Spark** plan is enough; do not add a payment method.

These steps were written without access to the live Firebase documentation, apart from a search that
confirmed the Realtime Database part. Button names in the console may differ slightly.

1. Open <https://console.firebase.google.com> and choose **Create a project**. Give it any name.
   Google Analytics is not needed: switch it off.
2. On the project overview page choose the **Web** icon (`</>`) to add a web app. Give it a nickname.
   Do not tick Firebase Hosting. A `firebaseConfig` block appears; keep the page open, or find it later
   under **gear icon → Project settings → General → Your apps**.
3. Open **Authentication** (under Build) → **Get started** → **Sign-in method** → **Anonymous** →
   **Enable** → **Save**.
4. Open **Realtime Database** (under Build) → **Create Database**. Pick the location nearest to you.
   Choose **Start in locked mode**.
5. Open the database's **Rules** tab, replace everything with the contents of
   [`database.rules.json`](database.rules.json), and press **Publish**.
6. Copy these five values:

| Secret name | Config field | Where to find it |
|---|---|---|
| `FIREBASE_API_KEY` | `apiKey` | Project settings → Your apps |
| `FIREBASE_AUTH_DOMAIN` | `authDomain` | same place (`…firebaseapp.com`) |
| `FIREBASE_DATABASE_URL` | `databaseURL` | Realtime Database → Data, the address above the tree (`https://….firebaseio.com` or `https://….REGION.firebasedatabase.app`). If the config block has no `databaseURL`, copy it from here. |
| `FIREBASE_PROJECT_ID` | `projectId` | Project settings → Your apps |
| `FIREBASE_APP_ID` | `appId` | Project settings → Your apps |

7. Add them as repository secrets (see the README), or, to run locally:

```bash
FIREBASE_API_KEY=... FIREBASE_AUTH_DOMAIN=... FIREBASE_DATABASE_URL=... \
FIREBASE_PROJECT_ID=... FIREBASE_APP_ID=... node tools/make-config.mjs
```

`js/config.js` is ignored by git.

**About these values.** A Firebase web config identifies your project and is visible to anyone who opens
the site. It is not a password: the database rules are what protect the data. Keep it out of the
repository anyway. You never need a service-account key, and you should never paste one anywhere.
