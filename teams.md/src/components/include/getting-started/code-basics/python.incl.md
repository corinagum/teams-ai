<!-- project-structure -->

```
quote-agent/
|── appPackage/       # Teams app package files
├── src
    ├── main.py       # Main application code
```

<!-- structure-details -->

- **src/**: Contains the main application code. The `main.py` file is the entry point for your application.

<!-- app-class-code -->

```python title="src/main.py"
from microsoft.teams.api import MessageActivity, TypingActivityInput
from microsoft.teams.apps import ActivityContext, App, AppOptions
from microsoft.teams.devtools import DevToolsPlugin

app = App(plugins=[DevToolsPlugin()])
```

<!-- activity-events -->

(on_activity, on_activity_sent, etc.)

<!-- message-handling-code -->

```python title="src/main.py"
@app.on_message
async def handle_message(ctx: ActivityContext[MessageActivity]):
    await ctx.reply(TypingActivityInput())

    if "reply" in ctx.activity.text.lower():
        await ctx.reply("Hello! How can I assist you today?")
    else:
        await ctx.send(f"You said '{ctx.activity.text}'")
```

<!-- message-handling-explanation -->

1. Listens for all incoming messages using `app.on_message`
2. Sends a typing indicator, which renders as an animated ellipsis (…) in the chat.
3. Responds by echoing back the received message if any other text aside from "reply" is sent.

<!-- type-safety-note -->

:::info
Type safety is a core tenet of this version of the SDK. You can change the activity decorator to a different supported value, and the type system will automatically adjust the type of activity to match the new value.
:::

<!-- lifecycle-code -->

```python
if __name__ == "__main__":
    asyncio.run(app.start())
```
