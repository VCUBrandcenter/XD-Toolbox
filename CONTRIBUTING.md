# Contribution Guidelines

## No self-promotion

This list is curated by the people who use the tools, not the people who make them. **We don't accept pull requests that add a tool, site or resource you own, work for, are paid by, or otherwise benefit from.** Such pull requests will be closed, even if the tool is free and you disclose the connection.

If you make something you think belongs here, open an issue describing it. A maintainer may add it if it fits, but please don't add it yourself.

## Adding and removing links

- **To add to the list:** Submit a pull request
- **To remove from the list:** Open an issue

To be added to the list, the link should meet the following criteria:

- Easy to use
- If not free, needs to be marked as such: end the description with **(Paid)**, or **(Freemium)** for free tools with paid tiers
- If not royalty free, needs to be marked as such
- Links should use `https://` and point to the canonical page

If an item on the list no longer meets the above criteria, open an issue to have it be removed.

When adding new items, please adhere to the following guidelines:

- Search previous suggestions before making a new one, as yours may be a duplicate.
- Make an individual pull request for each suggestion.
- Use the following format: `[link name](link) - Description.`
- New categories, or improvements to the existing categorization are welcome.
- Updates to contribution guidelines also welcome.
- Keep descriptions short and simple, but descriptive.
- Start the description with a capital and end with a full stop/period.
- Check your spelling and grammar.
- Make sure your text editor is set to remove trailing whitespace.
- The pull request should include a link to the package and why it should be included.

## How the site works

`README.md` is the single source of truth. The website (`docs/index.md`) and `llms.txt` are generated from it:

```bash
python3 scripts/build_site.py
```

You don't have to run this yourself: a GitHub Action regenerates both files whenever `README.md` changes on `master`. A second Action checks every link once a month and opens an issue if any are broken.

Keep the README structure intact so the generator can read it: `## Stage` > `### Category` > an optional `*italic one-line description*` > `- [Name](url) - Description.`

Thank you for your suggestions!