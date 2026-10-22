#!/usr/bin/env node
/**
 * Static checks for supabase/schema.sql and supabase/parts/.
 *
 * These catch the two bugs that a live run can hide:
 *
 *   1. A `DROP TRIGGER ... ON public.x` that appears before public.x is created.
 *      `IF EXISTS` covers the trigger name, not the table, so this aborts the
 *      whole transaction with 42P01 on a brand new project. PostgreSQL 18 only
 *      emits a NOTICE for it, so a local run will not catch it.
 *
 *   2. A `LANGUAGE sql` function body that reads a table created further down
 *      the file. PostgreSQL does not parse SQL function bodies at creation time
 *      (check_function_bodies is off), so the error only surfaces when the
 *      function is first called.
 *
 * Run with: npm run check:sql
 */

import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const supabaseDir = join(dirname(fileURLToPath(import.meta.url)), '..')
const schemaPath = join(supabaseDir, 'schema.sql')
const partsDir = join(supabaseDir, 'parts')

/** Relations Supabase always provides; we neither create nor order them. */
const PREEXISTING = /^(auth|storage)\./

const failures = []
const notes = []

const schema = readFileSync(schemaPath, 'utf8')
const schemaLines = schema.split('\n')

/**
 * Walk the schema once in file order, tracking which relations exist so far, and
 * report anything referenced before it is created.
 */
function checkOrdering() {
  const created = new Set()

  for (let i = 0; i < schemaLines.length; i++) {
    const line = schemaLines[i].trim()
    if (line === '' || line.startsWith('--')) continue

    const createTable = line.match(/^CREATE TABLE\s+(?:IF NOT EXISTS\s+)?([\w.]+)/i)
    if (createTable) created.add(createTable[1].toLowerCase())

    const drop = line.match(/^DROP\s+(TRIGGER|POLICY)\b[^;]*?\bON\s+([\w.]+)/i)
    if (drop) {
      const relation = drop[2].toLowerCase()
      if (!PREEXISTING.test(relation) && !created.has(relation)) {
        failures.push(
          `schema.sql:${i + 1} drops ${drop[1].toUpperCase()} on ${drop[2]}, ` +
            `but that table is not created until later`,
        )
      }
    }

    const createFn = line.match(/^CREATE (?:OR REPLACE )?FUNCTION\s+([\w.]+)/i)
    if (createFn) {
      const name = createFn[1].toLowerCase()
      // The body runs to the closing dollar quote, so multi-line bodies are covered.
      let body = ''
      let j = i
      for (; j < schemaLines.length; j++) {
        body += schemaLines[j] + '\n'
        const quotes = body.match(/\$[A-Za-z_]*\$/g) ?? []
        if (quotes.length >= 2) break
      }

      // public.is_admin() is a function call, not a table reference, so the
      // negative lookahead keeps it out of the comparison.
      for (const ref of body.matchAll(/\b(public\.[a-z_]+)\b(?!\s*\()/gi)) {
        if (!created.has(ref[1].toLowerCase())) {
          failures.push(
            `schema.sql:${i + 1} function ${name} reads ${ref[1]}, ` +
              `but that table is not created until later`,
          )
        }
      }
      i = j
    }
  }

  if (failures.length === 0) {
    notes.push(`ordering: no forward references across ${schemaLines.length} lines`)
  }
}

/** Check the parts are LF, still document the expected results, and match the schema. */
function checkParts() {
  const files = readdirSync(partsDir).filter((f) => f.endsWith('.sql')).sort()
  if (files.length === 0) {
    failures.push('supabase/parts/ is empty')
    return
  }

  const expected = ['tables 6', 'policies 21', 'indexes 18', 'rls_enabled 6']
  const verify = readFileSync(join(partsDir, '06-verify.sql'), 'utf8')
  for (const want of expected) {
    if (!verify.includes(want)) {
      failures.push(`06-verify.sql no longer documents the expected result "${want}"`)
    }
  }
  notes.push(`verification labels: all ${expected.length} present in 06-verify.sql`)

  for (const file of files) {
    if (readFileSync(join(partsDir, file), 'utf8').includes('\r\n')) {
      failures.push(`${file} uses CRLF line endings; schema.sql and the parts use LF`)
    }
  }
  notes.push(`line endings: all ${files.length} files are LF`)

  // The parts are generated, so drift shows up as SQL in a part but not in
  // schema.sql. Report it so a hand-edit cannot pass review unnoticed. Guard
  // blocks are generator-only scaffolding and are not drift, and 00-preflight.sql
  // is maintained by hand rather than generated, so it is skipped.
  const statements = (text) =>
    text
      .split(';')
      .map((s) => s.split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('--')).join(' '))
      .map((s) => s.trim())
      .filter((s) => s !== '')

  const normalise = (s) => s.replace(/\$[A-Za-z_]*\$/g, '$q$').replace(/\s+/g, ' ')
  const schemaStmts = new Set(statements(schema).map(normalise))
  const scaffolding = /^(BEGIN|COMMIT|DO|END|IF|RAISE|USING|ELSE)/i
  let drift = 0

  for (const file of files.filter((f) => f >= '01' && f <= '05')) {
    for (const stmt of statements(readFileSync(join(partsDir, file), 'utf8'))) {
      if (!scaffolding.test(stmt) && !schemaStmts.has(normalise(stmt))) {
        notes.push(`drift: ${file} has a statement not in schema.sql: ${stmt.slice(0, 64)}`)
        drift++
      }
    }
  }
  if (drift === 0) {
    notes.push('drift: every statement in parts 1-5 comes from schema.sql')
  } else {
    failures.push(`${drift} statement(s) in parts 1-5 are not in schema.sql; regenerate the parts`)
  }
}

checkOrdering()
checkParts()

for (const note of notes) console.log(`  ok   ${note}`)

if (failures.length > 0) {
  console.error('')
  for (const failure of failures) console.error(`  FAIL ${failure}`)
  console.error(`\nschema check failed: ${failures.length} problem(s)`)
  process.exit(1)
}

console.log('\nall schema checks passed')