export function splitAttribution(text: string): [before: string, after: string] {
  // Stryker disable next-line StringLiteral: split always yields a first element, the default only satisfies the type
  const [before = '', after = ''] = text.split('{link}')
  return [before, after]
}
