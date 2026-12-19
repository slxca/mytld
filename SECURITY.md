# Security Policy

## Supported Versions

Security fixes go to the latest release (and `main`) while my.tld is in `0.x` development.

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues, discussions, or pull requests.

Report them privately via GitHub Security Advisories:

- **Report URL:** https://github.com/slxca/mytld/security/advisories/new

Please include as much of the following as possible:

- What you found and its impact (for example SSRF through crafted domain names, rate-limit bypass, cache poisoning, or injection into RDAP/WHOIS handling)
- Steps or a request that reproduces it
- Whether it affects mytld.dev, self-hosted instances, or both

### Response & Disclosure Timeline

- **Acknowledgment:** an initial response within **72 hours**.
- **Updates:** status updates at least every **7 days** while a fix is prepared.
- **Coordinated disclosure:** if accepted, a fix and advisory are published before details become public. If declined (for example, intentional behavior or out of scope), you get a clear explanation.

## Scope

my.tld takes a domain name from the browser and checks it via DNS, RDAP and WHOIS from the server.

- **In scope:** server-side request forgery or injection through domain input, bypass of input validation or rate limits, leaking client IPs, XSS, and weaknesses in the Docker image or default configuration.
- **Out of scope:** wrong availability results (please file a regular bug report), load testing or denial-of-service, and issues in third-party registries or DNS resolvers.
