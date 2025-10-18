<!-- project-structure -->

```
quote-agent/
|── appPackage/       # Teams app package files
├── src/
│   └── index.ts      # Main application code
```

<!-- structure-details -->

- **src/**: Contains the main application code. The `index.ts` file is the entry point for your application.

<!-- app-class-code -->

```typescript title="src/index.ts"
import { App } from '@microsoft/teams.apps';
import { ConsoleLogger } from '@microsoft/teams.common/logging';
import { DevtoolsPlugin } from '@microsoft/teams.dev';

const app = new App({
  plugins: [new DevtoolsPlugin()],
});
```

<!-- activity-events -->

(onActivity, onActivitySent, etc.)

<!-- message-handling-code -->

```typescript title="src/index.ts"
app.on('message', async ({ send, activity }) => {
  await send({ type: 'typing' });
  await send(`you said "${activity.text}"`);
});
```

<!-- message-handling-explanation -->

1. Listens for all incoming messages using `app.on('message')`.
2. Sends a typing indicator, which renders as an animated ellipsis (…) in the chat.
3. Responds by echoing back the received message.

<!-- type-safety-note -->

:::info
Type safety is a core tenet of this version of the SDK. You can change the activity `name` to a different supported value, and the type system will automatically adjust the type of activity to match the new value.
:::

<!-- lifecycle-code -->

```typescript title="src/index.ts"
(async () => {
  await app.start();
})();
```
