# Security during development

Use only fictional data on loopback. Never expose the [local authentication rehearsal](docs/authentication.md), test issuer, local mailbox or simulated intake through a public host or tunnel. Anyone with mailbox access can see temporary codes. Never share codes, cookies, invitation keys or authenticator secrets. Production access requires a separate review of trusted network boundaries, provider configuration and recovery controls.

The [reporting rehearsal](docs/reporting.md) uses simulated safety decisions and a temporary evidence directory. Never put real evidence, device locations or personal audio into it. Do not expose fixture endpoints, bypass the session boundary or reuse simulation decisions for real intake.

Report concerns privately to the repository owner. Use GitHub private vulnerability reporting if enabled. If no private channel is available, request one without disclosing details. Never put secrets, personal data or exploit details in public issues or logs. Include the affected commit, expected behavior and a minimal synthetic reproduction in the private report.

Keep the [experimental vision API](docs/vision.md) on loopback. Use trusted model bundles only, never store credentials in a notebook and never grant safety clearance from a category prediction. Generated tests do not qualify a model for release. The only allowed browser model in this rehearsal is the generated CI fixture.

If a secret is exposed, revoke it with its issuer immediately and notify the owner privately. Review tracked files and logs before the next push. A deleted file may still be present in history.
