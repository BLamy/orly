# Vercel Emulate

An end-to-end test that starts signed out and has to reach a dashboard should be boring. In continuous integration it fails at the first step, because signing in is a dance between three parties: the browser, your app and an identity provider. Your app never sees a password. It sends the browser to the provider and waits for it to come back with a temporary code.

At the provider, a test hits a password box, a two-factor prompt or a device check. Emulate, a project from Vercel Labs, takes a different route: it replaces the provider with a local server that speaks the same sign-in protocol. This article follows one test, signing in as a user called octocat, from the seed file to the dashboard.

### The login dance and the swap

The emulator is a stand-in server that answers the provider's sign-in endpoints on a local port. In the book's example the app runs on localhost:3000 and the emulator on localhost:4001. The app changes almost nothing: its provider config has three addresses, authorize, token and user info, and they now point at localhost.

{% viz scene="books/vercel-emulate/chapter-1" section="chapter-1" cue="0" from="0.000" to="106.641" title="The Login Dance" %}
{% endviz %}

The default address in the example app is `process.env.GITHUB_EMULATOR_URL ?? "http://localhost:4001"`, and the user-info address is that base plus `/user`. When the test runs, the same redirect happens with the same three parties, and the browser returns with a session cookie. The README describes the emulator as "Fully stateful, production-fidelity API emulation. Not mocks." That is fidelity, not an exact copy: GitHub answers a token request form-encoded by default, and the emulator answers JSON unless the request's Accept header asks for the form-encoded version.

### Seeding the cast

Before anyone can sign in, somebody has to exist. The emulator has a seed file you write by hand: users, a registered app with a client id, a client secret and an exact callback address, and optional pre-made access tokens. One call to `createEmulator({ service: 'github', port: 4001 })` boots the whole world.

{% viz scene="books/vercel-emulate/chapter-2" section="chapter-2" cue="0" from="0.000" to="114.454" title="Seeding the Cast" %}
{% endviz %}

State lives in memory and is filled from the seed at startup. A seed user with no email is stored with a null email, so put in the values your assertions need. Between tests, `reset()` wipes the store and re-seeds it from the same file, while keeping the seeded tokens. The docs suggest calling it in an `afterEach`. A token the emulator never issued acts as the default user, unless you set `strict_scopes` to true; then it gets a `401 Bad credentials`.

### One click instead of a password

When the test clicks sign in, the app starts a standard authorization request: the client id, the return address, the scope and a random state. The browser goes to the emulator, which checks the client id and the return address, and then shows a picker instead of a password box.

{% viz scene="books/vercel-emulate/chapter-3" section="chapter-3" cue="0" from="0.000" to="108.875" title="One Click Instead of a Password" %}
{% endviz %}

The client-id check runs when the seed registers at least one app; an unknown id gets the emulator's own error page. The return-address check normalizes both addresses before it compares them. The picker lists every user in the store, so the emulator's built-in users such as `ghost` appear next to the seeded ones. Choosing a user posts the login and the original request fields to `/login/oauth/callback`. The emulator answers with a code and its own `_emu_session` cookie. It does not mint a token yet.

### Minting the identity

The emulator mints a temporary code, remembers it next to the chosen login, and sends the browser back to the app. The app's server then trades the code for a token, server to server. The emulator checks the client secret, deletes the code, and creates a token that points at octocat.

{% viz scene="books/vercel-emulate/chapter-4" section="chapter-4" cue="0" from="0.000" to="125.725" title="Minting the Identity" %}
{% endviz %}

The code expires after ten minutes, which the emulator writes as `10 * 60 * 1000` milliseconds, the same as GitHub's documented lifetime. A replayed code gets the message "The code passed is incorrect or expired." The token is `gho_` plus random bytes and sits in an in-memory token map. The provider sends the state back, and GitHub says that if the states do not match, a third party created the request and you should abort. The book's example callback reads only the code and does not make that check, so add it to your own app. The emulator's tokens never expire, while GitHub's expiring tokens last eight hours, so a test of refresh logic needs more than the emulator gives you.

### Spot the difference

Run the same sign-in against both worlds and the steps match: authorize, redirect with a code, token exchange, user info. The main differences are the proof (a password and a second factor against a picker), the memory (a datacenter against an in-memory store) and time (state accumulates against a reset to the seed).

{% viz scene="books/vercel-emulate/chapter-5" section="chapter-5" cue="0" from="0.000" to="105.633" title="Spot the Difference" %}
{% endviz %}

Three is not the full list. Unknown tokens act as the default user unless `strict_scopes` is set, and the client check is skipped when no OAuth app is seeded. Reset restores the seeded state, not the clock. What the test exercises is the sign-in code you own: the same routes, the same fields and the same session. It skips the password and the second factor, and it never expires a token.

### Where this comes from

This article rests on the Emulate repository (its README, docs and the oauth example app, at the commit the book was researched from) and on GitHub's documentation for authorizing OAuth apps, for verifying new devices and for two-factor sign-in. It covers only the GitHub flow. The repository also emulates other services, and the book does not follow them. It does not cover token refresh in the emulator, webhooks, or how the emulator behaves under load, and it does not measure how many teams stub their logins.

**Main sources:** [Expiring tokens](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) · [vercel-labs/emulate](https://github.com/vercel-labs/emulate/tree/25620529e9a908732bca553b97d136395d2bbf09) · [Verifying new devices](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/verifying-new-devices-when-signing-in) · [Two-factor sign-in](https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/accessing-github-using-two-factor-authentication) · [Bad verification code](https://docs.github.com/en/apps/oauth-apps/maintaining-oauth-apps/troubleshooting-oauth-app-access-token-request-errors)
