import type { Request, Router } from 'express'
import { db } from '../../../db/db.js'
import { getUrlId } from '../../../db/request-log.js'
import { toExpressContext } from '../context.js'
import { DynamicContext } from '../context.js'

/**
 * error_log is not declared in db/proxy.ts yet: proxySchema() throws at boot
 * when a declared table is missing from the database, and the error_log
 * migration has not been applied. Once `npm run migrate` has run in db/,
 * `npm run gen-proxy` adds the table to db/proxy.ts and this insert can become
 * proxy.error_log.push().
 *
 * The statement is prepared lazily so a missing table only affects this
 * endpoint instead of the server start-up.
 */
function insertErrorLog(options: {
  timestamp: number
  title: string
  error: string
  client_url_id: number
  api_url_id: number
  request_log_id: number
}) {
  db.prepare(
    /* sql */ `
insert into error_log
  (timestamp, title, error, client_url_id, api_url_id, request_log_id)
values
  (@timestamp, @title, @error, @client_url_id, @api_url_id, @request_log_id)
`,
  ).run(options)
}

// TODO insert to a log specific database instead of the main application database
export function storeErrorLog(
  options: {
    title: string
    error: unknown
    client_url: string
    api_url: string
    timestamp: number
  },
  context: DynamicContext,
) {
  let error = String(options.error)
  if (error == '[object Object]') {
    error = JSON.stringify(options.error)
  }
  let req = context.type === 'express' ? context.req : context.ws.request
  let request_log_id = (req as Request & { request_log_id?: number })
    .request_log_id!
  insertErrorLog({
    timestamp: options.timestamp,
    title: options.title,
    error,
    client_url_id: getUrlId(options.client_url),
    api_url_id: getUrlId(options.api_url),
    request_log_id,
  })
}

function attachRoutes(app: Router) {
  app.post('/error-log', (req, res, next) => {
    let { title, error, client_url, api_url, timestamp } = req.body
    let context = toExpressContext(req, res, next)
    try {
      storeErrorLog({ title, error, client_url, api_url, timestamp }, context)
      res.json({})
    } catch (error) {
      next(error)
    }
  })
}

export default {
  attachRoutes,
}
