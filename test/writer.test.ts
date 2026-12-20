import { CommitParser } from 'conventional-commits-parser'
import { writeChangelogString as writeWithWriter8 } from 'conventional-changelog-writer-8'
import { writeChangelogString as writeWithWriter9 } from 'conventional-changelog-writer-9'
import { describe, expect, it } from 'vitest'
import createPreset from '../src/index'
import { createParserOpts } from '../src/parser'
import { createWriterOpts } from '../src/writer'


const commits = [
    {
        type: 'feat',
        scope: 'core',
        subject: 'add new API, closes #12 and thanks @alice',
        header: 'feat(core): add new API',
        hash: 'abcdef1234567890',
        notes: [],
        references: [{ raw: '#12', action: 'closes', issue: '12', prefix: '#', owner: null, repository: null }],
    },
    {
        type: 'fix',
        scope: '*',
        subject: 'fix crash',
        header: 'fix(*): fix crash',
        hash: '1234567890abcdef',
        notes: [],
        references: [{ raw: '#7', action: 'closes', issue: '7', prefix: '#', owner: 'someowner', repository: 'somerepo' }],
    },
    {
        type: 'docs',
        scope: '',
        subject: 'hidden docs',
        header: 'docs: hidden docs',
        hash: 'fedcba9876543210',
        notes: [],
        references: [],
    },
    {
        type: 'feat',
        scope: '',
        subject: 'breaking feature',
        header: 'feat: breaking feature',
        hash: 'deadbeef12345678',
        notes: [{ title: 'BREAKING CHANGE', text: 'This breaks stuff.' }],
        references: [],
    },
    {
        type: 'revert',
        scope: '',
        subject: 'Revert "bad thing"',
        header: 'revert: bad thing',
        hash: 'beefdead12345678',
        notes: [],
        references: [],
        revert: { header: 'fix: bad thing', hash: '1111111' },
    },
]

type Commit = (typeof commits)[number]
type Writer8Options = NonNullable<Parameters<typeof writeWithWriter8<Commit>>[2]>
type Writer9Options = NonNullable<Parameters<typeof writeWithWriter9<Commit>>[2]>

const context = {
    version: '4.0.0',
    isPatch: false,
    host: 'https://github.com',
    owner: 'CaoMeiYouRen',
    repository: 'conventional-changelog-cmyr-config',
    repoUrl: 'https://github.com/CaoMeiYouRen/conventional-changelog-cmyr-config',
    commit: 'commit',
    issue: 'issues',
    linkReferences: true,
    linkCompare: true,
    previousTag: 'v3.0.0',
    currentTag: 'v4.0.0',
    date: '2026-11-13',
}

describe('writer 兼容性', () => {
    it('writer 8 与 writer 9 输出完全一致', async () => {
        const writerOpts = await createWriterOpts()

        const output8 = await writeWithWriter8(commits, context, writerOpts as unknown as Writer8Options)
        const output9 = await writeWithWriter9(commits, context, writerOpts as unknown as Writer9Options)

        expect(output9).toBe(output8)
    })

    it('保留分组、链接与 breaking changes，并过滤默认关闭的类型', async () => {
        const writerOpts = await createWriterOpts()
        const output = await writeWithWriter9(commits, context, writerOpts as unknown as Writer9Options)

        expect(output).toContain('### ✨ 新功能')
        expect(output).toContain('### 🐛 Bug 修复')
        expect(output).toContain('### ⏪ 回退')
        expect(output).toContain('### 💥 BREAKING CHANGES')
        expect(output).toContain('**core:** add new API')
        expect(output).toContain('[#12](https://github.com/CaoMeiYouRen/conventional-changelog-cmyr-config/issues/12)')
        expect(output).toContain('[@alice](https://github.com/alice)')
        expect(output).toContain('([abcdef1](https://github.com/CaoMeiYouRen/conventional-changelog-cmyr-config/commit/abcdef1))')
        expect(output).toContain('* fix crash')
        expect(output).not.toContain('### 📝 文档')
        expect(output).not.toContain('hidden docs')
    })

    it('带 ! 的破坏性提交在 parser + writer 全链路保留分组与 BREAKING CHANGES', async () => {
        const preset = await createPreset()
        const parser = new CommitParser(preset.parser)
        const rawCommits = [
            ['1111111', 'feat!: 支持新特性'],
            ['2222222', 'refactor(breaking-review)!: 调整发布流程\n\nBREAKING CHANGE: 发布配置改为 ESM'],
            ['3333333', 'fix!: 修复崩溃'],
            ['4444444', 'feat(core): 普通新功能'],
            ['5555555', 'fix: 普通修复'],
        ] as const
        const parsedCommits = rawCommits.map(([hash, message]) => ({
            hash,
            message,
            ...parser.parse(message),
        }))

        const output8 = await writeWithWriter8(
            parsedCommits as unknown as Commit[],
            context,
            preset.writer as unknown as Writer8Options,
        )
        const output = await writeWithWriter9(
            parsedCommits as unknown as Commit[],
            context,
            preset.writer as unknown as Writer9Options,
        )

        expect(output).toBe(output8)
        expect(output).toContain('### ✨ 新功能')
        expect(output).toContain('* 支持新特性')
        expect(output).toContain('**core:** 普通新功能')
        expect(output).toContain('### 📦 代码重构')
        expect(output).toContain('**breaking-review:** 调整发布流程')
        expect(output).toContain('### 🐛 Bug 修复')
        expect(output).toContain('* 修复崩溃')
        expect(output).toContain('* 普通修复')

        const breakingSection = output.split('### 💥 BREAKING CHANGES')[1]
        expect(breakingSection).toBeDefined()
        expect(breakingSection.match(/^\* /gm)).toHaveLength(3)
        expect(breakingSection).toContain('* 支持新特性')
        expect(breakingSection).toContain('* **breaking-review:** 发布配置改为 ESM')
        expect(breakingSection).toContain('* 修复崩溃')
    })

    it('parser 未生成 breaking note 时由 writer 根据 header 兜底', async () => {
        const writerOpts = await createWriterOpts()
        const parser = new CommitParser({
            ...createParserOpts(),
            breakingHeaderPattern: undefined,
        })
        const rawCommit = 'feat!: 兼容旧版 parser'
        const commitsWithoutNotes = [
            {
                hash: 'abcdef1234567890',
                message: rawCommit,
                ...parser.parse(rawCommit),
            },
        ]
        expect(commitsWithoutNotes[0].notes).toEqual([])

        const output8 = await writeWithWriter8(
            commitsWithoutNotes as unknown as Commit[],
            context,
            writerOpts as unknown as Writer8Options,
        )
        const output = await writeWithWriter9(
            commitsWithoutNotes as unknown as Commit[],
            context,
            writerOpts as unknown as Writer9Options,
        )

        expect(output).toBe(output8)
        expect(output).toContain('### ✨ 新功能')
        expect(output).toContain('* 兼容旧版 parser')
        const breakingSection = output.split('### 💥 BREAKING CHANGES')[1]
        expect(breakingSection).toBeDefined()
        expect(breakingSection.match(/^\* /gm)).toHaveLength(1)
        expect(breakingSection).toContain('* 兼容旧版 parser')
    })
})
