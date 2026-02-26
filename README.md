# UK Legal Case Study Wiki

A reference resource for studying landmark UK legal cases, analysed against core legal principles.

## Overview

The UK Legal Case Study Wiki catalogues pivotal legal decisions across domains — tort, criminal, constitutional, contract, human rights, and public law — and analyses them against a consistent set of core legal principles. The goal is to make case law accessible, comparable, and instructive for law students, legal professionals, researchers, and anyone seeking to understand how UK courts have addressed fundamental legal questions.

This project is a fork of the [DIR Case Study Wiki](https://github.com/visioninglab/DIRwiki), adapted from infrastructure resilience research to UK legal case studies. Upstream improvements to the DIRwiki framework can be merged into this project.

## Features

- **Structured Case Studies**: Each case follows a consistent format covering background, procedural history, parties, legal issues, competing arguments, holding, legal principles assessment, and precedential impact
- **Legal Principles Framework**: All cases are assessed against six core principles (Rule of Law, Natural Justice, Judicial Precedent, Statutory Interpretation, Proportionality, Public Interest)
- **Filter & Search**: Filter cases by legal domain, court level, and era; full-text search across all case studies
- **Glossary**: Searchable A–Z reference of legal terms, Latin phrases, and key concepts with cross-references to relevant cases

## Getting Started

Simply open `index.html` in a web browser to explore the wiki. No build process required.

Alternatively, using Jekyll locally:

```bash
bundle install
bundle exec jekyll serve
```

Then navigate to `http://localhost:4000/legalai/`

## Case Studies

The wiki currently features landmark UK cases including:

- **Donoghue v Stevenson [1932]** — The neighbour principle and modern negligence law
- **R v R [1991]** — Abolition of the marital rape exemption
- **Entick v Carrington [1765]** — Property rights and the limits of executive power

## Core Legal Principles

1. **Rule of Law** — No person is above the law; authority must be exercised lawfully
2. **Natural Justice** — Fair hearing and freedom from bias
3. **Judicial Precedent** — Stare decisis; following and departing from prior decisions
4. **Statutory Interpretation** — Literal, golden, mischief, and purposive approaches
5. **Proportionality** — Balancing competing interests fairly
6. **Public Interest** — The role of societal interests in legal outcomes

## Syncing with Upstream (DIRwiki)

This repo is forked from [visioninglab/DIRwiki](https://github.com/visioninglab/DIRwiki). To pull in upstream improvements:

```bash
git fetch upstream
git merge upstream/master
```

Resolve any conflicts in the legal-specific content files.

## Contributing

We welcome contributions of new UK case studies, additional analysis, corrections, and suggestions. Please [open an issue](https://github.com/visioninglab/legalai/issues) or submit a pull request.

## Disclaimer

This wiki provides educational information about legal cases and is not a substitute for legal advice. Always consult with a qualified solicitor or barrister for legal matters.

## License

[Specify appropriate license]

## Last Updated

February 2026
