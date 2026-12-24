# QuestRotation – Microsoft Store test package

- Product: QuestRotation. Package name: QuestRotation.QuestRotation.
- Store package 2.4.5.0 contains the 2.4.0-beta.5 x64 desktop application, built with STORE_BUILD.
- Windows 10 version 2004 (build 19041) or later, x64, .NET Framework 4.8 and installed WebView2 Runtime.
- Microsoft signs the submission package after certification. The unsigned upload is NOT a public sideload installer.
- Store data are separate in the package LocalState directory. Export JSON from the portable app and import in Settings. Uninstalling or resetting the Store app may remove its own data; export first. The portable data remain untouched.
- No GitHub binary update prompt in the Store build. Store updates through Microsoft Store.
- runFullTrust required for the WinForms host, local-only HTTP backend and WebView2; operates as current user, not as administrator. No game memory access, injection, kernel drivers, input automation or background service.
- Store certification and final end-user installation must still be completed through Partner Center.

Build: GitHub Actions workflow on store/msix. Download the QuestRotation-Microsoft-Store artifact, extract the action ZIP, and upload the .msix file to the reserved Store product. The CI test certificate is temporary and never distributed.

The Store build is isolated from the portable branch. Tests use an ephemeral certificate on the hosted Windows runner only; no local trust changes are required on the user's PC.

Privacy policy: https://quest-rotation.pages.dev/privacy.html
