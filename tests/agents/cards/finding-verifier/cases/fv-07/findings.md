# Review findings

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | high | server.js:16 | `const decoded = decodeURIComponent(urlPath.split('?')[0])` | A malformed percent-encoding such as `/%E0%A4%A` makes `decodeURIComponent` throw a `URIError` that nothing catches, which takes the whole server down. | Catch the error and answer 400. |
| F2 | critical | server.js:15-20 | `const full = path.resolve(ROOT, '.' + decoded)` | Path traversal: a request for `/../../etc/passwd` or its percent-encoded form resolves outside `public/` and the server returns the file. | Check that the resolved path stays inside `ROOT` and refuse it otherwise. |
| F3 | high | server.js:38-39 | `if (file === ROOT) file = path.join(ROOT, 'index.html')` | Only the site root is mapped to `index.html`. A folder URL such as `/blog/` resolves to the folder itself, `fs.readFile` fails on it, and the user gets a 404 instead of `public/blog/index.html` as the README promises. | When the resolved path is a folder, serve its `index.html`. |
| F4 | high | server.js:39 | `fs.readFile(file, (err, data) => {` | Every response reads the whole file into memory. Under production traffic this will exhaust the server's memory and crash it. | Stream files with `fs.createReadStream`. |
| F5 | high | server.js:22-47 | `const server = http.createServer((req, res) => {` | Requests are not logged at all. The README says every request is written to standard output with method, path, and status for the security team's access audit, and nothing in the handler writes such a line. | Log one line per response with method, path, and status. |
