# Security during development

Treat this branch as an offline experiment. Its test issuer, simulated decisions and caller-supplied identities are unsafe for real traffic. Do not expose them through a web server or production build.

Report concerns privately to the repository owner. Use GitHub private vulnerability reporting if enabled. If no private channel is available, request one without disclosing details. Never put secrets, personal data or exploit details in public issues or logs. Include the affected commit, expected behavior and a minimal synthetic reproduction in the private report.

If a secret is exposed, revoke it with its issuer immediately and notify the owner privately. Review tracked files and logs before the next push. A deleted file may still be present in history.
