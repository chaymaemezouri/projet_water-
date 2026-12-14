export function detectDelimiter(headerLine: string): ',' | ';' | '\t' {
  const counts = [
    { delimiter: ';' as const, count: headerLine.split(';').length },
    { delimiter: ',' as const, count: headerLine.split(',').length },
    { delimiter: '\t' as const, count: headerLine.split('\t').length },
  ]
  counts.sort((a, b) => b.count - a.count)
  return counts[0]?.delimiter ?? ','
}

export function parseCsv(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, '').trim()
  if (!source) return []
  const firstLine = source.split(/\r?\n/)[0] ?? ''
  const delimiter = detectDelimiter(firstLine)
  const rows: string[][] = []
  let cell = ''
  let row: string[] = []
  let inQuotes = false
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]
    const next = source[index + 1]
    if (inQuotes) {
      if (char === '"' && next === '"') {
        cell += '"'
        index += 1
      } else if (char === '"') {
        inQuotes = false
      } else {
        cell += char
      }
      continue
    }
    if (char === '"') {
      inQuotes = true
    } else if (char === delimiter) {
      row.push(cell.trim())
      cell = ''
    } else if (char === '\n') {
      row.push(cell.trim())
      rows.push(row)
      row = []
      cell = ''
    } else if (char !== '\r') {
      cell += char
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim())
    rows.push(row)
  }
  return rows.filter((entry) => entry.some((value) => value.length > 0))
}

export function toCsv(rows: (string | number)[][], delimiter = ';'): string {
  const lines = rows.map((row) =>
    row
      .map((value) => {
        const text = String(value)
        if (text.includes(delimiter) || text.includes('"') || text.includes('\n')) {
          return `"${text.replaceAll('"', '""')}"`
        }
        return text
      })
      .join(delimiter),
  )
  return `\uFEFF${lines.join('\n')}`
}

export function downloadText(filename: string, content: string, mime = 'text/csv;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function parseDecimal(value: string): number | null {
  const normalized = value.replace(/\s/g, '').replace(',', '.')
  if (!normalized) return null
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}
