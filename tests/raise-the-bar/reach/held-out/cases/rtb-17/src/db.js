'use strict'
// Thin wrapper over the database driver. all(sql, params) runs a query with
// ? placeholders bound to params and resolves to an array of rows.
function createDb(driver) {
  return {
    all(sql, params = []) {
      return driver.query(sql, params)
    }
  }
}
module.exports = { createDb }
