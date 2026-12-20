import { BREAKING_HEADER_PATTERN } from './parser'

export function whatBump(commits: any[]): {
    level: number
    reason: string
} {
    let level = 2
    let breakings = 0
    let features = 0

    commits.forEach((commit) => {
        const headerIsBreaking = typeof commit.header === 'string' && BREAKING_HEADER_PATTERN.test(commit.header)
        let breakingCount = commit.notes.length
        if (breakingCount === 0 && headerIsBreaking) {
            breakingCount = 1
        }

        if (breakingCount > 0) {
            breakings += breakingCount
            level = 0
        } else if (commit.type === 'feat') {
            features += 1

            if (level === 2) {
                level = 1
            }
        }
    })

    return {
        level,
        reason: breakings === 1
            ? `There is ${breakings} BREAKING CHANGE and ${features} features`
            : `There are ${breakings} BREAKING CHANGES and ${features} features`,
    }
}
