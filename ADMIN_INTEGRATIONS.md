# Admin integrations

The admin sidebar now includes SMSLenz, Social Analytics, Website Performance, Business Prediction, and Branches.

## SMSLenz

The **Customer SMS** page sends customer broadcasts through SMSLenz's `send-bulk-sms` endpoint. Choose all customers or select customers from the saved customer list, compose one message, and preview the audience before sending. Sri Lankan mobile numbers are normalized; invalid numbers and duplicate phone numbers are skipped. Preview snapshots expire after 30 minutes, and each snapshot can be submitted only once. History distinguishes provider acceptance from delivery and flags uncertain submissions for review in SMSLenz. Gateway settings are available from the page header.

Set `INTEGRATION_ENCRYPTION_KEY` in the backend environment before entering credentials. Keep this value stable: changing it makes saved API keys unreadable. In **Settings → SMSLenz**, enter the SMSLenz user ID, approved sender ID, and API key. The API key is never returned to the browser. Admins can send customer broadcasts, and admins or cashiers can press **Text receipt** on a customer bill. Messages are sent only on these explicit actions.

## Social and website analytics

**Social Analytics** accepts a Facebook Page ID and Page access token, an Instagram professional account ID and Meta access token, a TikTok user access token with `user.info.profile` and `user.info.stats` scopes, or a YouTube channel ID and YouTube Data API key. These credentials stay in the current browser page and are sent to the backend for one live request; they are not saved. The account and token must have the platform permissions required for its metrics. The page does not fabricate unavailable metrics.

**Website Performance** accepts a public HTTPS URL and optionally a Google PageSpeed API key. It retrieves live mobile or desktop scores, loading metrics, and priority opportunities. The key is used only for that audit.

## AI analysis and prediction

Set `OPENAI_API_KEY` on the backend to enable the AI analysis buttons. The backend sends aggregate metrics, without customer records, to the Responses API. `OPENAI_ANALYSIS_MODEL` can override the default model. The Business Prediction page computes its numeric forecast locally from the last three completed months, weighted toward recent months; AI adds an explanation and practical suggestions when enabled. Forecasts are estimates.

## Branches

The **Branches** page manages locations and compares order counts and sales. The header selector chooses the branch assigned to new cashier orders. Older orders without a branch are grouped under Main Branch. Shared expenses are not allocated by branch.
