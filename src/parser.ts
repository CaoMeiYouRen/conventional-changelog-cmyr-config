export const BREAKING_HEADER_PATTERN = /^(\w*)(?:\((.*)\))?!: (.*)$/

export interface ParserOptions {
    headerPattern: RegExp
    breakingHeaderPattern?: RegExp
    headerCorrespondence: string[]
    noteKeywords: string[]
    revertPattern: RegExp
    revertCorrespondence: string[]
}

export function createParserOpts(): ParserOptions {
    return {
        headerPattern: /^(\w*)(?:\((.*)\))?!?: (.*)$/,
        breakingHeaderPattern: BREAKING_HEADER_PATTERN,
        headerCorrespondence: [
            'type',
            'scope',
            'subject',
        ],
        noteKeywords: ['BREAKING CHANGE'],
        revertPattern: /^(?:Revert|revert:)\s"?([\s\S]+?)"?\s*This reverts commit (\w{7,40})\b/i,
        revertCorrespondence: ['header', 'hash'],
    }
}
