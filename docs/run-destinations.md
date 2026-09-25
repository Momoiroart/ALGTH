# Web simulation and real robot preparation

## Delivered behavior

A native radio group asks "Where will your code run?" in every Python workspace. Web simulator is the default. Radio labels, checked state, keyboard operation, visible focus and large touch labels make the choice usable without hover.

- **Web simulator:** the existing real Python worker runs the current code against the idealized Buggy Ultra model. Output includes console text, simulated display/lights, final position and action log. Simulated input controls remain available.
- **Real robot:** the editor stays mounted with the same code and undo history. Simulation output and sensor controls are hidden. The toolbar and keyboard shortcut focus the upload guide. The guide offers exact-code copy/download and explains how to select the matching model, connect and run through Walnut Robotics on Windows/Mac.
- **Truthful status:** the robot guide always says "Not uploaded". Copy/download notices describe preparing code, never successful hardware transmission. There is no connect prompt, guessed localhost request, USB/BLE call or invented upload acknowledgement.
- **Mode changes:** switching during startup/execution increments the run generation and terminates the pending worker; old results cannot update the current view. A completed simulation is retained when switching modes, but editing code or simulated inputs invalidates it.
- **Learning progress:** neither simulation nor export awards quiz stars. Teacher preview still uses its own transient draft. A new workspace starts in Web simulator mode.
- **Mobile:** the choices are available on phones/iPads. The described Walnut route still needs a Windows/Mac computer; browser simulation does not.

## Hardware boundary and user decision

The owner confirmed they are working remotely without the robot and will test it later. Direct browser-to-robot upload is **not implemented or tested**. The standard AlphaPi Buggy and Buggy Ultra have different hardware/command expectations; the guide calls this out before code is run on hardware.

A later direct integration requires the exact model and firmware, a verified transport or vendor bridge, discovery/handshake, upload acknowledgement and run/stop/status behavior, plus a supervised physical-device test. See [the downloaded Walnut investigation](walnut-local-integration.md). An HTTP success or available browser device API alone would not establish a working robot connection.

## Review and QA

Independent source review traced the same-editor flow, async worker cancellation, shortcut mode guard, exact-code export and honest status. A review finding that the older "Prepare for robot" entry could drop keyboard focus was fixed by focusing the guide after it mounts; radio selection keeps its own native focus.

Independent feature tests cover real Python execution and retained results, current-code clipboard/download bytes, editor identity, unchanged lesson progress, no simulation started by the shortcut in robot mode, and cancelling a delayed real runtime request followed by a successful fresh run. Responsive axe checks cover phone Ocean and tablet Berry.

The initial feature run passed three cases and found Berry's selected-label hint at 4.46:1 contrast. Its muted foreground was being drawn on the selected blush background. Using the selected text color token fixed the fail path; all four feature checks passed on rerun. The override covers both destination hints.

Production mobile checks were extended to choose Real robot with touch, confirm "Not uploaded", focus the guide and return to the prior simulation result on iPhone/iPad WebKit profiles and Android Chromium. All five extended flows passed. These are browser emulations, not physical device or hardware upload tests.

Final verification:

- **27 affected development checks passed** in one run: 13 Code Studio, 10 embedded lesson, 4 new destination checks. This includes the final keyboard-focus repair and all four theme audits.
- **5 extended production mobile flows passed**: iPhone portrait/landscape, iPad portrait/landscape and Android phone browser profiles.
- **1 production asset/runtime/destination check passed** after an explicit fresh build. This verifies real Python, local runtime files, both destination controls and the current draft in the robot guide.
- The final production build passed. The local lesson preview returned HTTP 200 after its background server was restarted.
- Total: **33 relevant browser checks green**. Physical robot upload remains unimplemented and untested; the user will supply the robot for later testing.

The production test configuration can reuse an existing preview server, so the final check explicitly ran `npm run build` first and asserted the new destination controls, avoiding a pass against an older bundle.

## Relevant browser references

[Chrome's Serial documentation](https://developer.chrome.com/docs/capabilities/serial) specifies device permission, transport settings and Android limitations. [Web Bluetooth implementation status](https://github.com/whatwg/bluetooth/blob/main/implementation-status.md) documents browser differences. Even a browser exposing these APIs does not provide Walnut's device protocol. These findings informed keeping the manual handoff explicit rather than implying universal mobile robot upload.
