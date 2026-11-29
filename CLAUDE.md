@AGENTS.md

# Working on this repo

- Personal system-design learning app. `project-build.txt` is the build plan; `README.md` covers stack, scripts and structure.
- Before editing anything in `content/`, read `docs/CONTENT_GUIDE.md` (schema, allowed MDX components, activity rules, registering topics).
- Lesson style: state the idea plainly, put edge cases and caveats in a `<Deeper>` block. Don't write unqualified "never"/"always"/"guarantees": name the assumption (retention, replication, failure model) instead.
- When changing a claim, also fix the same claim in that topic's `topic.ts` (takeaways, quiz explanations, model answers, revision) and in `terms.ts`/`content/glossary.ts`.
- After content changes run `npm run validate-content`; before committing run `npm run check`.
