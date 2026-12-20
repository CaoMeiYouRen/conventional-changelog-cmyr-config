import { CommitParser } from 'conventional-commits-parser'
import { describe, expect, it } from 'vitest'
import { BREAKING_HEADER_PATTERN, createParserOpts } from '../src/parser'

describe('parser', () => {
    it('解析 type、scope 与 subject', () => {
        const parser = createParserOpts()
        const match = parser.headerPattern.exec('fix(compile): avoid a bug')

        expect(match?.slice(1)).toEqual(['fix', 'compile', 'avoid a bug'])
    })

    it('headerPattern 支持 type! 与 type(scope)! 破坏性标记', () => {
        const parser = createParserOpts()

        expect(parser.headerPattern.exec('feat!: add breaking API')?.slice(1)).toEqual(['feat', undefined, 'add breaking API'])
        expect(parser.headerPattern.exec('refactor(breaking-review)!: 调整发布流程')?.slice(1)).toEqual([
            'refactor',
            'breaking-review',
            '调整发布流程',
        ])
        expect(parser.headerPattern.exec('fix!: 修复崩溃')?.slice(1)).toEqual(['fix', undefined, '修复崩溃'])
    })

    it('breakingHeaderPattern 仅匹配带 ! 的破坏性 header', () => {
        expect(BREAKING_HEADER_PATTERN.exec('feat!: add breaking API')?.slice(1)).toEqual(['feat', undefined, 'add breaking API'])
        expect(BREAKING_HEADER_PATTERN.exec('fix(core)!: 修复崩溃')?.slice(1)).toEqual(['fix', 'core', '修复崩溃'])
        expect(BREAKING_HEADER_PATTERN.test('feat(core): add API')).toBe(false)
    })

    it('解析 revert header 与 hash', () => {
        const parser = createParserOpts()
        const match = parser.revertPattern.exec(
            'Revert "feat(core): add new API"\n\nThis reverts commit abcdef1.',
        )

        expect(match?.[1]).toBe('feat(core): add new API')
        expect(match?.[2]).toBe('abcdef1')
    })

    it('CommitParser 解析带 ! 的 header 并生成 breaking note', () => {
        const parser = new CommitParser(createParserOpts())

        const feat = parser.parse('feat!: 支持新特性')
        expect(feat.type).toBe('feat')
        expect(feat.scope).toBeNull()
        expect(feat.subject).toBe('支持新特性')
        expect(feat.notes).toEqual([{ title: 'BREAKING CHANGE', text: '支持新特性' }])

        const refactor = parser.parse('refactor(breaking-review)!: 调整发布流程\n\nBREAKING CHANGE: 发布配置改为 ESM')
        expect(refactor.type).toBe('refactor')
        expect(refactor.scope).toBe('breaking-review')
        expect(refactor.subject).toBe('调整发布流程')
        expect(refactor.notes).toEqual([{ title: 'BREAKING CHANGE', text: '发布配置改为 ESM' }])

        const fix = parser.parse('fix!: 修复崩溃')
        expect(fix.type).toBe('fix')
        expect(fix.subject).toBe('修复崩溃')
        expect(fix.notes).toEqual([{ title: 'BREAKING CHANGE', text: '修复崩溃' }])
    })

    it('CommitParser 解析普通提交时不生成 breaking note', () => {
        const parser = new CommitParser(createParserOpts())

        const commit = parser.parse('feat(core): 普通提交')

        expect(commit.type).toBe('feat')
        expect(commit.scope).toBe('core')
        expect(commit.subject).toBe('普通提交')
        expect(commit.notes).toEqual([])
    })
})
