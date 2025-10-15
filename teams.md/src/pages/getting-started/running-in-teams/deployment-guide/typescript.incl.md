<!-- msi-intro -->
You will require this setup if you have `msaAppType: 'UserAssignedMSI'` for the Azure Bot Service (required in dev env generally).

In your `index.ts`, replace the initialization:

<!-- msi-code -->
```typescript
const app = new App({
  plugins: [new DevtoolsPlugin()]
});
```
with the following code to enable User Assigned Managed Identity authentication: 
```typescript
// Create token factory function for Azure Identity
const createTokenFactory = () => {
  return async (scope: string | string[], tenantId?: string): Promise<string> => {
    const managedIdentityCredential = new ManagedIdentityCredential({
        clientId: process.env.CLIENT_ID
      });
    const scopes = Array.isArray(scope) ? scope : [scope];
    const tokenResponse = await managedIdentityCredential.getToken(scopes, {
      tenantId: tenantId
    });
   
    return tokenResponse.token;
  };
};

// Configure authentication using TokenCredentials
const tokenCredentials: TokenCredentials = {
  clientId: process.env.CLIENT_ID || '',
  token: createTokenFactory()
};

const app = new App({
  ...tokenCredentials,
  plugins: [new DevtoolsPlugin()],
});
```

<!-- msi-explanation -->
The `createTokenFactory` function provides a method to retrieve access tokens from Azure on demand, and `TokenCredentials` passes this method to the app.

<!-- error-output -->
```sh
[ERROR] @teams/app Request failed with status code 401
[ERROR] @teams/app /50612dbb-0237-4969-b378-8d42590f9c00/oauth2/v2.0/token
[ERROR] @teams/app {
[ERROR] @teams/app   "error": "invalid_client",
[ERROR] @teams/app   "error_description": "AADSTS7000229: The client application 78b9b9b6-6a3d-4c8f-9a53-95701700b726 is missing service principal in the tenant 50612dbb-0237-4969-b378-8d42590f9c00. See instructions here: https://go.microsoft.com/fwlink/?linkid=2225119 Trace ID: d4eaaf65-a747-4650-97e9-75dfd8965000 Correlation ID: 3a6a7f72-a358-4034-8ee1-639c13a6b321 Timestamp: 2025-09-18 01:17:37Z",
[ERROR] @teams/app   "error_codes": [
[ERROR] @teams/app     7000229
[ERROR] @teams/app   ],
[ERROR] @teams/app   "timestamp": "2025-09-18 01:17:37Z",
[ERROR] @teams/app   "trace_id": "d4eaaf65-a747-4650-97e9-75dfd8965000",
[ERROR] @teams/app   "correlation_id": "3a6a7f72-a358-4034-8ee1-639c13a6b321",
[ERROR] @teams/app   "error_uri": "https://login.microsoftonline.com/error?code=7000229"
[ERROR] @teams/app }
```

