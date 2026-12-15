import cluster from 'node:cluster'
import http from 'node:http'
import { search } from './search/handler.js'

if (cluster.isPrimary) {
  for (let i = 0; i < 4; i++) cluster.fork()
} else {
  http.createServer((req, res) => search(req, res)).listen(8080)
}
