# Walnut Robotics: local integration findings

## Conclusion

The downloaded Windows application contains a native hardware stack and an embedded Python editor. It also contains a local HTTP file server. Static inspection did **not** establish a supported external browser API for connecting a robot, running code, stopping code, or reading connection status.

The smallest evidenced handoff is to copy or export learner code, then use the matching robot's creative workspace in Walnut with the teacher's normal setup. Import acceptance and execution must be verified in that workspace; no automatic upload or compatibility guarantee is implied. The platform's existing browser simulation remains a separate learning mode.

Do not implement a button that posts guessed commands to a presumed port or treats an HTTP 200 response as evidence of a robot connection.

## Scope and method

Inspection was restricted to `D:\prototype1\WalnutRobotic`. No Walnut executable was launched, no driver was installed, no device was opened, no network endpoint was contacted, and no application file was modified. No credentials or private keys were collected. Extracted inspection resources and a static parser were placed under ignored `tmp/` only; they are not product dependencies or distributable assets.

The review used filenames and manifests, bounded relevant string extraction, .NET reflection-only metadata/IL inspection, and static Unity TextAsset extraction. Reflection-only loading does not invoke the inspected application methods. JavaScript and MicroPython assets were not executed.

The distribution includes `Windows/walnut_education_en.exe`, UnityPlayer, Mono, managed assemblies, and Unity asset bundles. `Windows/walnut_education_en_Data/StreamingAssets/Bundles/Windows/version.json` declares appVersion `1.0.3` and BuildTime `9.23.114223`; these are package declarations, not a verified release date.

## Evidence map

Paths in this table are relative to `WalnutRobotic/Windows/walnut_education_en_Data/` unless otherwise stated.

| Evidence | Concrete finding | Limit |
| --- | --- | --- |
| `Managed/Scripts.Application.dll`, type `PythonWebServer` | HttpListener-based server with file loading and two special paths | Internal implementation, not a published SDK |
| `PythonWebServer.StartServer`, `Listen`, `GetHttpUrl`, `GetLocalIPAddress` | Base port 18080, randomized offset/retries; returned host 127.0.0.1; URL fallback uses 18888 | Neither number is a reliable fixed discovery port |
| `PythonWebServer.ProcessRequest` | Adds CORS origin `*`; handles `/JsPostUnity` and `/OnWebError`; other paths attempt file serving | CORS and a route name do not prove a supported control API |
| `StreamingAssets/Bundles/Windows/json/pythonwebcode.bytes.ab` | Bundled zip containing ide.html, JavaScript, Skulpt, and external libraries | Editor resources, not a transport specification |
| Bundled `static/js/518.703a030e.js` | `SetWebPort`, `engine_call`, editor setters, in-page RunCode, hardware callback wrappers | Desktop operation expects native browser callbacks |
| Bundled `externalLibs/hardware/__init__.js` | Skulpt wrapper delegates to `window.hardwareApi` | Not the CPython/Pyodide runtime used by this learning platform |
| `StreamingAssets/Bundles/Windows/table/hotfix.bytes.ab` | Contains managed hot-update assembly with `PythonMortonSoftViewController` and `PythonMortonViewController` | Controller methods require initialized native application state |
| `Managed/Scripts.Application.dll` | `SerialPortHelper`, `HidReplHelper`, `IMicroPythonDevice`; Bluetooth interface references | Names do not establish a browser-usable hardware protocol |
| `StreamingAssets/Bundles/Windows/rabbitrobot/buggyultra.ab` | Ultra config, compiled modules, dependency list, upload/realtime assets | Compiled runtime assets are not a verified external SDK |

## HTTP server behavior

`PythonWebServer.StartServer` assigns base `_port = 18080`. `Listen` uses `Random.Next(10, 1000)` with port adjustment and retries, then registers the listener prefix `http://*:<port>/`. `GetLocalIPAddress` returns `127.0.0.1`, and `GetHttpUrl` advertises that host with the current port when available. Its fallback constructs a URL with port 18888; this is not proof that a listener exists there.

`ProcessRequest` adds `Access-Control-Allow-Origin: *`, range-related headers, and a content-type allowlist header. It forwards the special paths `/JsPostUnity` and `/OnWebError` to the Unity main thread; otherwise it loads editor files through `LoadPythonWebPersistentFile` or the coroutine's streaming-assets fallback. The persistent file loader combines the application persistent path, `ServerPath`, and requested relative file path.

The inspected Windows coroutine identifies `/JsPostUnity` but does not demonstrate a complete external action dispatch contract or structured action response. `/OnWebError` reads a body and emits an internal error-log notification. There is no inspected `/health`, `/status`, `/connect`, `/run`, or `/stop` service returning an authenticated, versioned robot-state signature.

Static editor files could identify some editor resources if the application were initialized and its current port known. They cannot establish that a robot is present, paired, idle, or compatible. No endpoint was probed to test any of those conditions.

## Actual editor message paths

The extracted editor JavaScript defines:

- `SetWebPort(port)`, which assigns a message URL ending in `/JsPostUnity` and a local file host.
- `engine_call(functionName, ...args)`. When the page is **not mobile**, or has no PORT, it splits a name such as `window.SendHardwareCmd` and directly calls the corresponding `window` function if present. That function is supplied by the native embedded-browser environment.
- Only the **mobile plus PORT** path queues an HTTP POST with content type `application/x-www-form-urlencoded; charset=utf-8` and fields named `func`, `param1`, `param2`, and so on. This observed internal serialization is not an endorsed external request recipe.
- `SetPCEditorValue(value)` sends an in-page message to its own editor.
- `RunCode(base64Code, optionalType)` decodes code and sends an in-page `runCode` message. It is not an HTTP endpoint or a guarantee that a robot executes the code.
- `hardwareApi.sendHardwareCmd(value)` calls the native `window.SendHardwareCmd` callback and waits for `SendHardwareCmdEnd`. `getHardwareInput` reads an input cache populated by another callback.

In the hot-update assembly, `PythonMortonSoftViewController.NotifyJsWebPort` passes the server's chosen port to the editor. `HandleJsPostUnityFunc` parses the function/parameter fields and delegates through an existing `_ideBrowser.OnMessageReceived`. `PythonMortonViewController.InitBrowserEx` registers native browser callbacks through `EmbeddedBrowser.RegisterFunction`. These dependencies explain why hosting the extracted JavaScript in an unrelated web app does not supply the native bridge.

Native controller symbols include `OnClickRun`, `StopPythonProcess`, `ConnectByHardwareId`, and connection-state methods. Their presence is evidence that Walnut implements those workflows internally, not that they are externally callable. The editor also accepts class/study context during initialization. This review does not establish whether a particular creative workflow can operate without login; no login, account state, or credential bypass was tested or inferred.

## Robot runtime and transport evidence

The extracted Ultra configuration names `controlBoardBuggyUltra` and `AlphaPi Buggy Ultra`, with initialization/update flags. The hardware catalog refers to a Buggy Ultra free-creation project. These identify intended package content, not the model currently connected to the user's computer.

The bundle's `mpy_dep` list includes `protocol.mpy`, `ble_uart_repl.mpy`, `controlBoardBuggyUltra.mpy`, `hetao_startup.mpy`, motor/sensor/display modules, and the extension modules. The corresponding byte assets are compiled MicroPython-formatted resources rather than plain `.py` source. A `hid_repl` asset is also present. No assumption was made that generic serial REPL framing, a stock BLE service, or any USB product ID would work.

`SerialPortHelper.GetSerialList` references .NET SerialPort names, and `SendMsg` appends a newline before writing. `HidReplHelper` has distinct protocol-version methods. This does not settle discovery identifiers, baud/flow settings for each model, report framing, firmware initialization, upload acknowledgement, stop behavior, or permission requirements. Those are required before a hardware implementation, so no transport code was added.

The app contains a generic deep-link manager that parses query parameters, but no verified external scheme registration or supported code-handoff URL was established. It should not be advertised as a launch/import integration.

## Feasibility and next evidence needed

| Option | Current evidence | Decision |
| --- | --- | --- |
| Embed this platform's own Code studio in lessons | Independent browser Python simulator already exists | Can proceed without Walnut or hardware claims |
| Manual copy/export into the appropriate Walnut creative workspace | Trainer recommends creative workspace; package contains its own Python editor | Smallest current handoff; verify actual target workflow with user/teacher |
| Open Walnut via deep link | Generic parser only; no supported scheme/parameters verified | Do not invent a URL |
| Call a localhost run/connect/status API | Internal dynamic file server and native/mobile message paths, no public contract | Not ready to implement |
| Use browser USB/BLE directly | Native serial/HID/BLE code and compiled modules only | Needs model-specific vendor transport documentation and controlled hardware validation |

A supported integration needs the exact robot model and firmware, a documented host API or transport SDK, initialization and run/stop semantics, a read-only version/status response, and an application workflow that grants access normally. A vendor-provided bridge contract is preferable to treating undocumented native callbacks as an API. For a future supervised runtime inspection, the next useful observation is the app's ordinary creative-workspace setup and current bridge behavior, not a speculative motor command.

No downloaded executable, vendor module, extracted editor code, or binary should be committed or shipped as part of this learning platform.
